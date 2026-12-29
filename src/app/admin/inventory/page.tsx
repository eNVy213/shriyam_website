import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { formatDate } from '@/lib/utils'
import InventoryForms from '@/components/admin/inventory-forms'

export default async function AdminInventoryPage() {
  await requireAdminPage()
  const [products, batches, adjustments] = await Promise.all([
    prisma.product.findMany({
      where: { status: { not: 'ARCHIVED' } },
      include: { inventoryBatches: { where: { remainingQty: { gt: 0 } } } },
      orderBy: { name: 'asc' },
    }),
    prisma.inventoryBatch.findMany({
      where: { remainingQty: { gt: 0 } },
      include: { product: { select: { name: true, sku: true } } },
      orderBy: { expiryDate: 'asc' },
      take: 30,
    }),
    prisma.inventoryAdjustment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Inventory Management</h1>
        <p className="text-sm text-text-secondary">FEFO batch tracking, expiry monitoring, and stock adjustments.</p>
      </div>

      <InventoryForms products={products.map(p => ({ id: p.id, name: p.name }))} />

      <Card>
        <CardHeader><CardTitle className="text-base">Active Batches (FEFO Order)</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Batch #</TableHead>
                <TableHead>Remaining</TableHead>
                <TableHead>Expiry Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-6 text-text-secondary">No active inventory batches.</TableCell></TableRow>
              ) : (
                batches.map(b => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.product.name}</TableCell>
                    <TableCell className="font-mono text-xs">{b.batchNumber || '—'}</TableCell>
                    <TableCell><Badge variant={b.remainingQty <= 5 ? 'warning' : 'success'}>{b.remainingQty}</Badge></TableCell>
                    <TableCell className="text-xs">{b.expiryDate ? formatDate(b.expiryDate) : 'No expiry'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent Stock Adjustments</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>New Qty</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adjustments.map(a => (
                <TableRow key={a.id}>
                  <TableCell><Badge variant="secondary">{a.type}</Badge></TableCell>
                  <TableCell className={a.quantity >= 0 ? 'text-success' : 'text-destructive'}>{a.quantity >= 0 ? `+${a.quantity}` : a.quantity}</TableCell>
                  <TableCell>{a.newQty}</TableCell>
                  <TableCell className="text-xs text-text-secondary">{a.reason || '—'}</TableCell>
                  <TableCell className="text-xs text-text-secondary">{formatDate(a.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
