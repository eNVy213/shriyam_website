import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { formatPrice, formatDate } from '@/lib/utils'

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdminPage()
  const params = await searchParams
  const q = params.q?.trim()

  const customers = await prisma.user.findMany({
    where: {
      role: 'CUSTOMER',
      ...(q
        ? {
            OR: [
              { firstName: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      orders: {
        where: { paymentStatus: 'PAID' },
        select: { totalAmount: true },
      },
      _count: { select: { orders: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Customers</h1>
          <p className="text-sm text-text-secondary">Registered customer directory and lifetime spend.</p>
        </div>
        <form className="flex gap-2">
          <Input name="q" defaultValue={q} placeholder="Search name, email, phone..." className="w-60" />
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </div>

      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Orders</TableHead>
              <TableHead>Total Spent</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map(c => {
              const spent = c.orders.reduce((sum, o) => sum + Number(o.totalAmount), 0)
              return (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.firstName} {c.lastName}</TableCell>
                  <TableCell className="text-sm text-text-secondary">{c.email}</TableCell>
                  <TableCell className="text-sm text-text-secondary">{c.phone || '—'}</TableCell>
                  <TableCell>{c._count.orders}</TableCell>
                  <TableCell className="font-medium">{formatPrice(spent)}</TableCell>
                  <TableCell className="text-xs text-text-secondary">{formatDate(c.createdAt)}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
