'use server'

import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { reviewSchema, addressSchema, newsletterSchema } from '@/lib/validations'
import { revalidatePath } from 'next/cache'

export async function addReviewAction(data: { productId: string; rating: number; title?: string; comment?: string }) {
  const user = await getSession()
  if (!user) {
    return { success: false, error: 'Please log in to submit a review' }
  }

  const validation = reviewSchema.safeParse(data)
  if (!validation.success) {
    return { success: false, error: 'Invalid review data' }
  }

  try {
    const product = await prisma.product.findUnique({
      where: { id: data.productId },
      select: { id: true, slug: true, status: true },
    })
    if (!product || product.status !== 'ACTIVE') {
      return { success: false, error: 'Product not found' }
    }

    // Check if user already reviewed this product
    const existing = await prisma.review.findUnique({
      where: {
        productId_userId: {
          productId: data.productId,
          userId: user.id,
        },
      },
    })

    if (existing) {
      return { success: false, error: 'You have already reviewed this product' }
    }

    // Check if user has purchased this product
    const purchased = await prisma.orderItem.findFirst({
      where: {
        productId: data.productId,
        order: {
          userId: user.id,
          status: 'DELIVERED',
        },
      },
    })

    await prisma.review.create({
      data: {
        productId: data.productId,
        userId: user.id,
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        isVerified: !!purchased,
        isApproved: false, // Requires admin moderation
      },
    })

    revalidatePath(`/products/${product.slug}`)
    return { success: true, message: 'Review submitted and pending moderation' }
  } catch (error) {
    console.error('Review error:', error)
    return { success: false, error: 'Failed to submit review' }
  }
}

export async function toggleWishlistAction(productId: string) {
  const user = await getSession()
  if (!user) {
    return { success: false, error: 'Please log in to add to wishlist' }
  }

  try {
    const existing = await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: {
          userId: user.id,
          productId,
        },
      },
    })

    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } })
      revalidatePath('/')
      return { success: true, added: false }
    } else {
      await prisma.wishlistItem.create({
        data: {
          userId: user.id,
          productId,
        },
      })
      revalidatePath('/')
      return { success: true, added: true }
    }
  } catch (error) {
    console.error('Wishlist error:', error)
    return { success: false, error: 'Failed to update wishlist' }
  }
}

export async function getWishlistAction() {
  const user = await getSession()
  if (!user) return []

  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    include: {
      product: {
        include: {
          images: { where: { isPrimary: true }, take: 1 },
          category: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return items
    .filter(item => item.product.status === 'ACTIVE')
    .map(item => ({
      id: item.id,
      productId: item.productId,
      product: {
        name: item.product.name,
        slug: item.product.slug,
        price: Number(item.product.price),
        compareAtPrice: item.product.compareAtPrice ? Number(item.product.compareAtPrice) : null,
        image: item.product.images[0]?.url || null,
        category: item.product.category?.name || null,
      },
    }))
}

export async function subscribeNewsletterAction(email: string) {
  const parsed = newsletterSchema.safeParse({ email: email?.trim() })
  if (!parsed.success) {
    return { success: false, error: 'Please enter a valid email address' }
  }

  try {
    await prisma.newsletterSubscriber.upsert({
      where: { email: parsed.data.email.toLowerCase().trim() },
      update: { isActive: true },
      create: { email: parsed.data.email.toLowerCase().trim() },
    })

    return { success: true, message: 'Successfully subscribed!' }
  } catch (error) {
    console.error('Newsletter error:', error)
    return { success: false, error: 'Subscription failed' }
  }
}

export async function getUserOrdersAction() {
  const user = await getSession()
  if (!user) return []

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: {
      items: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  return orders.map(order => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    totalAmount: Number(order.totalAmount),
    itemCount: order.items.length,
    createdAt: order.createdAt.toISOString(),
    trackingNumber: order.trackingNumber,
    shippingProvider: order.shippingProvider,
  }))
}

export async function getOrderDetailsAction(orderId: string) {
  const user = await getSession()
  if (!user) return null

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      statusHistory: {
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!order || order.userId !== user.id) return null

  return {
    ...order,
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    shippingCharge: Number(order.shippingCharge),
    taxAmount: Number(order.taxAmount),
    totalAmount: Number(order.totalAmount),
    items: order.items.map(item => ({
      ...item,
      price: Number(item.price),
      compareAtPrice: item.compareAtPrice ? Number(item.compareAtPrice) : null,
      taxRate: item.taxRate ? Number(item.taxRate) : null,
      taxAmount: Number(item.taxAmount),
      total: Number(item.total),
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  }
}

export async function requestCancellationAction(orderId: string, reason: string) {
  const user = await getSession()
  if (!user) return { success: false, error: 'Not authenticated' }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    })

    if (!order || order.userId !== user.id) {
      return { success: false, error: 'Order not found' }
    }

    // Only allow cancellation for certain statuses
    const cancellableStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING']
    if (!cancellableStatuses.includes(order.status)) {
      return { success: false, error: 'This order cannot be cancelled at this stage' }
    }

    const trimmedReason = reason.trim()
    if (!trimmedReason) {
      return { success: false, error: 'Please provide a reason for cancellation' }
    }

    await prisma.order.update({
      where: { id: orderId },
      data: {
        cancelReason: trimmedReason,
        notes: order.notes
          ? `${order.notes}\nCancellation requested by customer: ${trimmedReason}`
          : `Cancellation requested by customer: ${trimmedReason}`,
      },
    })

    revalidatePath(`/account/orders/${orderId}`)

    return { success: true, message: 'Cancellation request submitted. Our team will process it shortly.' }
  } catch (error) {
    console.error('Cancellation error:', error)
    return { success: false, error: 'Failed to submit cancellation request' }
  }
}


export async function getAddressesAction() {
  const user = await getSession()
  if (!user) return []

  return prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  })
}

export async function addAddressAction(formData: FormData) {
  const user = await getSession()
  if (!user) return { success: false, error: 'Not authenticated' }

  const raw = {
    label: (formData.get('label') as string) || undefined,
    fullName: formData.get('fullName') as string,
    phone: formData.get('phone') as string,
    line1: formData.get('line1') as string,
    line2: (formData.get('line2') as string) || undefined,
    city: formData.get('city') as string,
    state: formData.get('state') as string,
    pincode: formData.get('pincode') as string,
    isDefault: formData.get('isDefault') === 'on',
  }

  const parsed = addressSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Invalid address' }
  }

  try {
    if (parsed.data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      })
    }

    await prisma.address.create({
      data: {
        ...parsed.data,
        userId: user.id,
      },
    })

    revalidatePath('/account/addresses')
    return { success: true }
  } catch (error) {
    console.error('Add address error:', error)
    return { success: false, error: 'Failed to save address' }
  }
}

export async function deleteAddressAction(addressId: string) {
  const user = await getSession()
  if (!user) return { success: false, error: 'Not authenticated' }

  const addr = await prisma.address.findUnique({ where: { id: addressId } })
  if (!addr || addr.userId !== user.id) {
    return { success: false, error: 'Address not found' }
  }

  await prisma.address.delete({ where: { id: addressId } })
  revalidatePath('/account/addresses')
  return { success: true }
}

export async function setDefaultAddressAction(addressId: string) {
  const user = await getSession()
  if (!user) return { success: false, error: 'Not authenticated' }

  const addr = await prisma.address.findUnique({ where: { id: addressId } })
  if (!addr || addr.userId !== user.id) {
    return { success: false, error: 'Address not found' }
  }

  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: addressId }, data: { isDefault: true } }),
  ])

  revalidatePath('/account/addresses')
  return { success: true }
}
