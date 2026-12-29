'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { updateSettingsAction } from '@/app/actions/admin'

export default function SettingsForm({ initial }: { initial: Record<string, string> }) {
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Store &amp; GST Settings</h1>
        <p className="text-sm text-text-secondary">Configure COD availability, shipping thresholds, and seller GST invoice details.</p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setLoading(true)
          const res = await updateSettingsAction(new FormData(e.currentTarget))
          setMsg(res.success ? 'Settings saved.' : 'Failed to save settings')
          setLoading(false)
          router.refresh()
        }}
        className="space-y-6"
      >
        {msg && <div className="bg-success/10 text-success text-sm p-3 rounded-lg">{msg}</div>}

        <Card>
          <CardHeader><CardTitle className="text-base">Checkout &amp; Shipping</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Cash on Delivery (COD)</Label>
              <select name="cod_enabled" defaultValue={initial.cod_enabled || 'true'} className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Free Shipping Threshold (₹)</Label>
                <Input name="free_shipping_threshold" type="number" defaultValue={initial.free_shipping_threshold || '499'} />
              </div>
              <div className="space-y-1">
                <Label>Flat Shipping Rate (₹)</Label>
                <Input name="flat_shipping_rate" type="number" defaultValue={initial.flat_shipping_rate || '49'} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Seller &amp; GST Invoice Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Legal Business Name</Label>
              <Input name="seller_name" defaultValue={initial.seller_name || 'Shriyam Ayurvedic'} />
            </div>
            <div className="space-y-1">
              <Label>GSTIN</Label>
              <Input name="seller_gstin" defaultValue={initial.seller_gstin || ''} placeholder="22AAAAA0000A1Z5" />
            </div>
            <div className="space-y-1">
              <Label>Seller Address</Label>
              <Input name="seller_address" defaultValue={initial.seller_address || ''} placeholder="Full registered business address" />
            </div>
            <div className="space-y-1">
              <Label>Seller State</Label>
              <Input name="seller_state" defaultValue={initial.seller_state || ''} placeholder="Maharashtra" />
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Settings'}</Button>
      </form>
    </div>
  )
}
