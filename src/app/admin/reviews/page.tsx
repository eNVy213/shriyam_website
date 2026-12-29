import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import ReviewModerationButtons from '@/components/admin/review-moderation-buttons'

export default async function AdminReviewsPage() {
  await requireAdminPage()
  const reviews = await prisma.review.findMany({
    include: {
      product: { select: { name: true } },
      user: { select: { firstName: true, lastName: true } },
    },
    orderBy: [{ isApproved: 'asc' }, { createdAt: 'desc' }],
    take: 50,
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-text-primary">Review Moderation</h1>
      {reviews.length === 0 ? (
        <p className="text-text-secondary text-sm">No reviews submitted yet.</p>
      ) : (
        <div className="space-y-4">
          {reviews.map(r => (
            <Card key={r.id}>
              <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{r.product.name}</span>
                    <Badge variant={r.isApproved ? 'success' : 'warning'}>{r.isApproved ? 'Approved' : 'Pending'}</Badge>
                    {r.isVerified && <Badge variant="secondary">Verified Purchase</Badge>}
                  </div>
                  <p className="text-sm">Rating: {r.rating}/5 {r.title ? `· ${r.title}` : ''}</p>
                  {r.comment && <p className="text-sm text-text-secondary">{r.comment}</p>}
                  <p className="text-xs text-text-secondary">By {r.user.firstName} {r.user.lastName} on {formatDate(r.createdAt)}</p>
                </div>
                <ReviewModerationButtons reviewId={r.id} isApproved={r.isApproved} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
