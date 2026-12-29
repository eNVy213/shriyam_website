'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { createProductAction, updateProductAction } from '@/app/actions/admin'

interface ProductFormProps {
  categories: Array<{ id: string; name: string }>
  product?: {
    id: string
    name: string
    slug: string
    sku: string
    shortDescription: string | null
    description: string | null
    categoryId: string | null
    price: number
    compareAtPrice: number | null
    costPrice: number | null
    status: string
    isFeatured: boolean
    isBestseller: boolean
    classification: string
    ingredients: string | null
    botanicalNames: string | null
    servingSize: string | null
    usageInstructions: string | null
    warnings: string | null
    contraindications: string | null
    storageInstructions: string | null
    fssaiLicense: string | null
    ayushLicense: string | null
    manufacturerName: string | null
    manufacturerAddress: string | null
    netQuantity: string | null
    hsnCode: string | null
    taxRate: number | null
    seoTitle: string | null
    seoDescription: string | null
  }
}

export default function ProductForm({ categories, product }: ProductFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const formData = new FormData(e.currentTarget)
    const res = product
      ? await updateProductAction(product.id, formData)
      : await createProductAction(formData)

    if (res.success) {
      router.push('/admin/products')
      router.refresh()
    } else {
      setError(res.error || 'Failed to save product')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg">{error}</div>}

      <Card>
        <CardHeader><CardTitle className="text-base">Basic Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Product Name *</Label>
              <Input id="name" name="name" defaultValue={product?.name} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sku">SKU *</Label>
              <Input id="sku" name="sku" defaultValue={product?.sku} required />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="price">Selling Price (₹) *</Label>
              <Input id="price" name="price" type="number" step="0.01" defaultValue={product?.price} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="compareAtPrice">MRP / Compare At (₹)</Label>
              <Input id="compareAtPrice" name="compareAtPrice" type="number" step="0.01" defaultValue={product?.compareAtPrice ?? ''} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="categoryId">Category</Label>
              <select id="categoryId" name="categoryId" defaultValue={product?.categoryId ?? ''} className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
                <option value="">Uncategorized</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shortDescription">Short Description</Label>
            <Input id="shortDescription" name="shortDescription" defaultValue={product?.shortDescription ?? ''} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Full Description</Label>
            <Textarea id="description" name="description" rows={4} defaultValue={product?.description ?? ''} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="imageUrl">{product ? 'Add Image URL (Cloudinary)' : 'Primary Image URL (Cloudinary)'}</Label>
            <Input id="imageUrl" name="imageUrl" placeholder="https://res.cloudinary.com/..." />
          </div>
          {!product && (
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="initialStock">Initial Stock</Label>
                <Input id="initialStock" name="initialStock" type="number" defaultValue="0" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batchNumber">Batch Number</Label>
                <Input id="batchNumber" name="batchNumber" placeholder="BATCH-001" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="expiryDate">Expiry Date</Label>
                <Input id="expiryDate" name="expiryDate" type="date" />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Ayurvedic &amp; Regulatory Labelling</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="classification">Classification</Label>
              <select id="classification" name="classification" defaultValue={product?.classification || 'HEALTH_SUPPLEMENT'} className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
                <option value="HEALTH_SUPPLEMENT">Health Supplement</option>
                <option value="AYURVEDA_AAHARA">Ayurveda Aahara</option>
                <option value="AYURVEDIC_MEDICINE">Ayurvedic Medicine</option>
                <option value="FOOD_PRODUCT">Food Product</option>
                <option value="COSMETIC">Cosmetic</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fssaiLicense">FSSAI License</Label>
              <Input id="fssaiLicense" name="fssaiLicense" defaultValue={product?.fssaiLicense ?? ''} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ayushLicense">AYUSH License</Label>
              <Input id="ayushLicense" name="ayushLicense" defaultValue={product?.ayushLicense ?? ''} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="manufacturerName">Manufacturer Name</Label>
              <Input id="manufacturerName" name="manufacturerName" defaultValue={product?.manufacturerName ?? ''} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="netQuantity">Net Quantity &amp; Packaging</Label>
              <Input id="netQuantity" name="netQuantity" defaultValue={product?.netQuantity ?? ''} placeholder="60 Capsules" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ingredients">Ingredients</Label>
            <Textarea id="ingredients" name="ingredients" rows={2} defaultValue={product?.ingredients ?? ''} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="botanicalNames">Botanical Names</Label>
              <Input id="botanicalNames" name="botanicalNames" defaultValue={product?.botanicalNames ?? ''} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="servingSize">Serving Size</Label>
              <Input id="servingSize" name="servingSize" defaultValue={product?.servingSize ?? ''} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="usageInstructions">Usage Instructions</Label>
            <Textarea id="usageInstructions" name="usageInstructions" rows={2} defaultValue={product?.usageInstructions ?? ''} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="warnings">Warnings &amp; Precautions</Label>
            <Textarea id="warnings" name="warnings" rows={2} defaultValue={product?.warnings ?? ''} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="hsnCode">HSN Code</Label>
              <Input id="hsnCode" name="hsnCode" defaultValue={product?.hsnCode ?? ''} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="taxRate">GST Rate (%)</Label>
              <Input id="taxRate" name="taxRate" type="number" step="0.01" defaultValue={product?.taxRate ?? ''} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Publishing &amp; SEO</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4 items-center">
            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <select id="status" name="status" defaultValue={product?.status || 'DRAFT'} className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active (Published)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm pt-5">
              <input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured} className="accent-primary" /> Featured Product
            </label>
            <label className="flex items-center gap-2 text-sm pt-5">
              <input type="checkbox" name="isBestseller" defaultChecked={product?.isBestseller} className="accent-primary" /> Bestseller
            </label>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="seoTitle">SEO Title</Label>
              <Input id="seoTitle" name="seoTitle" defaultValue={product?.seoTitle ?? ''} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="seoDescription">SEO Description</Label>
              <Input id="seoDescription" name="seoDescription" defaultValue={product?.seoDescription ?? ''} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Button type="submit" size="lg" disabled={loading}>
        {loading ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
      </Button>
    </form>
  )
}
