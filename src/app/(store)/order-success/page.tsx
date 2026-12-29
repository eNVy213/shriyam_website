import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { CheckCircle, Package, ArrowRight } from 'lucide-react'

interface OrderSuccessPageProps {
  searchParams: Promise<{ order?: string }>
}

export default async function OrderSuccessPage({ searchParams }: OrderSuccessPageProps) {
  const params = await searchParams
  const orderNumber = params.order

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
        <CheckCircle className="h-10 w-10 text-success" />
      </div>
      <h1 className="text-2xl font-bold text-text-primary mb-2">Order Placed Successfully!</h1>
      {orderNumber && (
        <p className="text-text-secondary mb-2">Order Number: <span className="font-mono font-medium text-text-primary">{orderNumber}</span></p>
      )}
      <p className="text-text-secondary mb-8">Thank you for your order. You will receive a confirmation email shortly.</p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button asChild>
          <Link href="/account/orders"><Package className="h-4 w-4" /> View My Orders</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/shop">Continue Shopping <ArrowRight className="h-4 w-4" /></Link>
        </Button>
      </div>
    </div>
  )
}
