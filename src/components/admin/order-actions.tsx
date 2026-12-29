'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { updateOrderStatusAction, createShipmentAction, processRefundAction } from '@/app/actions/admin'

export default function AdminOrderActions({
  orderId,
  currentStatus,
  trackingNumber,
  shippingProvider,
  canRefund,
}: {
  orderId: string
  currentStatus: string
  trackingNumber: string
  shippingProvider: string
  canRefund: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const router = useRouter()

  const handleStatusUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setMsg('')
    const fd = new FormData(e.currentTarget)
    fd.set('orderId', orderId)
    const res = await updateOrderStatusAction(fd)
    setMsg(res.success ? 'Order updated' : res.error || 'Failed')
    setLoading(false)
    router.refresh()
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Manage Order</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {msg && <p className="text-xs bg-secondary p-2 rounded">{msg}</p>}
        <form onSubmit={handleStatusUpdate} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="status">Order Status</Label>
            <select id="status" name="status" defaultValue={currentStatus} className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
              {['PENDING', 'PAYMENT_FAILED', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REFUNDED'].map(s => (
                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="shippingProvider">Courier / Provider</Label>
            <Input id="shippingProvider" name="shippingProvider" defaultValue={shippingProvider} placeholder="Delhivery / Shiprocket / BlueDart" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="trackingNumber">Tracking / AWB Number</Label>
            <Input id="trackingNumber" name="trackingNumber" defaultValue={trackingNumber} placeholder="AWB123456789" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="note">Note</Label>
            <Input id="note" name="note" placeholder="Optional status note" />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>Update Order</Button>
        </form>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={loading}
          onClick={async () => {
            setLoading(true)
            const res = await createShipmentAction(orderId)
            setMsg(res.success ? `Shipment created (${res.provider})` : res.error || 'Failed')
            setLoading(false)
            router.refresh()
          }}
        >
          Create Shipment (Shiprocket / Manual)
        </Button>

        {canRefund && (
          <Button
            type="button"
            variant="destructive"
            className="w-full"
            disabled={loading}
            onClick={async () => {
              const reason = prompt('Enter refund reason:')
              if (!reason) return
              setLoading(true)
              const res = await processRefundAction(orderId, reason)
              setMsg(res.success ? 'Refund processed' : res.error || 'Failed')
              setLoading(false)
              router.refresh()
            }}
          >
            Process Refund
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
