import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { prisma } from '@/lib/db'
import Breadcrumbs from '@/components/layout/breadcrumbs'
import ProductCard from '@/components/product/product-card'

interface CategoryPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params
  try {
    const category = await prisma.category.findUnique({ where: { slug } })
    if (!category) return { title: 'Category Not Found' }
    return {
      title: category.seoTitle || category.name,
      description: category.seoDesc || category.description || undefined,
    }
  } catch {
    return { title: 'Category' }
  }
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params

  let category = null
  try {
    category = await prisma.category.findUnique({
      where: { slug },
      include: {
        products: {
          where: { status: 'ACTIVE' },
          include: { images: { where: { isPrimary: true }, take: 1 } },
          orderBy: { createdAt: 'desc' },
        },
      },
    })
  } catch {
    notFound()
  }

  if (!category || !category.isActive) notFound()

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[
        { label: 'Home', href: '/' },
        { label: 'Shop', href: '/shop' },
        { label: category.name },
      ]} />

      <div className="mt-6 mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">{category.name}</h1>
        {category.description && <p className="text-text-secondary mt-2 max-w-2xl">{category.description}</p>}
      </div>

      {category.products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {category.products.map(p => (
            <ProductCard
              key={p.id}
              product={{
                id: p.id,
                name: p.name,
                slug: p.slug,
                price: Number(p.price),
                compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
                image: p.images[0]?.url || null,
                category: category.name,
                avgRating: Number(p.avgRating),
                reviewCount: p.reviewCount,
                isFeatured: p.isFeatured,
                isBestseller: p.isBestseller,
              }}
            />
          ))}
        </div>
      ) : (
        <p className="text-text-secondary py-12 text-center">No products in this category yet.</p>
      )}
    </div>
  )
}
