import Link from 'next/link'
import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatPrice, formatDate } from '@/lib/utils'
import { IndianRupee, ShoppingCart, Users, Package, AlertTriangle, Clock } from 'lucide-react'

function getDashboardDateBounds(days: number) {
  const now = Date.now()
  return {
    since: new Date(now - days * 24 * 60 * 60 * 1000),
    expiryCutoff: new Date(now + 60 * 24 * 60 * 60 * 1000),
  }
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>
}) {
  await requireAdminPage()
  const params = await searchParams
  const parsedDays = parseInt(params.days || '30', 10)
  const days = Number.isFinite(parsedDays) && parsedDays > 0 ? Math.min(parsedDays, 365) : 30
  const { since, expiryCutoff } = getDashboardDateBounds(days)

  const [
    revenueAgg,
    totalOrders,
    pendingOrders,
    completedOrders,
    cancelledOrders,
    totalCustomers,
    totalProducts,
    recentOrders,
    bestsellers,
    expiringBatches,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { paymentStatus: 'PAID', createdAt: { gte: since } },
      _sum: { totalAmount: true },
    }),
    prisma.order.count({ where: { createdAt: { gte: since } } }),
    prisma.order.count({ where: { status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING'] } } }),
    prisma.order.count({ where: { status: 'DELIVERED' } }),
    prisma.order.count({ where: { status: 'CANCELLED' } }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.product.count({ where: { status: { not: 'ARCHIVED' } } }),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      select: { id: true, orderNumber: true, shippingName: true, status: true, totalAmount: true, createdAt: true },
    }),
    prisma.product.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { salesCount: 'desc' },
      take: 5,
      select: { id: true, name: true, salesCount: true, price: true },
    }),
    prisma.inventoryBatch.findMany({
      where: {
        remainingQty: { gt: 0 },
        expiryDate: { lte: expiryCutoff },
      },
      include: { product: { select: { name: true } } },
      take: 5,
    }),
  ])

  const revenue = Number(revenueAgg._sum.totalAmount || 0)

  const stats = [
    { label: `Revenue (${days}d)`, value: formatPrice(revenue), icon: IndianRupee },
    { label: `Orders (${days}d)`, value: totalOrders.toString(), icon: ShoppingCart },
    { label: 'Customers', value: totalCustomers.toString(), icon: Users },
    { label: 'Active Products', value: totalProducts.toString(), icon: Package },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Dashboard Overview</h1>
          <p className="text-sm text-text-secondary">Monitor store sales, orders, and inventory health.</p>
        </div>
        <div className="flex gap-2">
          {[7, 30, 90].map(d => (
            <Link
              key={d}
              href={`/admin?days=${d}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${days === d ? 'bg-primary text-white border-primary' : 'bg-surface border-border hover:bg-secondary'}`}
            >
              Last {d}d
            </Link>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => {
          const Icon = s.icon
          return (
            <Card key={s.label}>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-text-secondary">{s.label}</p>
                  <p className="text-2xl font-bold mt-1">{s.value}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Order Status Breakdown */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card><CardContent className="p-4 flex justify-between items-center"><span className="text-sm text-text-secondary">Pending / Processing</span><Badge variant="warning">{pendingOrders}</Badge></CardContent></Card>
        <Card><CardContent className="p-4 flex justify-between items-center"><span className="text-sm text-text-secondary">Delivered</span><Badge variant="success">{completedOrders}</Badge></CardContent></Card>
        <Card><CardContent className="p-4 flex justify-between items-center"><span className="text-sm text-text-secondary">Cancelled</span><Badge variant="destructive">{cancelledOrders}</Badge></CardContent></Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Orders</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {recentOrders.length === 0 ? (
              <p className="text-sm text-text-secondary">No orders yet.</p>
            ) : (
              recentOrders.map(o => (
                <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-secondary">
                  <div>
                    <p className="font-mono font-medium">{o.orderNumber}</p>
                    <p className="text-xs text-text-secondary">{o.shippingName} · {formatDate(o.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatPrice(Number(o.totalAmount))}</p>
                    <Badge variant="secondary" className="text-[10px]">{o.status}</Badge>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Bestsellers & Expiry Alerts */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Best-Selling Products</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {bestsellers.length === 0 ? (
                <p className="text-sm text-text-secondary">No active products yet.</p>
              ) : (
                bestsellers.map(p => (
                  <div key={p.id} className="flex justify-between text-sm">
                    <span className="truncate">{p.name}</span>
                    <span className="text-text-secondary shrink-0">{p.salesCount} sold · {formatPrice(Number(p.price))}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Clock className="h-4 w-4 text-warning" /> Expiring Batches (60 days)</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {expiringBatches.length === 0 ? (
                <p className="text-sm text-text-secondary">No batches expiring soon.</p>
              ) : (
                expiringBatches.map(b => (
                  <div key={b.id} className="flex justify-between text-sm text-amber-700 bg-amber-50 p-2 rounded-lg">
                    <span className="flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> {b.product.name} ({b.batchNumber || 'No batch'})</span>
                    <span>{b.remainingQty} left · {b.expiryDate ? formatDate(b.expiryDate) : ''}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
