import Link from 'next/link'
import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { formatPrice } from '@/lib/utils'
import { Plus, Edit } from 'lucide-react'
import ArchiveProductButton from '@/components/admin/archive-product-button'

export default async function AdminProductsPage() {
  await requireAdminPage()
  const products = await prisma.product.findMany({
    include: {
      category: { select: { name: true } },
      inventoryBatches: {
        where: {
          remainingQty: { gt: 0 },
          OR: [{ expiryDate: null }, { expiryDate: { gt: new Date() } }],
        },
        select: { remainingQty: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Products</h1>
          <p className="text-sm text-text-secondary">{products.length} total products</p>
        </div>
        <Button asChild>
          <Link href="/admin/products/new"><Plus className="h-4 w-4" /> Add Product</Link>
        </Button>
      </div>

      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-text-secondary">
                  No products yet. Click &ldquo;Add Product&rdquo; to create your first supplement.
                </TableCell>
              </TableRow>
            ) : (
              products.map(p => {
                const stock = p.inventoryBatches.reduce((sum, b) => sum + b.remainingQty, 0)
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                    <TableCell className="text-text-secondary">{p.category?.name || '—'}</TableCell>
                    <TableCell>{formatPrice(Number(p.price))}</TableCell>
                    <TableCell>
                      <Badge variant={stock === 0 ? 'destructive' : stock <= 5 ? 'warning' : 'success'}>
                        {stock}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.status === 'ACTIVE' ? 'default' : p.status === 'ARCHIVED' ? 'destructive' : 'secondary'}>
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/products/${p.id}`}><Edit className="h-3.5 w-3.5" /></Link>
                      </Button>
                      {p.status !== 'ARCHIVED' && <ArchiveProductButton productId={p.id} />}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
