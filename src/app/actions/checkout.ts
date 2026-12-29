'use server'

import { prisma } from '@/lib/db'
import { getSession, getExistingGuestSessionId } from '@/lib/auth'
import { checkoutSchema } from '@/lib/validations'
import { createRazorpayOrder, verifyRazorpaySignature, getRazorpayKeyId } from '@/lib/razorpay'
import { allocateStock, returnStock, createAuditLog, getSetting } from '@/lib/services'
import { generateOrderNumber } from '@/lib/utils'

const round2 = (n: number) => Math.round(n * 100) / 100

export async function initiateCheckoutAction(formData: FormData) {
  const raw = {
    fullName: formData.get('fullName') as string,
    phone: formData.get('phone') as string,
    email: formData.get('email') as string,
    line1: formData.get('line1') as string,
    line2: (formData.get('line2') as string) || undefined,
    city: formData.get('city') as string,
    state: formData.get('state') as string,
    pincode: formData.get('pincode') as string,
    paymentMethod: formData.get('paymentMethod') as string,
    couponCode: (formData.get('couponCode') as string)?.trim() || undefined,
    notes: (formData.get('notes') as string)?.trim() || undefined,
    addressId: (formData.get('addressId') as string)?.trim() || undefined,
  }

  const validation = checkoutSchema.safeParse(raw)
  if (!validation.success) {
    return { success: false, error: 'Validation failed', errors: validation.error.flatten().fieldErrors }
  }

  const data = validation.data
  const user = await getSession()
  const sessionId = user ? null : await getExistingGuestSessionId()

  if (!user && !sessionId) {
    return { success: false, error: 'Your cart is empty' }
  }

  try {
    // Verify addressId ownership if provided
    let verifiedAddressId: string | undefined
    if (data.addressId) {
      if (!user) {
        return { success: false, error: 'Invalid address reference' }
      }
      const addr = await prisma.address.findUnique({ where: { id: data.addressId } })
      if (!addr || addr.userId !== user.id) {
        return { success: false, error: 'Selected address not found' }
      }
      verifiedAddressId = addr.id
    }

    // Get cart items
    const cartItems = await prisma.cartItem.findMany({
      where: user ? { userId: user.id } : { sessionId },
      include: {
        product: true,
        variant: true,
      },
    })

    if (cartItems.length === 0) {
      return { success: false, error: 'Your cart is empty' }
    }

    // Validate stock and calculate totals
    let subtotal = 0
    const orderItems: Array<{
      productId: string
      variantId: string | null
      productName: string
      productSku: string
      variantName: string | null
      price: number
      compareAtPrice: number | null
      quantity: number
      taxRate: number | null
      taxAmount: number
      total: number
      hsnCode: string | null
    }> = []

    for (const item of cartItems) {
      if (item.product.status !== 'ACTIVE') {
        return { success: false, error: `${item.product.name} is no longer available` }
      }
      if (item.variantId && (!item.variant || !item.variant.isActive)) {
        return { success: false, error: `Selected variant for ${item.product.name} is no longer available` }
      }

      const price = item.variant
        ? Number(item.variant.price)
        : Number(item.product.price)

      const compareAtPrice = item.variant
        ? (item.variant.compareAtPrice ? Number(item.variant.compareAtPrice) : null)
        : (item.product.compareAtPrice ? Number(item.product.compareAtPrice) : null)

      const taxRate = item.product.taxRate ? Number(item.product.taxRate) : null
      const itemTotal = round2(price * item.quantity)
      const taxAmount = taxRate ? round2((itemTotal * taxRate) / 100) : 0

      subtotal = round2(subtotal + itemTotal)

      orderItems.push({
        productId: item.productId,
        variantId: item.variantId,
        productName: item.product.name,
        productSku: item.variant?.sku || item.product.sku,
        variantName: item.variant?.name || null,
        price,
        compareAtPrice,
        quantity: item.quantity,
        taxRate,
        taxAmount,
        total: round2(itemTotal + taxAmount),
        hsnCode: item.product.hsnCode,
      })
    }

    // Apply coupon (fail explicitly if provided coupon is invalid/inactive)
    let discount = 0
    let couponId: string | null = null
    let couponCode: string | null = null

    if (data.couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: data.couponCode.toUpperCase() },
      })

      if (!coupon || !coupon.isActive) {
        return { success: false, error: 'Invalid or inactive coupon code' }
      }
      if (coupon.startsAt > new Date()) {
        return { success: false, error: 'This coupon is not yet active' }
      }
      if (coupon.expiresAt && coupon.expiresAt < new Date()) {
        return { success: false, error: 'Coupon has expired' }
      }
      if (coupon.minimumOrder && subtotal < Number(coupon.minimumOrder)) {
        return { success: false, error: `Minimum order of ₹${coupon.minimumOrder} required for this coupon` }
      }
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return { success: false, error: 'Coupon usage limit reached' }
      }

      if (coupon.discountType === 'PERCENTAGE') {
        discount = (subtotal * Number(coupon.discountValue)) / 100
        if (coupon.maximumDiscount) {
          discount = Math.min(discount, Number(coupon.maximumDiscount))
        }
      } else {
        discount = Number(coupon.discountValue)
      }

      discount = round2(Math.min(discount, subtotal))
      couponId = coupon.id
      couponCode = coupon.code
    }

    // Calculate shipping
    const freeShippingThreshold = Number((await getSetting('free_shipping_threshold')) || '499')
    const flatShippingRate = Number((await getSetting('flat_shipping_rate')) || '49')
    const shippingCharge = subtotal >= freeShippingThreshold ? 0 : round2(flatShippingRate)

    // Calculate tax
    const taxAmount = round2(orderItems.reduce((sum, item) => sum + item.taxAmount, 0))
    const totalAmount = round2(Math.max(0, subtotal - discount + shippingCharge + taxAmount))

    // Check COD availability
    if (data.paymentMethod === 'COD') {
      const codEnabled = await getSetting('cod_enabled')
      if (codEnabled === 'false') {
        return { success: false, error: 'Cash on Delivery is currently unavailable' }
      }
    }

    const orderNumber = generateOrderNumber()

    // Create order, allocate stock, increment coupon & salesCount atomically inside tx
    const order = await prisma.$transaction(async (tx) => {
      for (const item of orderItems) {
        const allocated = await allocateStock(item.productId, item.quantity, item.variantId, tx)
        if (!allocated) {
          throw new Error(`Insufficient stock for ${item.productName}`)
        }
      }

      if (couponId) {
        const couponRow = await tx.coupon.findUnique({ where: { id: couponId } })
        if (couponRow?.usageLimit && couponRow.usedCount >= couponRow.usageLimit) {
          throw new Error('Coupon usage limit reached')
        }
        await tx.coupon.update({
          where: { id: couponId },
          data: { usedCount: { increment: 1 } },
        })
      }

      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: user?.id,
          addressId: verifiedAddressId,
          shippingName: data.fullName,
          shippingPhone: data.phone,
          shippingEmail: data.email,
          shippingLine1: data.line1,
          shippingLine2: data.line2,
          shippingCity: data.city,
          shippingState: data.state,
          shippingPincode: data.pincode,
          status: data.paymentMethod === 'COD' ? 'CONFIRMED' : 'PENDING',
          paymentStatus: data.paymentMethod === 'COD' ? 'COD_PENDING' : 'PENDING',
          paymentMethod: data.paymentMethod as 'RAZORPAY' | 'COD',
          subtotal,
          discount,
          shippingCharge,
          taxAmount,
          totalAmount,
          couponId,
          couponCode,
          notes: data.notes,
          items: { create: orderItems },
          statusHistory: {
            create: data.paymentMethod === 'COD'
              ? [
                  { status: 'PENDING', note: 'Order created' },
                  { status: 'CONFIRMED', note: 'COD order confirmed' },
                ]
              : [{ status: 'PENDING', note: 'Order created' }],
          },
        },
      })

      await tx.payment.create({
        data: {
          orderId: newOrder.id,
          amount: totalAmount,
          status: data.paymentMethod === 'COD' ? 'COD_PENDING' : 'PENDING',
          method: data.paymentMethod as 'RAZORPAY' | 'COD',
        },
      })

      await tx.cartItem.deleteMany({
        where: user ? { userId: user.id } : { sessionId: sessionId! },
      })

      for (const item of orderItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { salesCount: { increment: item.quantity } },
        })
      }

      return newOrder
    })

    // For Razorpay, create Razorpay order; roll back stock/coupon/sales if gateway fails
    if (data.paymentMethod === 'RAZORPAY') {
      try {
        const razorpayOrder = await createRazorpayOrder({
          amount: Math.round(totalAmount * 100),
          receipt: order.orderNumber,
          notes: {
            order_id: order.id,
            order_number: order.orderNumber,
          },
        })

        await prisma.$transaction([
          prisma.order.update({
            where: { id: order.id },
            data: { razorpayOrderId: razorpayOrder.id },
          }),
          prisma.payment.update({
            where: { orderId: order.id },
            data: { razorpayOrderId: razorpayOrder.id },
          }),
        ])

        return {
          success: true,
          orderId: order.id,
          orderNumber: order.orderNumber,
          razorpay: {
            key: getRazorpayKeyId(),
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            name: process.env.NEXT_PUBLIC_APP_NAME || 'Shriyam Ayurvedic',
            description: `Order #${order.orderNumber}`,
            prefill: {
              name: data.fullName,
              email: data.email,
              contact: data.phone,
            },
          },
        }
      } catch (rzpError) {
        console.error('Razorpay order creation failed, restoring stock:', rzpError)
        await prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'PAYMENT_FAILED', paymentStatus: 'FAILED' },
          })
          await tx.payment.update({
            where: { orderId: order.id },
            data: { status: 'FAILED', metadata: JSON.stringify('Razorpay order creation failed') },
          })
          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: 'PAYMENT_FAILED',
              note: 'Failed to initialize payment gateway',
            },
          })
          for (const item of orderItems) {
            await returnStock(item.productId, item.quantity, item.variantId, 'Gateway initialization failed', tx)
            await tx.product.update({
              where: { id: item.productId },
              data: { salesCount: { decrement: item.quantity } },
            })
          }
          if (couponId) {
            await tx.coupon.update({
              where: { id: couponId },
              data: { usedCount: { decrement: 1 } },
            })
          }
        })
        return { success: false, error: 'Payment gateway could not be initialized. Please check payment configuration or choose Cash on Delivery.' }
      }
    }

    await createAuditLog({
      userId: user?.id,
      action: 'ORDER_CREATED',
      entity: 'Order',
      entityId: order.id,
      newData: { orderNumber: order.orderNumber, total: totalAmount, paymentMethod: 'COD' },
    })

    return {
      success: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
    }
  } catch (error) {
    console.error('Checkout error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Checkout failed' }
  }
}

export async function verifyPaymentAction(data: {
  orderId: string
  razorpayOrderId: string
  razorpayPaymentId: string
  razorpaySignature: string
}) {
  try {
    const isValid = verifyRazorpaySignature({
      orderId: data.razorpayOrderId,
      paymentId: data.razorpayPaymentId,
      signature: data.razorpaySignature,
    })

    if (!isValid) {
      return { success: false, error: 'Payment verification failed - invalid signature' }
    }

    const user = await getSession()

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: data.orderId },
      })

      if (!order) {
        throw new Error('Order not found')
      }

      // Ensure the signed Razorpay order ID matches this exact database order
      if (order.razorpayOrderId !== data.razorpayOrderId) {
        throw new Error('Order ID mismatch')
      }

      // Prevent logged-in user from modifying another user's order
      if (order.userId && order.userId !== user?.id) {
        throw new Error('Unauthorized order access')
      }

      // Atomic idempotency guard: only transition if not already PAID
      const updated = await tx.order.updateMany({
        where: { id: data.orderId, paymentStatus: { not: 'PAID' } },
        data: {
          status: 'CONFIRMED',
          paymentStatus: 'PAID',
          razorpayPaymentId: data.razorpayPaymentId,
          razorpaySignature: data.razorpaySignature,
        },
      })

      if (updated.count === 0) return

      await tx.payment.update({
        where: { orderId: data.orderId },
        data: {
          status: 'PAID',
          razorpayPaymentId: data.razorpayPaymentId,
          razorpaySignature: data.razorpaySignature,
        },
      })

      await tx.orderStatusHistory.create({
        data: {
          orderId: data.orderId,
          status: 'CONFIRMED',
          note: `Payment verified. Razorpay Payment ID: ${data.razorpayPaymentId}`,
        },
      })
    })

    await createAuditLog({
      userId: user?.id,
      action: 'PAYMENT_VERIFIED',
      entity: 'Payment',
      entityId: data.orderId,
      newData: {
        razorpayPaymentId: data.razorpayPaymentId,
      },
    })

    return { success: true }
  } catch (error) {
    console.error('Payment verification error:', error)
    return { success: false, error: 'Payment verification failed' }
  }
}

export async function handlePaymentFailureAction(data: {
  orderId: string
  razorpayOrderId: string
  errorCode?: string
  errorDescription?: string
}) {
  try {
    const user = await getSession()

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: data.orderId },
        include: { items: true },
      })

      if (!order) return
      if (order.razorpayOrderId !== data.razorpayOrderId) return
      if (order.userId && order.userId !== user?.id) return

      // Atomic guard: never fail a PAID order and never return stock twice
      const updated = await tx.order.updateMany({
        where: {
          id: data.orderId,
          paymentStatus: { notIn: ['PAID', 'FAILED', 'REFUNDED'] },
        },
        data: {
          status: 'PAYMENT_FAILED',
          paymentStatus: 'FAILED',
        },
      })

      if (updated.count === 0) return

      await tx.payment.update({
        where: { orderId: data.orderId },
        data: {
          status: 'FAILED',
          metadata: JSON.stringify({
            errorCode: data.errorCode,
            errorDescription: data.errorDescription,
          }),
        },
      })

      await tx.orderStatusHistory.create({
        data: {
          orderId: data.orderId,
          status: 'PAYMENT_FAILED',
          note: `Payment failed: ${data.errorDescription || 'Unknown error'}`,
        },
      })

      for (const item of order.items) {
        await returnStock(item.productId, item.quantity, item.variantId, 'Payment failed', tx)
      }
    })

    return { success: true }
  } catch (error) {
    console.error('Payment failure handling error:', error)
    return { success: false, error: 'Failed to process payment failure' }
  }
}
