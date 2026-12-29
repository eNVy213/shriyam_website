import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import CouponManager from '@/components/admin/coupon-manager'

export default async function AdminCouponsPage() {
  await requireAdminPage()
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } })

  return (
    <CouponManager
      coupons={coupons.map(c => ({
        id: c.id,
        code: c.code,
        discountType: c.discountType,
        discountValue: Number(c.discountValue),
        minimumOrder: c.minimumOrder ? Number(c.minimumOrder) : null,
        usedCount: c.usedCount,
        usageLimit: c.usageLimit,
        isActive: c.isActive,
        expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
      }))}
    />
  )
}
