import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getOrderDetailsAction } from '@/app/actions/customer'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { formatPrice, formatDateTime } from '@/lib/utils'
import CancelOrderButton from '@/components/account/cancel-order-button'
import { ArrowLeft, FileText, Truck } from 'lucide-react'

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await getOrderDetailsAction(id)
  if (!order) notFound()

  const canCancel = ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status) && !order.cancelReason

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <Link href="/account/orders" className="inline-flex items-center gap-1 text-sm text-text-secondary hover:text-primary mb-2">
            <ArrowLeft className="h-4 w-4" /> Back to Orders
          </Link>
          <h2 className="text-xl font-bold text-text-primary">Order #{order.orderNumber}</h2>
          <p className="text-xs text-text-secondary">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={order.status === 'DELIVERED' ? 'success' : order.status === 'CANCELLED' ? 'destructive' : 'default'}>
            {order.status.replace(/_/g, ' ')}
          </Badge>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/api/orders/${order.id}/invoice`} target="_blank">
              <FileText className="h-4 w-4" /> GST Invoice
            </Link>
          </Button>
        </div>
      </div>

      {/* Tracking */}
      {(order.trackingNumber || order.awbNumber) && (
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Truck className="h-4 w-4 text-primary" /> Shipment Tracking</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1">
            {order.shippingProvider && <p><strong>Courier:</strong> {order.shippingProvider}</p>}
            <p><strong>Tracking / AWB:</strong> {order.awbNumber || order.trackingNumber}</p>
          </CardContent>
        </Card>
      )}

      {/* Items */}
      <Card>
        <CardHeader><CardTitle className="text-base">Items</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {order.items.map(item => (
            <div key={item.id} className="flex justify-between text-sm">
              <div>
                <p className="font-medium">{item.productName}</p>
                {item.variantName && <p className="text-xs text-text-secondary">{item.variantName}</p>}
                <p className="text-xs text-text-secondary">Qty: {item.quantity} × {formatPrice(item.price)}</p>
              </div>
              <span className="font-medium">{formatPrice(item.total)}</span>
            </div>
          ))}
          <Separator />
          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-text-secondary">Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-success"><span>Discount</span><span>-{formatPrice(order.discount)}</span></div>}
            <div className="flex justify-between"><span className="text-text-secondary">Shipping</span><span>{order.shippingCharge === 0 ? 'Free' : formatPrice(order.shippingCharge)}</span></div>
            {order.taxAmount > 0 && <div className="flex justify-between"><span className="text-text-secondary">Tax</span><span>{formatPrice(order.taxAmount)}</span></div>}
            <div className="flex justify-between font-semibold text-base pt-2"><span>Total</span><span>{formatPrice(order.totalAmount)}</span></div>
          </div>
        </CardContent>
      </Card>

      {/* Shipping Address & Status History */}
      <div className="grid sm:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Delivery Address</CardTitle></CardHeader>
          <CardContent className="text-sm text-text-secondary space-y-1">
            <p className="font-medium text-text-primary">{order.shippingName}</p>
            <p>{order.shippingLine1}</p>
            {order.shippingLine2 && <p>{order.shippingLine2}</p>}
            <p>{order.shippingCity}, {order.shippingState} - {order.shippingPincode}</p>
            <p>Phone: {order.shippingPhone}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Order Timeline</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {order.statusHistory.map(h => (
              <div key={h.id} className="text-sm border-l-2 border-primary/40 pl-3">
                <p className="font-medium">{h.status.replace(/_/g, ' ')}</p>
                {h.note && <p className="text-xs text-text-secondary">{h.note}</p>}
                <p className="text-[11px] text-text-secondary/70">{formatDateTime(h.createdAt)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {canCancel && <CancelOrderButton orderId={order.id} />}
      {order.cancelReason && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
          Cancellation requested: {order.cancelReason}
        </div>
      )}
    </div>
  )
}
