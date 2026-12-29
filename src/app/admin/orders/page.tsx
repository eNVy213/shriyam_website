import Link from 'next/link'
import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { formatPrice, formatDate } from '@/lib/utils'

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>
}) {
  await requireAdminPage()
  const params = await searchParams
  const q = params.q?.trim()
  const status = params.status

  const where: Record<string, unknown> = {}
  if (q) {
    where.OR = [
      { orderNumber: { contains: q, mode: 'insensitive' } },
      { shippingName: { contains: q, mode: 'insensitive' } },
      { shippingPhone: { contains: q } },
    ]
  }
  if (status) {
    where.status = status
  }

  const orders = await prisma.order.findMany({
    where: where as never,
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Orders</h1>
          <p className="text-sm text-text-secondary">Manage customer orders, shipping, and refunds.</p>
        </div>
        <form className="flex gap-2">
          <Input name="q" defaultValue={q} placeholder="Order #, name, or mobile..." className="w-60" />
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </div>

      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Total</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-text-secondary">No orders found.</TableCell></TableRow>
            ) : (
              orders.map(o => (
                <TableRow key={o.id}>
                  <TableCell className="font-mono text-xs font-medium">{o.orderNumber}</TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">{o.shippingName}</p>
                    <p className="text-xs text-text-secondary">{o.shippingPhone}</p>
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">{formatDate(o.createdAt)}</TableCell>
                  <TableCell>
                    <Badge variant={o.paymentStatus === 'PAID' ? 'success' : o.paymentStatus === 'FAILED' ? 'destructive' : 'secondary'}>
                      {o.paymentMethod} · {o.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell><Badge variant="outline">{o.status.replace(/_/g, ' ')}</Badge></TableCell>
                  <TableCell className="font-medium">{formatPrice(Number(o.totalAmount))}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/admin/orders/${o.id}`}>Manage</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
