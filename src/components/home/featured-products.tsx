import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { prisma } from '@/lib/db'
import ProductCard from '@/components/product/product-card'

export default async function FeaturedProducts() {
  let products: Array<{
    id: string
    name: string
    slug: string
    price: number
    compareAtPrice: number | null
    image: string | null
    category: string | null
    avgRating: number
    reviewCount: number
    isFeatured: boolean
    isBestseller: boolean
  }> = []

  try {
    const rows = await prisma.product.findMany({
      where: { status: 'ACTIVE', isFeatured: true },
      include: {
        images: { where: { isPrimary: true }, take: 1 },
        category: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 4,
    })
    products = rows.map(p => ({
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
    }))
  } catch {
    // DB not connected
  }

  return (
    <section className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-text-primary mb-3">Featured Products</h2>
          <p className="text-text-secondary max-w-md mx-auto">Hand-picked wellness essentials, curated for you.</p>
        </div>
        {products.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="border-2 border-dashed border-border rounded-2xl p-12 text-center">
            <ShoppingBag className="h-12 w-12 text-text-secondary/30 mx-auto mb-4" />
            <p className="text-text-secondary mb-4">Featured products will appear here once added via the admin dashboard.</p>
            <Button variant="outline" asChild>
              <Link href="/shop">Browse All Products</Link>
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
