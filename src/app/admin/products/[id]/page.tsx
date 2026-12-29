import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import ProductForm from '@/components/admin/product-form'

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage()
  const { id } = await params
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { name: 'asc' }, select: { id: true, name: true } }),
  ])

  if (!product) notFound()

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Edit Product</h1>
        <p className="text-sm text-text-secondary">{product.name}</p>
      </div>
      <ProductForm
        categories={categories}
        product={{
          ...product,
          price: Number(product.price),
          compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
          costPrice: product.costPrice ? Number(product.costPrice) : null,
          taxRate: product.taxRate ? Number(product.taxRate) : null,
        }}
      />
    </div>
  )
}
