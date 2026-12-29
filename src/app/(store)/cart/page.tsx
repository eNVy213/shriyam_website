'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, Tag } from 'lucide-react'
import { getCartAction, updateCartItemAction, removeCartItemAction, applyCouponAction } from '@/app/actions/cart'
import { formatPrice } from '@/lib/utils'

type CartItem = Awaited<ReturnType<typeof getCartAction>>[number]

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [couponCode, setCouponCode] = useState('')
  const [coupon, setCoupon] = useState<{ code: string; discountType: string; discountValue: number; minimumOrder: number | null; maximumDiscount: number | null } | null>(null)
  const [couponError, setCouponError] = useState('')
  const [cartError, setCartError] = useState('')
  const router = useRouter()

  useEffect(() => {
    loadCart()
  }, [])

  async function loadCart() {
    try {
      const data = await getCartAction()
      setItems(data)
    } catch {
      // DB not connected
    } finally {
      setLoading(false)
    }
  }

  async function updateQuantity(itemId: string, quantity: number) {
    setCartError('')
    const res = await updateCartItemAction({ itemId, quantity })
    if (!res.success) {
      setCartError(res.error || 'Could not update quantity')
    }
    await loadCart()
    router.refresh()
  }

  async function removeItem(itemId: string) {
    setCartError('')
    const res = await removeCartItemAction(itemId)
    if (!res.success) {
      setCartError(res.error || 'Could not remove item')
    }
    await loadCart()
    router.refresh()
  }

  async function handleApplyCoupon() {
    setCouponError('')
    const result = await applyCouponAction(couponCode)
    if (result.success && result.coupon) {
      setCoupon(result.coupon)
    } else {
      setCouponError(result.error || 'Invalid coupon')
      setCoupon(null)
    }
  }

  const subtotal = items.reduce((sum, item) => {
    const price = item.variant?.price ?? item.product.price
    return sum + price * item.quantity
  }, 0)

  let discount = 0
  if (coupon) {
    if (coupon.minimumOrder && subtotal < coupon.minimumOrder) {
      discount = 0
    } else if (coupon.discountType === 'PERCENTAGE') {
      discount = (subtotal * coupon.discountValue) / 100
      if (coupon.maximumDiscount) discount = Math.min(discount, coupon.maximumDiscount)
    } else {
      discount = coupon.discountValue
    }
    discount = Math.min(discount, subtotal)
  }

  const shipping = subtotal >= 499 ? 0 : 49
  const total = subtotal - discount + shipping

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-text-secondary">Loading cart...</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-text-primary mb-8">Shopping Cart</h1>
      {cartError && <div className="mb-4 bg-destructive/10 text-destructive text-sm p-3 rounded-lg">{cartError}</div>}

      {items.length === 0 ? (
        <div className="text-center py-16">
          <ShoppingBag className="h-16 w-16 text-text-secondary/20 mx-auto mb-4" />
          <h2 className="text-lg font-medium text-text-primary mb-2">Your cart is empty</h2>
          <p className="text-text-secondary mb-6">Browse our products and add something you love!</p>
          <Button asChild><Link href="/shop">Continue Shopping</Link></Button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map(item => (
              <div key={item.id} className="flex gap-4 p-4 bg-surface border border-border rounded-xl">
                <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-secondary shrink-0">
                  {item.product.image ? (
                    <Image src={item.product.image} alt={item.product.name} fill className="object-cover" sizes="80px" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center"><ShoppingBag className="h-6 w-6 text-text-secondary/30" /></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${item.product.slug}`} className="text-sm font-medium text-text-primary hover:text-primary line-clamp-1">{item.product.name}</Link>
                  {item.variant && <p className="text-xs text-text-secondary">{item.variant.name}</p>}
                  <p className="text-sm font-semibold mt-1">{formatPrice(item.variant?.price ?? item.product.price)}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex items-center border border-border rounded-md">
                      <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="px-2 py-1 hover:bg-secondary cursor-pointer"><Minus className="h-3 w-3" /></button>
                      <span className="px-2 text-sm">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="px-2 py-1 hover:bg-secondary cursor-pointer"><Plus className="h-3 w-3" /></button>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="text-text-secondary hover:text-destructive cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{formatPrice((item.variant?.price ?? item.product.price) * item.quantity)}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="bg-surface border border-border rounded-xl p-6 h-fit sticky top-24">
            <h2 className="font-semibold text-text-primary mb-4">Order Summary</h2>

            {/* Coupon */}
            <div className="flex gap-2 mb-4">
              <Input placeholder="Coupon code" value={couponCode} onChange={e => setCouponCode(e.target.value)} className="text-sm" />
              <Button size="sm" variant="outline" onClick={handleApplyCoupon}><Tag className="h-3.5 w-3.5" /></Button>
            </div>
            {couponError && <p className="text-xs text-destructive mb-2">{couponError}</p>}
            {coupon && <p className="text-xs text-success mb-2">Coupon {coupon.code} applied!</p>}

            <Separator className="my-4" />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-text-secondary">Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              {discount > 0 && <div className="flex justify-between text-success"><span>Discount</span><span>-{formatPrice(discount)}</span></div>}
              <div className="flex justify-between"><span className="text-text-secondary">Shipping</span><span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
              {shipping > 0 && <p className="text-xs text-text-secondary">Free shipping on orders above ₹499</p>}
            </div>

            <Separator className="my-4" />

            <div className="flex justify-between font-semibold text-lg mb-6">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>

            <Button className="w-full" size="lg" asChild>
              <Link href={coupon ? `/checkout?coupon=${encodeURIComponent(coupon.code)}` : '/checkout'}>Proceed to Checkout <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
