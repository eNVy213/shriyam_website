'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { upsertSiteContentAction } from '@/app/actions/admin'

interface ContentItem {
  id: string
  type: string
  key: string
  title: string
  content: string
}

export default function ContentManager({ contents }: { contents: ContentItem[] }) {
  const [msg, setMsg] = useState('')
  const router = useRouter()

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Website Content &amp; Policies</h1>
        <p className="text-sm text-text-secondary">Manage banners, About Us, and editable legal pages (keys: policy_shipping, policy_returns, policy_privacy, policy_terms).</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Update / Create Content Block</CardTitle></CardHeader>
        <CardContent>
          {msg && <p className="text-xs text-primary mb-3">{msg}</p>}
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const res = await upsertSiteContentAction(new FormData(e.currentTarget))
              setMsg(res.success ? 'Saved!' : res.error || 'Failed')
              router.refresh()
            }}
            className="space-y-4"
          >
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Content Type</Label>
                <select name="type" className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                  <option value="LEGAL_PAGE">Legal / Policy Page</option>
                  <option value="HERO_BANNER">Hero Banner</option>
                  <option value="ANNOUNCEMENT">Announcement Bar</option>
                  <option value="BRAND_STORY">Brand Story</option>
                  <option value="ABOUT_US">About Us</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Key *</Label>
                <Input name="key" required placeholder="e.g. policy_shipping" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Title</Label>
              <Input name="title" placeholder="Page or banner title" />
            </div>
            <div className="space-y-1">
              <Label>Content</Label>
              <Textarea name="content" rows={5} placeholder="Enter content..." />
            </div>
            <Button type="submit">Save Content</Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {contents.map(c => (
          <Card key={c.id}>
            <CardContent className="p-4">
              <p className="font-mono text-xs text-primary">{c.key} ({c.type})</p>
              <p className="font-medium text-sm mt-1">{c.title}</p>
              <p className="text-xs text-text-secondary line-clamp-2 mt-1">{c.content}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
