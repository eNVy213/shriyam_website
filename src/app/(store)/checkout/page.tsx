'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { initiateCheckoutAction, verifyPaymentAction, handlePaymentFailureAction } from '@/app/actions/checkout'
import { getCartAction, applyCouponAction } from '@/app/actions/cart'
import { formatPrice, INDIAN_STATES } from '@/lib/utils'
import { ShieldCheck, Truck } from 'lucide-react'

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, cb: () => void) => void }
  }
}

function CheckoutContent() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY')
  const [cartItems, setCartItems] = useState<Awaited<ReturnType<typeof getCartAction>>>([])
  const [coupon, setCoupon] = useState<{ code: string; discountType: string; discountValue: number; minimumOrder: number | null; maximumDiscount: number | null } | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const couponParam = searchParams.get('coupon')

  useEffect(() => {
    getCartAction().then(setCartItems).catch(() => {})
    if (couponParam) {
      applyCouponAction(couponParam).then(res => {
        if (res.success && res.coupon) setCoupon(res.coupon)
        else setError(res.error || 'Coupon could not be applied')
      }).catch(() => {})
    }
    // Load Razorpay script
    if (!document.getElementById('razorpay-script')) {
      const script = document.createElement('script')
      script.id = 'razorpay-script'
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      document.head.appendChild(script)
    }
  }, [couponParam])

  const subtotal = cartItems.reduce((sum, item) => sum + (item.variant?.price ?? item.product.price) * item.quantity, 0)
  let discount = 0
  if (coupon && (!coupon.minimumOrder || subtotal >= coupon.minimumOrder)) {
    discount = coupon.discountType === 'PERCENTAGE'
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue
    if (coupon.maximumDiscount && coupon.discountType === 'PERCENTAGE') {
      discount = Math.min(discount, coupon.maximumDiscount)
    }
    discount = Math.min(discount, subtotal)
  }
  const shipping = subtotal >= 499 ? 0 : 49

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (paymentMethod === 'RAZORPAY' && typeof window !== 'undefined' && !window.Razorpay) {
      setError('Payment gateway is still loading. Please try again in a moment or select Cash on Delivery.')
      return
    }

    setLoading(true)

    const formData = new FormData(e.currentTarget)
    formData.set('paymentMethod', paymentMethod)
    if (coupon) formData.set('couponCode', coupon.code)
    const result = await initiateCheckoutAction(formData)

    if (!result.success) {
      setError(result.error || 'Checkout failed')
      setLoading(false)
      return
    }

    if (paymentMethod === 'COD') {
      router.push(`/order-success?order=${result.orderNumber}`)
      return
    }

    // Razorpay checkout
    if (result.razorpay && window.Razorpay) {
      const options = {
        key: result.razorpay.key,
        amount: result.razorpay.amount,
        currency: result.razorpay.currency,
        name: result.razorpay.name,
        description: result.razorpay.description,
        order_id: result.razorpay.orderId,
        prefill: result.razorpay.prefill,
        theme: { color: '#4A3F2B' },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const verifyResult = await verifyPaymentAction({
            orderId: result.orderId!,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          })
          if (verifyResult.success) {
            router.push(`/order-success?order=${result.orderNumber}`)
          } else {
            setError('Payment verification failed. Please contact support.')
            setLoading(false)
          }
        },
        modal: {
          ondismiss: async () => {
            await handlePaymentFailureAction({
              orderId: result.orderId!,
              razorpayOrderId: result.razorpay!.orderId,
              errorDescription: 'Payment cancelled by user',
            })
            setError('Payment was cancelled.')
            setLoading(false)
          },
        },
      }
      const rzp = new window.Razorpay(options)
      rzp.open()
    } else {
      setError('Payment gateway not available. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-text-primary mb-8">Checkout</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-5 gap-8">
          {/* Shipping Form */}
          <div className="lg:col-span-3 space-y-6">
            {error && <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg">{error}</div>}

            <Card>
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Truck className="h-5 w-5" /> Shipping Details</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 sm:col-span-1 space-y-2">
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input id="fullName" name="fullName" required placeholder="Full name" />
                  </div>
                  <div className="col-span-2 sm:col-span-1 space-y-2">
                    <Label htmlFor="phone">Mobile Number *</Label>
                    <Input id="phone" name="phone" required placeholder="10-digit mobile number" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" name="email" type="email" required placeholder="you@example.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="line1">House / Building *</Label>
                  <Input id="line1" name="line1" required placeholder="House number, building name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="line2">Street / Locality</Label>
                  <Input id="line2" name="line2" placeholder="Street, locality, landmark" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="city">City *</Label>
                    <Input id="city" name="city" required placeholder="City" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pincode">PIN Code *</Label>
                    <Input id="pincode" name="pincode" required placeholder="6-digit PIN" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State *</Label>
                  <select id="state" name="state" required className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                    <option value="">Select state</option>
                    {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </CardContent>
            </Card>

            {/* Payment Method */}
            <Card>
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><ShieldCheck className="h-5 w-5" /> Payment Method</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${paymentMethod === 'RAZORPAY' ? 'border-primary bg-primary/5' : 'border-border'}`}>
                  <input type="radio" name="pm" value="RAZORPAY" checked={paymentMethod === 'RAZORPAY'} onChange={() => setPaymentMethod('RAZORPAY')} className="accent-primary" />
                  <div>
                    <p className="text-sm font-medium">Pay Online</p>
                    <p className="text-xs text-text-secondary">UPI, Debit/Credit Card, Net Banking</p>
                  </div>
                </label>
                <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${paymentMethod === 'COD' ? 'border-primary bg-primary/5' : 'border-border'}`}>
                  <input type="radio" name="pm" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="accent-primary" />
                  <div>
                    <p className="text-sm font-medium">Cash on Delivery</p>
                    <p className="text-xs text-text-secondary">Pay when your order arrives</p>
                  </div>
                </label>
              </CardContent>
            </Card>
          </div>

          {/* Summary */}
          <div className="lg:col-span-2">
            <Card className="sticky top-24">
              <CardHeader><CardTitle className="text-lg">Order Summary</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3 mb-4">
                  {cartItems.map(item => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-text-secondary line-clamp-1 flex-1">{item.product.name} × {item.quantity}</span>
                      <span className="font-medium ml-2">{formatPrice((item.variant?.price ?? item.product.price) * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <Separator className="my-3" />
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-text-secondary">Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                  {discount > 0 && <div className="flex justify-between text-success"><span>Discount ({coupon?.code})</span><span>-{formatPrice(discount)}</span></div>}
                  <div className="flex justify-between"><span className="text-text-secondary">Shipping</span><span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
                </div>
                <Separator className="my-3" />
                <div className="flex justify-between font-semibold text-lg mb-6">
                  <span>Total</span><span>{formatPrice(subtotal - discount + shipping)}</span>
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={loading || cartItems.length === 0}>
                  {loading ? 'Processing...' : paymentMethod === 'COD' ? 'Place Order' : 'Pay Now'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-16 text-center text-text-secondary">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  )
}
