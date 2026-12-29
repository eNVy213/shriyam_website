'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { requestCancellationAction } from '@/app/actions/customer'

export default function CancelOrderButton({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) return
    setLoading(true)
    const res = await requestCancellationAction(orderId, reason)
    if (res.success) {
      setOpen(false)
      router.refresh()
    } else {
      setError(res.error || 'Failed to request cancellation')
    }
    setLoading(false)
  }

  if (!open) {
    return (
      <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
        Request Order Cancellation
      </Button>
    )
  }

  return (
    <form onSubmit={handleCancel} className="border border-destructive/30 rounded-xl p-4 space-y-3 bg-destructive/5">
      <p className="text-sm font-medium text-destructive">Reason for cancellation</p>
      <Input value={reason} onChange={e => setReason(e.target.value)} placeholder="Please tell us why you want to cancel" required />
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" size="sm" disabled={loading}>
          {loading ? 'Submitting...' : 'Confirm Cancellation Request'}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Back</Button>
      </div>
    </form>
  )
}
