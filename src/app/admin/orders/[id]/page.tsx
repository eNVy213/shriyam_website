import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { formatPrice, formatDateTime } from '@/lib/utils'
import AdminOrderActions from '@/components/admin/order-actions'
import { FileText, ArrowLeft } from 'lucide-react'

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage()
  const { id } = await params
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: 'desc' } },
      payment: true,
    },
  })

  if (!order) notFound()

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm text-text-secondary hover:text-primary mb-2">
            <ArrowLeft className="h-4 w-4" /> Back to Orders
          </Link>
          <h1 className="text-2xl font-bold">Order #{order.orderNumber}</h1>
          <p className="text-xs text-text-secondary">Created {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          <Badge>{order.status}</Badge>
          <Badge variant={order.paymentStatus === 'PAID' ? 'success' : 'secondary'}>{order.paymentStatus}</Badge>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/api/orders/${order.id}/invoice`} target="_blank">
              <FileText className="h-4 w-4" /> Print / Invoice
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Order Items</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {order.items.map(i => (
                <div key={i.id} className="flex justify-between text-sm">
                  <div>
                    <p className="font-medium">{i.productName}</p>
                    <p className="text-xs text-text-secondary">SKU: {i.productSku} · Qty: {i.quantity} × {formatPrice(Number(i.price))}</p>
                  </div>
                  <span className="font-medium">{formatPrice(Number(i.total))}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span>{formatPrice(Number(order.totalAmount))}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Status History</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {order.statusHistory.map(h => (
                <div key={h.id} className="border-l-2 border-primary/40 pl-3 text-sm">
                  <p className="font-medium">{h.status}</p>
                  {h.note && <p className="text-xs text-text-secondary">{h.note}</p>}
                  <p className="text-[11px] text-text-secondary/70">{formatDateTime(h.createdAt)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Customer &amp; Shipping</CardTitle></CardHeader>
            <CardContent className="text-sm text-text-secondary space-y-1">
              <p className="font-medium text-text-primary">{order.shippingName}</p>
              <p>{order.shippingPhone}</p>
              {order.shippingEmail && <p>{order.shippingEmail}</p>}
              <p className="pt-2">{order.shippingLine1}</p>
              {order.shippingLine2 && <p>{order.shippingLine2}</p>}
              <p>{order.shippingCity}, {order.shippingState} - {order.shippingPincode}</p>
            </CardContent>
          </Card>

          <AdminOrderActions
            orderId={order.id}
            currentStatus={order.status}
            trackingNumber={order.trackingNumber || ''}
            shippingProvider={order.shippingProvider || ''}
            canRefund={order.paymentStatus === 'PAID'}
          />
        </div>
      </div>
    </div>
  )
}
