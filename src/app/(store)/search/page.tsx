import { Metadata } from 'next'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db'
import Breadcrumbs from '@/components/layout/breadcrumbs'
import ProductCard from '@/components/product/product-card'
import { Search as SearchIcon } from 'lucide-react'

export const metadata: Metadata = { title: 'Search Results' }

interface SearchPageProps {
  searchParams: Promise<{ q?: string; page?: string }>
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams
  const q = params.q?.trim() || ''
  const parsedPage = parseInt(params.page || '1', 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const limit = 12

  let products: Prisma.ProductGetPayload<{
    include: { images: true; category: { select: { name: true } } }
  }>[] = []
  let total = 0

  if (q) {
    try {
      const where = {
        status: 'ACTIVE' as const,
        OR: [
          { name: { contains: q, mode: 'insensitive' as const } },
          { shortDescription: { contains: q, mode: 'insensitive' as const } },
          { description: { contains: q, mode: 'insensitive' as const } },
        ],
      }
      ;[products, total] = await Promise.all([
        prisma.product.findMany({
          where,
          include: { images: { where: { isPrimary: true }, take: 1 }, category: { select: { name: true } } },
          orderBy: { salesCount: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.product.count({ where }),
      ])
    } catch {
      // DB not connected
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Search' }]} />
      <h1 className="text-2xl font-bold text-text-primary mt-6 mb-2">
        {q ? `Search results for "${q}"` : 'Search'}
      </h1>
      <p className="text-sm text-text-secondary mb-8">{total} result{total !== 1 ? 's' : ''} found</p>

      {products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map(p => (
            <ProductCard key={p.id} product={{
              id: p.id, name: p.name, slug: p.slug,
              price: Number(p.price),
              compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
              image: p.images[0]?.url || null,
              category: p.category?.name || null,
              avgRating: Number(p.avgRating), reviewCount: p.reviewCount,
            }} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <SearchIcon className="h-16 w-16 text-text-secondary/20 mx-auto mb-4" />
          <p className="text-text-secondary">{q ? 'No products found matching your search.' : 'Enter a search term to find products.'}</p>
        </div>
      )}
    </div>
  )
}
