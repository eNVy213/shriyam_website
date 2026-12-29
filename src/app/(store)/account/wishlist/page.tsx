import Link from 'next/link'
import { getWishlistAction } from '@/app/actions/customer'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import ProductCard from '@/components/product/product-card'
import { Heart } from 'lucide-react'

export default async function WishlistPage() {
  const items = await getWishlistAction()

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-text-primary">My Wishlist</h2>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Heart className="h-12 w-12 text-text-secondary/30 mx-auto mb-3" />
            <p className="text-text-secondary mb-4">Your wishlist is empty.</p>
            <Button asChild><Link href="/shop">Explore Products</Link></Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {items.map(item => (
            <ProductCard
              key={item.id}
              product={{
                id: item.productId,
                name: item.product.name,
                slug: item.product.slug,
                price: item.product.price,
                compareAtPrice: item.product.compareAtPrice,
                image: item.product.image,
                category: item.product.category,
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
