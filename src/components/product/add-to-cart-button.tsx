'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { ShoppingBag, Minus, Plus, Check } from 'lucide-react'
import { addToCartAction } from '@/app/actions/cart'

interface AddToCartButtonProps {
  productId: string
  productName: string
  variantId?: string
}

export default function AddToCartButton({ productId, productName, variantId }: AddToCartButtonProps) {
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)
  const [buying, setBuying] = useState(false)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const { toast } = useToast()

  const handleAddToCart = async (redirectToCheckout = false) => {
    if (redirectToCheckout) {
      setBuying(true)
    } else {
      setLoading(true)
    }
    setError('')
    try {
      const result = await addToCartAction({ productId, variantId, quantity })
      if (result.success) {
        router.refresh()
        if (redirectToCheckout) {
          router.push('/checkout')
          return
        }
        setAdded(true)
        toast({
          title: 'Added to cart',
          description: `${quantity} × ${productName} added to your cart.`,
          variant: 'success',
        })
        setTimeout(() => setAdded(false), 2000)
      } else {
        setError(result.error || 'Failed to add to cart')
        toast({
          title: 'Could not add to cart',
          description: result.error || 'Failed to add to cart',
          variant: 'destructive',
        })
      }
    } catch {
      setError('Something went wrong')
    } finally {
      setLoading(false)
      setBuying(false)
    }
  }

  return (
    <div>
      {/* Quantity Selector */}
      <div className="flex items-center gap-4 mb-4">
        <span className="text-sm font-medium text-text-primary">Quantity</span>
        <div className="flex items-center border border-border rounded-lg">
          <button
            type="button"
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            className="px-3 py-2 hover:bg-secondary transition-colors cursor-pointer"
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="px-4 py-2 text-sm font-medium min-w-[3rem] text-center">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity(Math.min(10, quantity + 1))}
            className="px-3 py-2 hover:bg-secondary transition-colors cursor-pointer"
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex gap-3">
        <Button size="lg" className="flex-1" onClick={() => handleAddToCart(false)} disabled={loading || buying || added}>
          {added ? (
            <><Check className="h-4 w-4" /> Added!</>
          ) : loading ? (
            'Adding...'
          ) : (
            <><ShoppingBag className="h-4 w-4" /> Add to Cart</>
          )}
        </Button>
        <Button size="lg" variant="accent" className="flex-1" onClick={() => handleAddToCart(true)} disabled={loading || buying}>
          {buying ? 'Redirecting...' : 'Buy Now'}
        </Button>
      </div>

      {error && <p className="text-sm text-destructive mt-2">{error}</p>}
    </div>
  )
}
