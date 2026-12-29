'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Archive } from 'lucide-react'
import { archiveProductAction } from '@/app/actions/admin'

export default function ArchiveProductButton({ productId }: { productId: string }) {
  const router = useRouter()

  return (
    <Button
      variant="ghost"
      size="sm"
      title="Archive product"
      onClick={async () => {
        await archiveProductAction(productId)
        router.refresh()
      }}
    >
      <Archive className="h-3.5 w-3.5 text-destructive" />
    </Button>
  )
}
