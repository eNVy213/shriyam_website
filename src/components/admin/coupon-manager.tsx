'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { createCouponAction, toggleCouponAction } from '@/app/actions/admin'
import { formatDate, formatPrice } from '@/lib/utils'

interface CouponItem {
  id: string
  code: string
  discountType: string
  discountValue: number
  minimumOrder: number | null
  usedCount: number
  usageLimit: number | null
  isActive: boolean
  expiresAt: string | null
}

export default function CouponManager({ coupons }: { coupons: CouponItem[] }) {
  const [error, setError] = useState('')
  const router = useRouter()

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-text-primary">Coupons</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">Create Coupon</CardTitle></CardHeader>
        <CardContent>
          {error && <p className="text-xs text-destructive mb-2">{error}</p>}
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const form = e.currentTarget
              setError('')
              const res = await createCouponAction(new FormData(form))
              if (!res.success) setError(res.error || 'Failed')
              else {
                form.reset()
                router.refresh()
              }
            }}
            className="grid sm:grid-cols-3 gap-4"
          >
            <div className="space-y-1">
              <Label>Code *</Label>
              <Input name="code" required placeholder="WELCOME10" />
            </div>
            <div className="space-y-1">
              <Label>Type</Label>
              <select name="discountType" className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed (₹)</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Value *</Label>
              <Input name="discountValue" type="number" step="0.01" required />
            </div>
            <div className="space-y-1">
              <Label>Minimum Order (₹)</Label>
              <Input name="minimumOrder" type="number" step="0.01" />
            </div>
            <div className="space-y-1">
              <Label>Usage Limit</Label>
              <Input name="usageLimit" type="number" />
            </div>
            <div className="space-y-1">
              <Label>Expiry Date</Label>
              <Input name="expiresAt" type="date" />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit">Create Coupon</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Min Order</TableHead>
                <TableHead>Usage</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono font-semibold">{c.code}</TableCell>
                  <TableCell>{c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : formatPrice(c.discountValue)}</TableCell>
                  <TableCell>{c.minimumOrder ? formatPrice(c.minimumOrder) : '—'}</TableCell>
                  <TableCell>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</TableCell>
                  <TableCell className="text-xs">{c.expiresAt ? formatDate(c.expiresAt) : 'Never'}</TableCell>
                  <TableCell><Badge variant={c.isActive ? 'success' : 'secondary'}>{c.isActive ? 'Active' : 'Disabled'}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => { await toggleCouponAction(c.id, !c.isActive); router.refresh() }}
                    >
                      {c.isActive ? 'Disable' : 'Enable'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
