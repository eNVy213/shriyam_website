'use server'

import { prisma } from '@/lib/db'
import { getSession, getGuestSessionId, getExistingGuestSessionId } from '@/lib/auth'
import { addToCartSchema, updateCartSchema } from '@/lib/validations'
import { getProductStock } from '@/lib/services'
import { revalidatePath } from 'next/cache'

export async function getCartAction() {
  const user = await getSession()
  const sessionId = user ? null : await getExistingGuestSessionId()

  if (!user && !sessionId) {
    return []
  }

  const where = user
    ? { userId: user.id }
    : { sessionId }

  const items = await prisma.cartItem.findMany({
    where,
    include: {
      product: {
        include: {
          images: { where: { isPrimary: true }, take: 1 },
        },
      },
      variant: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  // Filter out archived/inactive products
  const validItems = items.filter(
    item => item.product.status === 'ACTIVE'
  )

  return validItems.map(item => ({
    id: item.id,
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    product: {
      name: item.product.name,
      slug: item.product.slug,
      price: Number(item.product.price),
      compareAtPrice: item.product.compareAtPrice ? Number(item.product.compareAtPrice) : null,
      image: item.product.images[0]?.url || null,
      status: item.product.status,
    },
    variant: item.variant ? {
      name: item.variant.name,
      price: Number(item.variant.price),
      compareAtPrice: item.variant.compareAtPrice ? Number(item.variant.compareAtPrice) : null,
    } : null,
  }))
}

export async function addToCartAction(data: { productId: string; variantId?: string | null; quantity: number }) {
  const result = addToCartSchema.safeParse(data)
  if (!result.success) {
    return { success: false, error: 'Invalid request' }
  }

  const user = await getSession()
  const sessionId = user ? null : await getGuestSessionId()
  const normalizedVariantId = result.data.variantId || null

  try {
    // Check product exists and is active
    const product = await prisma.product.findUnique({
      where: { id: result.data.productId },
    })

    if (!product || product.status !== 'ACTIVE') {
      return { success: false, error: 'Product not available' }
    }

    // Check stock
    const stock = await getProductStock(result.data.productId, normalizedVariantId)
    if (stock < result.data.quantity) {
      return { success: false, error: stock === 0 ? 'Product is out of stock' : `Only ${stock} items available` }
    }

    // Check variant if specified
    if (normalizedVariantId) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: normalizedVariantId },
      })
      if (!variant || !variant.isActive) {
        return { success: false, error: 'Variant not available' }
      }
    }

    // Use findFirst because nullable variantId in PostgreSQL composite unique keys
    // cannot be matched reliably with Prisma's findUnique.
    const existing = await prisma.cartItem.findFirst({
      where: user
        ? { userId: user.id, productId: result.data.productId, variantId: normalizedVariantId }
        : { sessionId: sessionId!, productId: result.data.productId, variantId: normalizedVariantId },
    })

    if (existing) {
      const newQty = existing.quantity + result.data.quantity
      if (newQty > 10) {
        return { success: false, error: 'Maximum 10 items per product' }
      }
      if (newQty > stock) {
        return { success: false, error: `Only ${stock} items available` }
      }

      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQty },
      })
    } else {
      await prisma.cartItem.create({
        data: {
          userId: user?.id ?? null,
          sessionId: user ? null : sessionId,
          productId: result.data.productId,
          variantId: normalizedVariantId,
          quantity: result.data.quantity,
        },
      })
    }

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (error) {
    console.error('Add to cart error:', error)
    return { success: false, error: 'Failed to add to cart' }
  }
}

export async function updateCartItemAction(data: { itemId: string; quantity: number }) {
  const result = updateCartSchema.safeParse(data)
  if (!result.success) {
    return { success: false, error: 'Invalid request' }
  }

  const user = await getSession()
  const sessionId = user ? null : await getExistingGuestSessionId()

  if (!user && !sessionId) {
    return { success: false, error: 'Cart session not found' }
  }

  try {
    const item = await prisma.cartItem.findUnique({
      where: { id: result.data.itemId },
    })

    if (!item) {
      return { success: false, error: 'Cart item not found' }
    }

    // Verify ownership
    if (user && item.userId !== user.id) {
      return { success: false, error: 'Unauthorized' }
    }
    if (!user && item.sessionId !== sessionId) {
      return { success: false, error: 'Unauthorized' }
    }

    if (result.data.quantity === 0) {
      await prisma.cartItem.delete({ where: { id: item.id } })
    } else {
      // Check stock
      const stock = await getProductStock(item.productId, item.variantId)
      if (result.data.quantity > stock) {
        return { success: false, error: `Only ${stock} items available` }
      }

      await prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity: result.data.quantity },
      })
    }

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (error) {
    console.error('Update cart error:', error)
    return { success: false, error: 'Failed to update cart' }
  }
}

export async function removeCartItemAction(itemId: string) {
  return updateCartItemAction({ itemId, quantity: 0 })
}

export async function clearCartAction() {
  const user = await getSession()
  const sessionId = user ? null : await getExistingGuestSessionId()

  if (!user && !sessionId) {
    return { success: true }
  }

  try {
    await prisma.cartItem.deleteMany({
      where: user ? { userId: user.id } : { sessionId },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (error) {
    console.error('Clear cart error:', error)
    return { success: false, error: 'Failed to clear cart' }
  }
}

export async function getCartCountAction(): Promise<number> {
  const user = await getSession()
  const sessionId = user ? null : await getExistingGuestSessionId()

  if (!user && !sessionId) {
    return 0
  }

  const count = await prisma.cartItem.aggregate({
    where: user ? { userId: user.id } : { sessionId },
    _sum: { quantity: true },
  })

  return count._sum.quantity || 0
}

export async function applyCouponAction(code: string) {
  if (!code || code.trim().length === 0) {
    return { success: false, error: 'Please enter a coupon code' }
  }

  const coupon = await prisma.coupon.findUnique({
    where: { code: code.toUpperCase().trim() },
  })

  if (!coupon) {
    return { success: false, error: 'Invalid coupon code' }
  }

  if (!coupon.isActive) {
    return { success: false, error: 'This coupon is no longer active' }
  }

  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    return { success: false, error: 'This coupon has expired' }
  }

  if (coupon.startsAt > new Date()) {
    return { success: false, error: 'This coupon is not yet active' }
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { success: false, error: 'This coupon has reached its usage limit' }
  }

  return {
    success: true,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      minimumOrder: coupon.minimumOrder ? Number(coupon.minimumOrder) : null,
      maximumDiscount: coupon.maximumDiscount ? Number(coupon.maximumDiscount) : null,
    },
  }
}
