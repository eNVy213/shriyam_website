import { Suspense } from 'react'
import { Metadata } from 'next'
import Link from 'next/link'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db'
import Breadcrumbs from '@/components/layout/breadcrumbs'
import ProductCard from '@/components/product/product-card'
import ShopSortSelect from '@/components/product/shop-sort-select'
import { ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Shop All Products',
  description: 'Browse our complete collection of authentic Ayurvedic supplements.',
}

interface ShopPageProps {
  searchParams: Promise<{ category?: string; sort?: string; page?: string }>
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams
  const parsedPage = parseInt(params.page || '1', 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const limit = 12
  const sort = params.sort || 'newest'

  let products: Prisma.ProductGetPayload<{
    include: { images: true; category: { select: { name: true } } }
  }>[] = []
  let total = 0

  try {
    const orderBy: Record<string, string> = {}
    switch (sort) {
      case 'price_asc': orderBy.price = 'asc'; break
      case 'price_desc': orderBy.price = 'desc'; break
      case 'popular': orderBy.salesCount = 'desc'; break
      default: orderBy.createdAt = 'desc'
    }

    const where: Record<string, unknown> = { status: 'ACTIVE' as const }
    if (params.category) {
      where.category = { slug: params.category }
    }

    ;[products, total] = await Promise.all([
      prisma.product.findMany({
        where: where as never,
        include: {
          images: { where: { isPrimary: true }, take: 1 },
          category: { select: { name: true } },
        },
        orderBy: orderBy as never,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where: where as never }),
    ])
  } catch {
    // DB not connected
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Shop' }]} />

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Shop All Products</h1>
          <p className="text-sm text-text-secondary mt-1">{total} product{total !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-secondary">Sort by:</span>
          <Suspense fallback={<div className="h-8 w-36 rounded-lg border border-border bg-secondary/50" />}>
            <ShopSortSelect value={sort} />
          </Suspense>
        </div>
      </div>

      {products.length > 0 ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map(p => (
              <ProductCard
                key={p.id}
                product={{
                  id: p.id,
                  name: p.name,
                  slug: p.slug,
                  price: Number(p.price),
                  compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
                  image: p.images[0]?.url || null,
                  category: p.category?.name || null,
                  avgRating: Number(p.avgRating),
                  reviewCount: p.reviewCount,
                  isFeatured: p.isFeatured,
                  isBestseller: p.isBestseller,
                }}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-10">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <Link
                  key={p}
                  href={`/shop?page=${p}&sort=${sort}${params.category ? `&category=${params.category}` : ''}`}
                  className={`px-3 py-1.5 rounded-lg text-sm ${p === page ? 'bg-primary text-white' : 'bg-surface border border-border hover:bg-secondary'}`}
                >
                  {p}
                </Link>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="border-2 border-dashed border-border rounded-2xl p-16 text-center">
          <ShoppingBag className="h-16 w-16 text-text-secondary/20 mx-auto mb-4" />
          <h2 className="text-lg font-medium text-text-primary mb-2">No products yet</h2>
          <p className="text-text-secondary mb-6">Products will appear here once added through the admin dashboard.</p>
          <Button variant="outline" asChild>
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      )}
    </div>
  )
}
