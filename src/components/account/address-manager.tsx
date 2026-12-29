'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { INDIAN_STATES } from '@/lib/utils'
import { addAddressAction, deleteAddressAction, setDefaultAddressAction } from '@/app/actions/customer'
import { MapPin, Trash2, Plus } from 'lucide-react'

interface AddressItem {
  id: string
  label: string | null
  fullName: string
  phone: string
  line1: string
  line2: string | null
  city: string
  state: string
  pincode: string
  isDefault: boolean
}

export default function AddressManager({ addresses }: { addresses: AddressItem[] }) {
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await addAddressAction(new FormData(e.currentTarget))
    if (res.success) {
      setShowForm(false)
      router.refresh()
    } else {
      setError(res.error || 'Failed to save address')
    }
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-text-primary">Saved Addresses</h2>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" /> Add Address
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle className="text-base">New Delivery Address</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-4">
              {error && <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg">{error}</div>}
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="label">Label</Label>
                  <Input id="label" name="label" placeholder="Home / Office" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input id="fullName" name="fullName" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Mobile *</Label>
                  <Input id="phone" name="phone" required placeholder="10-digit number" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="line1">House / Building *</Label>
                <Input id="line1" name="line1" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="line2">Street / Locality</Label>
                <Input id="line2" name="line2" />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="city">City *</Label>
                  <Input id="city" name="city" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="state">State *</Label>
                  <select id="state" name="state" required className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
                    <option value="">Select state</option>
                    {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pincode">PIN Code *</Label>
                  <Input id="pincode" name="pincode" required placeholder="6 digits" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isDefault" className="accent-primary" /> Set as default address
              </label>
              <div className="flex gap-2">
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Address'}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {addresses.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MapPin className="h-12 w-12 text-text-secondary/30 mx-auto mb-3" />
            <p className="text-text-secondary">No saved addresses yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {addresses.map(addr => (
            <Card key={addr.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{addr.label || 'Address'}</span>
                    {addr.isDefault && <Badge variant="success" className="text-[10px]">Default</Badge>}
                  </div>
                  <button
                    onClick={async () => { await deleteAddressAction(addr.id); router.refresh() }}
                    className="text-text-secondary hover:text-destructive cursor-pointer"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm font-medium">{addr.fullName}</p>
                <p className="text-xs text-text-secondary">
                  {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
                  {addr.city}, {addr.state} - {addr.pincode}<br />
                  Phone: {addr.phone}
                </p>
                {!addr.isDefault && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => { await setDefaultAddressAction(addr.id); router.refresh() }}
                  >
                    Set Default
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
