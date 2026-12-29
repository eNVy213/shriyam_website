import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import ProductForm from '@/components/admin/product-form'

export default async function NewProductPage() {
  await requireAdminPage()
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  })

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Add New Product</h1>
        <p className="text-sm text-text-secondary">Include complete Ayurvedic labelling and regulatory details before publishing.</p>
      </div>
      <ProductForm categories={categories} />
    </div>
  )
}
