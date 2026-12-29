'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { moderateReviewAction } from '@/app/actions/admin'

export default function ReviewModerationButtons({ reviewId, isApproved }: { reviewId: string; isApproved: boolean }) {
  const router = useRouter()

  return (
    <div className="flex gap-2 shrink-0">
      {!isApproved && (
        <Button size="sm" onClick={async () => { await moderateReviewAction(reviewId, true); router.refresh() }}>
          Approve
        </Button>
      )}
      <Button size="sm" variant="destructive" onClick={async () => { await moderateReviewAction(reviewId, false); router.refresh() }}>
        Delete
      </Button>
    </div>
  )
}
