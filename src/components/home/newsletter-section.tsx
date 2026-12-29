'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Mail } from 'lucide-react'
import { subscribeNewsletterAction } from '@/app/actions/customer'

export default function NewsletterSection() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    const result = await subscribeNewsletterAction(email)
    if (result.success) {
      setStatus('success')
      setMessage(result.message || 'Subscribed!')
      setEmail('')
    } else {
      setStatus('error')
      setMessage(result.error || 'Something went wrong')
    }
  }

  return (
    <section className="py-16 sm:py-20 bg-primary">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <Mail className="h-10 w-10 text-accent mx-auto mb-4" />
        <h2 className="text-2xl sm:text-3xl font-bold text-[#FFF9EC] mb-3">Stay Connected</h2>
        <p className="text-[#FFF9EC]/80 mb-8">Subscribe for wellness tips, new product launches, and exclusive offers.</p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
          <Input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="flex-1 bg-[#FFF9EC]/10 border-[#FFF9EC]/25 text-[#FFF9EC] placeholder:text-[#FFF9EC]/60 focus:ring-accent/40 focus:border-accent"
          />
          <Button type="submit" variant="accent" disabled={status === 'loading'} className="shrink-0">
            {status === 'loading' ? 'Subscribing...' : 'Subscribe'}
          </Button>
        </form>
        {status !== 'idle' && status !== 'loading' && (
          <p className={`text-sm mt-3 ${status === 'success' ? 'text-[#FFF9EC]/90' : 'text-[#E6C29F]'}`}>{message}</p>
        )}
      </div>
    </section>
  )
}
