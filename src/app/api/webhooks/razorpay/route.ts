import { NextRequest, NextResponse } from 'next/server'
import { verifyWebhookSignature } from '@/lib/razorpay'
import { prisma } from '@/lib/db'
import { returnStock } from '@/lib/services'

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get('x-razorpay-signature')

    if (!signature) {
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
    }

    const isValid = verifyWebhookSignature(body, signature)
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    const event = JSON.parse(body)
    const eventType = event.event

    switch (eventType) {
      case 'payment.captured': {
        const payment = event.payload?.payment?.entity
        const paymentId = payment?.id
        const razorpayOrderId = payment?.order_id
        if (!paymentId || !razorpayOrderId) {
          return NextResponse.json({ status: 'ok' })
        }

        await prisma.$transaction(async (tx) => {
          const order = await tx.order.findUnique({
            where: { razorpayOrderId },
          })

          if (!order) {
            console.error(`Webhook: Order not found for Razorpay order ${razorpayOrderId}`)
            return
          }

          // Atomic idempotency guard: only transition if not already PAID
          const updated = await tx.order.updateMany({
            where: { id: order.id, paymentStatus: { not: 'PAID' } },
            data: {
              status: 'CONFIRMED',
              paymentStatus: 'PAID',
              razorpayPaymentId: paymentId,
            },
          })

          if (updated.count === 0) return

          await tx.payment.update({
            where: { orderId: order.id },
            data: {
              status: 'PAID',
              razorpayPaymentId: paymentId,
            },
          })

          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: 'CONFIRMED',
              note: `Payment captured via webhook. Payment ID: ${paymentId}`,
            },
          })
        })
        break
      }

      case 'payment.failed': {
        const payment = event.payload?.payment?.entity
        const razorpayOrderId = payment?.order_id
        if (!razorpayOrderId) {
          return NextResponse.json({ status: 'ok' })
        }

        await prisma.$transaction(async (tx) => {
          const order = await tx.order.findUnique({
            where: { razorpayOrderId },
            include: { items: true },
          })

          if (!order) return

          // Atomic guard: never fail a PAID order and never return stock twice
          const updated = await tx.order.updateMany({
            where: {
              id: order.id,
              paymentStatus: { notIn: ['PAID', 'FAILED', 'REFUNDED'] },
            },
            data: {
              status: 'PAYMENT_FAILED',
              paymentStatus: 'FAILED',
            },
          })

          if (updated.count === 0) return

          await tx.payment.update({
            where: { orderId: order.id },
            data: {
              status: 'FAILED',
              metadata: JSON.stringify(payment.error_description || 'Payment failed'),
            },
          })

          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: 'PAYMENT_FAILED',
              note: `Payment failed via webhook: ${payment.error_description || 'Unknown'}`,
            },
          })

          for (const item of order.items) {
            await returnStock(item.productId, item.quantity, item.variantId, 'Payment failed (webhook)', tx)
          }
        })
        break
      }

      case 'refund.created': {
        const refund = event.payload?.refund?.entity
        const paymentEntity = event.payload?.payment?.entity
        const razorpayPaymentIdForRefund = refund?.payment_id || paymentEntity?.id

        if (refund?.id && razorpayPaymentIdForRefund) {
          const paymentRecord = await prisma.payment.findFirst({
            where: { razorpayPaymentId: razorpayPaymentIdForRefund },
          })

          if (paymentRecord) {
            // Razorpay refund.amount is in paise; paymentRecord.amount is in rupees
            const expectedPaise = Math.round(Number(paymentRecord.amount) * 100)
            const isFullRefund = refund.amount >= expectedPaise
            await prisma.payment.update({
              where: { id: paymentRecord.id },
              data: {
                refundId: refund.id,
                refundAmount: refund.amount / 100,
                status: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
                refundedAt: new Date(),
              },
            })
          }
        }
        break
      }
    }

    return NextResponse.json({ status: 'ok' })
  } catch (error) {
    console.error('Webhook processing error:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
