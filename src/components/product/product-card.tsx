'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ShoppingBag, Star, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { addToCartAction } from '@/app/actions/cart'
import { formatPrice, getDiscountPercentage } from '@/lib/utils'

interface ProductCardProps {
  product: {
    id: string
    name: string
    slug: string
    price: number
    compareAtPrice?: number | null
    image?: string | null
    category?: string | null
    avgRating?: number
    reviewCount?: number
    isFeatured?: boolean
    isBestseller?: boolean
  }
  onAddToCart?: (productId: string) => void | Promise<void>
}

export default function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const [loading, setLoading] = useState(false)
  const [added, setAdded] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const discount = product.compareAtPrice
    ? getDiscountPercentage(product.price, product.compareAtPrice)
    : 0

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (loading) return

    if (onAddToCart) {
      await onAddToCart(product.id)
      return
    }

    setLoading(true)
    try {
      const result = await addToCartAction({ productId: product.id, quantity: 1 })
      if (result.success) {
        setAdded(true)
        toast({
          title: 'Added to cart',
          description: `${product.name} has been added to your cart.`,
          variant: 'success',
        })
        router.refresh()
        setTimeout(() => setAdded(false), 2000)
      } else {
        toast({
          title: 'Could not add to cart',
          description: result.error || 'Failed to add product to cart.',
          variant: 'destructive',
        })
      }
    } catch {
      toast({
        title: 'Error',
        description: 'Something went wrong while adding to cart.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="group relative bg-surface rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Image */}
      <Link href={`/products/${product.slug}`} className="block relative aspect-square overflow-hidden bg-secondary">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-text-secondary/30">
            <ShoppingBag className="h-12 w-12" />
          </div>
        )}
        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {discount > 0 && <Badge variant="success" className="text-[10px]">{discount}% OFF</Badge>}
          {product.isBestseller && <Badge className="text-[10px] bg-accent text-white">Bestseller</Badge>}
        </div>
      </Link>

      {/* Info */}
      <div className="p-3 sm:p-4">
        {product.category && (
          <p className="text-xs text-text-secondary uppercase tracking-wide mb-1">{product.category}</p>
        )}
        <Link href={`/products/${product.slug}`}>
          <h3 className="text-sm font-medium text-text-primary line-clamp-2 hover:text-primary transition-colors mb-1.5">{product.name}</h3>
        </Link>

        {/* Rating */}
        {(product.avgRating ?? 0) > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <div className="flex">
              {[1, 2, 3, 4, 5].map(s => (
                <Star key={s} className={`h-3 w-3 ${s <= Math.round(product.avgRating || 0) ? 'text-accent fill-accent' : 'text-border'}`} />
              ))}
            </div>
            <span className="text-xs text-text-secondary">({product.reviewCount})</span>
          </div>
        )}

        {/* Price */}
        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-base font-semibold text-text-primary">{formatPrice(product.price)}</span>
          {product.compareAtPrice && (
            <span className="text-sm text-text-secondary line-through">{formatPrice(product.compareAtPrice)}</span>
          )}
        </div>

        {/* Add to Cart */}
        <Button
          size="sm"
          className="w-full text-xs"
          onClick={handleAddToCart}
          disabled={loading}
        >
          {added ? (
            <><Check className="h-3.5 w-3.5" /> Added!</>
          ) : loading ? (
            'Adding...'
          ) : (
            <><ShoppingBag className="h-3.5 w-3.5" /> Add to Cart</>
          )}
        </Button>
      </div>
    </div>
  )
}
