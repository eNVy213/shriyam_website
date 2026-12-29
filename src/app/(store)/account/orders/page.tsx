import Link from 'next/link'
import { getUserOrdersAction } from '@/app/actions/customer'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatPrice, formatDate } from '@/lib/utils'
import { Package } from 'lucide-react'

export default async function OrdersPage() {
  const orders = await getUserOrdersAction()

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-text-primary">Order History</h2>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="h-12 w-12 text-text-secondary/30 mx-auto mb-3" />
            <p className="text-text-secondary mb-4">You haven&apos;t placed any orders yet.</p>
            <Button asChild><Link href="/shop">Start Shopping</Link></Button>
          </CardContent>
        </Card>
      ) : (
        orders.map(order => (
          <Card key={order.id}>
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-mono font-semibold text-sm">{order.orderNumber}</span>
                  <Badge variant={order.status === 'DELIVERED' ? 'success' : order.status === 'CANCELLED' ? 'destructive' : 'secondary'}>
                    {order.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-text-secondary">
                  Placed on {formatDate(order.createdAt)} · {order.itemCount} item{order.itemCount !== 1 ? 's' : ''}
                </p>
                {order.trackingNumber && (
                  <p className="text-xs text-primary mt-1">
                    Tracking: {order.trackingNumber} {order.shippingProvider ? `(${order.shippingProvider})` : ''}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4">
                <span className="font-semibold">{formatPrice(order.totalAmount)}</span>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/account/orders/${order.id}`}>View Details</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
