'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { addInventoryBatchAction, adjustInventoryAction } from '@/app/actions/admin'

export default function InventoryForms({ products }: { products: Array<{ id: string; name: string }> }) {
  const [msg, setMsg] = useState('')
  const router = useRouter()

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader><CardTitle className="text-base">Add New Batch</CardTitle></CardHeader>
        <CardContent>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const res = await addInventoryBatchAction(new FormData(e.currentTarget))
              setMsg(res.success ? 'Batch added' : res.error || 'Error')
              router.refresh()
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label>Product</Label>
              <select name="productId" required className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Batch Number</Label>
                <Input name="batchNumber" placeholder="B-2026-01" />
              </div>
              <div className="space-y-1">
                <Label>Quantity *</Label>
                <Input name="quantity" type="number" min="1" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Mfg Date</Label>
                <Input name="manufacturingDate" type="date" />
              </div>
              <div className="space-y-1">
                <Label>Expiry Date</Label>
                <Input name="expiryDate" type="date" />
              </div>
            </div>
            <Button type="submit" size="sm">Add Batch</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Manual Stock Adjustment</CardTitle></CardHeader>
        <CardContent>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const res = await adjustInventoryAction(new FormData(e.currentTarget))
              setMsg(res.success ? 'Stock adjusted' : res.error || 'Error')
              router.refresh()
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label>Product</Label>
              <select name="productId" required className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Adjustment Type</Label>
                <select name="type" className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                  <option value="MANUAL_ADJUSTMENT">Manual Adjustment</option>
                  <option value="DAMAGE">Damage</option>
                  <option value="EXPIRED">Expired</option>
                  <option value="RETURN">Return</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Quantity (+/-)</Label>
                <Input name="quantity" type="number" required placeholder="-5 or 10" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Input name="reason" placeholder="Audit / damaged unit" />
            </div>
            <Button type="submit" size="sm" variant="outline">Apply Adjustment</Button>
          </form>
          {msg && <p className="text-xs text-primary mt-2">{msg}</p>}
        </CardContent>
      </Card>
    </div>
  )
}
