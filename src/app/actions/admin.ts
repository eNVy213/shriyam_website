'use server'

import { prisma } from '@/lib/db'
import { requireAdmin, requireSuperAdmin } from '@/lib/auth'
import {
  productSchema,
  categorySchema,
  couponSchema,
  inventoryBatchSchema,
  inventoryAdjustmentSchema,
  siteContentSchema,
} from '@/lib/validations'
import { createAuditLog, getProductStock, setSetting } from '@/lib/services'
import { createRazorpayRefund } from '@/lib/razorpay'
import { getShippingProvider } from '@/lib/shipping'
import { slugify } from '@/lib/utils'
import { revalidatePath } from 'next/cache'
import type { OrderStatus } from '@prisma/client'

const VALID_ORDER_STATUSES = new Set<string>([
  'PENDING',
  'PAYMENT_FAILED',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
])

const ALLOWED_SETTING_KEYS = new Set([
  'cod_enabled',
  'free_shipping_threshold',
  'flat_shipping_rate',
  'seller_name',
  'seller_gstin',
  'seller_address',
  'seller_state',
])

function isValidImageUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/')
}

function parseOptionalIsoDate(raw: FormDataEntryValue | null): string | null | 'INVALID' {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return null
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return 'INVALID'
  return d.toISOString()
}

// ============================================
// PRODUCT MANAGEMENT
// ============================================

export async function createProductAction(formData: FormData) {
  const admin = await requireAdmin()

  const raw = {
    name: formData.get('name') as string,
    slug: (formData.get('slug') as string) || slugify((formData.get('name') as string) || ''),
    sku: formData.get('sku') as string,
    shortDescription: (formData.get('shortDescription') as string) || undefined,
    description: (formData.get('description') as string) || undefined,
    categoryId: (formData.get('categoryId') as string) || null,
    price: parseFloat(formData.get('price') as string),
    compareAtPrice: formData.get('compareAtPrice') ? parseFloat(formData.get('compareAtPrice') as string) : null,
    costPrice: formData.get('costPrice') ? parseFloat(formData.get('costPrice') as string) : null,
    status: (formData.get('status') as 'DRAFT' | 'ACTIVE' | 'ARCHIVED') || 'DRAFT',
    isFeatured: formData.get('isFeatured') === 'on',
    isBestseller: formData.get('isBestseller') === 'on',
    classification: (formData.get('classification') as 'HEALTH_SUPPLEMENT' | 'AYURVEDA_AAHARA' | 'AYURVEDIC_MEDICINE' | 'COSMETIC' | 'FOOD_PRODUCT' | 'OTHER') || 'HEALTH_SUPPLEMENT',
    ingredients: (formData.get('ingredients') as string) || undefined,
    botanicalNames: (formData.get('botanicalNames') as string) || undefined,
    servingSize: (formData.get('servingSize') as string) || undefined,
    usageInstructions: (formData.get('usageInstructions') as string) || undefined,
    warnings: (formData.get('warnings') as string) || undefined,
    contraindications: (formData.get('contraindications') as string) || undefined,
    storageInstructions: (formData.get('storageInstructions') as string) || undefined,
    fssaiLicense: (formData.get('fssaiLicense') as string) || undefined,
    ayushLicense: (formData.get('ayushLicense') as string) || undefined,
    manufacturerName: (formData.get('manufacturerName') as string) || undefined,
    manufacturerAddress: (formData.get('manufacturerAddress') as string) || undefined,
    countryOfOrigin: (formData.get('countryOfOrigin') as string) || 'India',
    netQuantity: (formData.get('netQuantity') as string) || undefined,
    packagingInfo: (formData.get('packagingInfo') as string) || undefined,
    hsnCode: (formData.get('hsnCode') as string) || undefined,
    taxRate: formData.get('taxRate') ? parseFloat(formData.get('taxRate') as string) : null,
    seoTitle: (formData.get('seoTitle') as string) || undefined,
    seoDescription: (formData.get('seoDescription') as string) || undefined,
  }

  const parsed = productSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Validation failed' }
  }

  const imageUrl = (formData.get('imageUrl') as string)?.trim()
  if (imageUrl && !isValidImageUrl(imageUrl)) {
    return { success: false, error: 'Image URL must start with https://, http://, or /' }
  }

  const rawStock = (formData.get('initialStock') as string)?.trim() || '0'
  const initialStock = parseInt(rawStock, 10)
  if (!Number.isInteger(initialStock) || initialStock < 0) {
    return { success: false, error: 'Initial stock must be a non-negative integer' }
  }

  const parsedExpiry = parseOptionalIsoDate(formData.get('expiryDate'))
  if (parsedExpiry === 'INVALID') {
    return { success: false, error: 'Invalid expiry date' }
  }

  // Flag missing mandatory Ayurvedic regulatory fields when publishing ACTIVE
  if (parsed.data.status === 'ACTIVE') {
    const missing: string[] = []
    if (!parsed.data.ingredients) missing.push('Ingredients')
    if (!parsed.data.usageInstructions) missing.push('Usage Instructions')
    if (!parsed.data.warnings) missing.push('Warnings')
    if (!parsed.data.manufacturerName) missing.push('Manufacturer Name')
    if (!parsed.data.netQuantity) missing.push('Net Quantity')
    if (!parsed.data.fssaiLicense && !parsed.data.ayushLicense) {
      missing.push('FSSAI or AYUSH License')
    }
    if (missing.length > 0) {
      return {
        success: false,
        error: `Cannot publish ACTIVE without mandatory labelling info: ${missing.join(', ')}. Save as DRAFT or fill these fields.`,
      }
    }
  }

  try {
    const product = await prisma.product.create({
      data: {
        ...parsed.data,
        slug: parsed.data.slug || slugify(parsed.data.name),
        ...(imageUrl
          ? {
              images: {
                create: { url: imageUrl, isPrimary: true, alt: parsed.data.name },
              },
            }
          : {}),
      },
    })

    if (initialStock > 0) {
      await prisma.inventoryBatch.create({
        data: {
          productId: product.id,
          batchNumber: (formData.get('batchNumber') as string) || `INIT-${Date.now()}`,
          quantity: initialStock,
          remainingQty: initialStock,
          expiryDate: parsedExpiry ? new Date(parsedExpiry) : null,
          notes: 'Initial stock on product creation',
        },
      })
    }

    await createAuditLog({
      userId: admin.id,
      action: 'PRODUCT_CREATED',
      entity: 'Product',
      entityId: product.id,
      newData: { name: product.name, sku: product.sku },
    })

    revalidatePath('/')
    revalidatePath('/admin/products')
    revalidatePath('/shop')
    return { success: true, id: product.id }
  } catch (error) {
    console.error('Create product error:', error)
    return { success: false, error: 'Failed to create product (SKU or slug may already exist)' }
  }
}

export async function updateProductAction(productId: string, formData: FormData) {
  const admin = await requireAdmin()

  const raw = {
    name: formData.get('name') as string,
    slug: (formData.get('slug') as string) || slugify((formData.get('name') as string) || ''),
    sku: formData.get('sku') as string,
    shortDescription: (formData.get('shortDescription') as string) || undefined,
    description: (formData.get('description') as string) || undefined,
    categoryId: (formData.get('categoryId') as string) || null,
    price: parseFloat(formData.get('price') as string),
    compareAtPrice: formData.get('compareAtPrice') ? parseFloat(formData.get('compareAtPrice') as string) : null,
    costPrice: formData.get('costPrice') ? parseFloat(formData.get('costPrice') as string) : null,
    status: (formData.get('status') as 'DRAFT' | 'ACTIVE' | 'ARCHIVED') || 'DRAFT',
    isFeatured: formData.get('isFeatured') === 'on',
    isBestseller: formData.get('isBestseller') === 'on',
    classification: (formData.get('classification') as 'HEALTH_SUPPLEMENT' | 'AYURVEDA_AAHARA' | 'AYURVEDIC_MEDICINE' | 'COSMETIC' | 'FOOD_PRODUCT' | 'OTHER') || 'HEALTH_SUPPLEMENT',
    ingredients: (formData.get('ingredients') as string) || undefined,
    botanicalNames: (formData.get('botanicalNames') as string) || undefined,
    servingSize: (formData.get('servingSize') as string) || undefined,
    usageInstructions: (formData.get('usageInstructions') as string) || undefined,
    warnings: (formData.get('warnings') as string) || undefined,
    contraindications: (formData.get('contraindications') as string) || undefined,
    storageInstructions: (formData.get('storageInstructions') as string) || undefined,
    fssaiLicense: (formData.get('fssaiLicense') as string) || undefined,
    ayushLicense: (formData.get('ayushLicense') as string) || undefined,
    manufacturerName: (formData.get('manufacturerName') as string) || undefined,
    manufacturerAddress: (formData.get('manufacturerAddress') as string) || undefined,
    countryOfOrigin: (formData.get('countryOfOrigin') as string) || 'India',
    netQuantity: (formData.get('netQuantity') as string) || undefined,
    packagingInfo: (formData.get('packagingInfo') as string) || undefined,
    hsnCode: (formData.get('hsnCode') as string) || undefined,
    taxRate: formData.get('taxRate') ? parseFloat(formData.get('taxRate') as string) : null,
    seoTitle: (formData.get('seoTitle') as string) || undefined,
    seoDescription: (formData.get('seoDescription') as string) || undefined,
  }

  const parsed = productSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Validation failed' }
  }

  const newImageUrl = (formData.get('imageUrl') as string)?.trim()
  if (newImageUrl && !isValidImageUrl(newImageUrl)) {
    return { success: false, error: 'Image URL must start with https://, http://, or /' }
  }

  if (parsed.data.status === 'ACTIVE') {
    const missing: string[] = []
    if (!parsed.data.ingredients) missing.push('Ingredients')
    if (!parsed.data.usageInstructions) missing.push('Usage Instructions')
    if (!parsed.data.warnings) missing.push('Warnings')
    if (!parsed.data.manufacturerName) missing.push('Manufacturer Name')
    if (!parsed.data.netQuantity) missing.push('Net Quantity')
    if (!parsed.data.fssaiLicense && !parsed.data.ayushLicense) {
      missing.push('FSSAI or AYUSH License')
    }
    if (missing.length > 0) {
      return {
        success: false,
        error: `Cannot publish ACTIVE without mandatory labelling info: ${missing.join(', ')}.`,
      }
    }
  }

  try {
    const updated = await prisma.product.update({
      where: { id: productId },
      data: parsed.data,
    })

    if (newImageUrl) {
      const existingImages = await prisma.productImage.count({ where: { productId } })
      await prisma.productImage.create({
        data: { productId, url: newImageUrl, isPrimary: existingImages === 0, alt: updated.name },
      })
    }

    await createAuditLog({
      userId: admin.id,
      action: 'PRODUCT_UPDATED',
      entity: 'Product',
      entityId: productId,
      newData: { name: updated.name, price: Number(updated.price), status: updated.status },
    })

    revalidatePath('/')
    revalidatePath('/admin/products')
    revalidatePath(`/products/${updated.slug}`)
    revalidatePath('/shop')
    return { success: true }
  } catch (error) {
    console.error('Update product error:', error)
    return { success: false, error: 'Failed to update product' }
  }
}

export async function archiveProductAction(productId: string) {
  const admin = await requireAdmin()
  const archived = await prisma.product.update({
    where: { id: productId },
    data: { status: 'ARCHIVED' },
  })
  await createAuditLog({
    userId: admin.id,
    action: 'PRODUCT_ARCHIVED',
    entity: 'Product',
    entityId: productId,
  })
  revalidatePath('/')
  revalidatePath('/admin/products')
  revalidatePath(`/products/${archived.slug}`)
  revalidatePath('/shop')
  return { success: true }
}

export async function createCategoryAction(formData: FormData) {
  const admin = await requireAdmin()
  const name = (formData.get('name') as string) || ''
  const parsed = categorySchema.safeParse({
    name,
    slug: (formData.get('slug') as string) || slugify(name),
    description: (formData.get('description') as string) || undefined,
    isActive: true,
  })
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Invalid category' }
  }
  const cat = await prisma.category.create({
    data: {
      ...parsed.data,
      slug: parsed.data.slug || slugify(name),
    },
  })
  await createAuditLog({ userId: admin.id, action: 'CATEGORY_CREATED', entity: 'Category', entityId: cat.id })
  revalidatePath('/admin/products')
  return { success: true }
}

// ============================================
// ORDER MANAGEMENT
// ============================================

export async function updateOrderStatusAction(formData: FormData) {
  const admin = await requireAdmin()
  const orderId = formData.get('orderId') as string
  const rawStatus = formData.get('status') as string
  if (!VALID_ORDER_STATUSES.has(rawStatus)) {
    return { success: false, error: 'Invalid order status' }
  }
  const status = rawStatus as OrderStatus
  const note = (formData.get('note') as string)?.trim() || undefined
  const rawTracking = (formData.get('trackingNumber') as string)?.trim()
  const rawProvider = (formData.get('shippingProvider') as string)?.trim()

  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order) return { success: false, error: 'Order not found' }

  await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(rawTracking ? { trackingNumber: rawTracking, awbNumber: rawTracking } : {}),
        ...(rawProvider ? { shippingProvider: rawProvider } : {}),
        ...(status === 'SHIPPED' && !order.shippedAt ? { shippedAt: new Date() } : {}),
        ...(status === 'DELIVERED' && !order.deliveredAt ? { deliveredAt: new Date() } : {}),
      },
    }),
    prisma.orderStatusHistory.create({
      data: {
        orderId,
        status,
        note: note || `Status updated to ${status} by admin`,
        changedBy: admin.id,
      },
    }),
  ])

  await createAuditLog({
    userId: admin.id,
    action: 'ORDER_STATUS_UPDATED',
    entity: 'Order',
    entityId: orderId,
    oldData: { status: order.status },
    newData: { status, trackingNumber: rawTracking || order.trackingNumber },
  })

  revalidatePath(`/admin/orders/${orderId}`)
  revalidatePath('/admin/orders')
  revalidatePath(`/account/orders/${orderId}`)
  return { success: true }
}

export async function createShipmentAction(orderId: string) {
  const admin = await requireAdmin()
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  })
  if (!order) return { success: false, error: 'Order not found' }

  const provider = getShippingProvider()
  const result = await provider.createShipment({
    orderId: order.id,
    orderNumber: order.orderNumber,
    billingInfo: {
      name: order.shippingName,
      phone: order.shippingPhone,
      email: order.shippingEmail || undefined,
      address: `${order.shippingLine1} ${order.shippingLine2 || ''}`.trim(),
      city: order.shippingCity,
      state: order.shippingState,
      pincode: order.shippingPincode,
    },
    shippingInfo: {
      name: order.shippingName,
      phone: order.shippingPhone,
      email: order.shippingEmail || undefined,
      address: `${order.shippingLine1} ${order.shippingLine2 || ''}`.trim(),
      city: order.shippingCity,
      state: order.shippingState,
      pincode: order.shippingPincode,
    },
    items: order.items.map(i => ({
      name: i.productName,
      sku: i.productSku,
      quantity: i.quantity,
      price: Number(i.price),
    })),
    weight: 0.5,
    paymentMethod: order.paymentMethod === 'COD' ? 'cod' : 'prepaid',
    codAmount: order.paymentMethod === 'COD' ? Number(order.totalAmount) : undefined,
  })

  if (!result.success) {
    return { success: false, error: result.error || 'Shipment creation failed' }
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      shipmentId: result.shipmentId,
      awbNumber: result.awbNumber,
      trackingNumber: result.awbNumber || order.trackingNumber,
      shippingProvider: result.courierName || provider.name,
    },
  })

  await createAuditLog({
    userId: admin.id,
    action: 'SHIPMENT_CREATED',
    entity: 'Order',
    entityId: orderId,
    newData: result,
  })

  revalidatePath(`/admin/orders/${orderId}`)
  return { success: true, provider: provider.name }
}

export async function processRefundAction(orderId: string, reason: string) {
  const admin = await requireSuperAdmin()
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payment: true },
  })
  if (!order) return { success: false, error: 'Order not found' }
  if (order.paymentStatus === 'REFUNDED') {
    return { success: false, error: 'This order has already been refunded' }
  }
  if (order.paymentStatus !== 'PAID') {
    return { success: false, error: 'Only paid orders can be refunded' }
  }

  let refundId = `MANUAL-REF-${Date.now()}`
  try {
    if (order.paymentMethod === 'RAZORPAY' && order.razorpayPaymentId) {
      const res = await createRazorpayRefund(order.razorpayPaymentId, {
        notes: { reason, orderNumber: order.orderNumber },
      })
      refundId = res.id
    }
  } catch (error) {
    console.error('Refund gateway error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Refund failed at payment gateway' }
  }

  await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: { status: 'REFUNDED', paymentStatus: 'REFUNDED' },
    }),
    prisma.payment.update({
      where: { orderId },
      data: {
        status: 'REFUNDED',
        refundId,
        refundAmount: order.totalAmount,
        refundReason: reason,
        refundedAt: new Date(),
      },
    }),
    prisma.orderStatusHistory.create({
      data: {
        orderId,
        status: 'REFUNDED',
        note: `Refund processed (${refundId}): ${reason}`,
        changedBy: admin.id,
      },
    }),
  ])

  await createAuditLog({
    userId: admin.id,
    action: 'ORDER_REFUNDED',
    entity: 'Order',
    entityId: orderId,
    newData: { refundId, reason },
  })

  revalidatePath(`/admin/orders/${orderId}`)
  return { success: true }
}

// ============================================
// INVENTORY MANAGEMENT
// ============================================

export async function addInventoryBatchAction(formData: FormData) {
  const admin = await requireAdmin()
  const mfgDate = parseOptionalIsoDate(formData.get('manufacturingDate'))
  const expDate = parseOptionalIsoDate(formData.get('expiryDate'))
  if (mfgDate === 'INVALID' || expDate === 'INVALID') {
    return { success: false, error: 'Invalid manufacturing or expiry date' }
  }

  const raw = {
    productId: formData.get('productId') as string,
    batchNumber: (formData.get('batchNumber') as string) || undefined,
    quantity: parseInt(formData.get('quantity') as string, 10),
    manufacturingDate: mfgDate,
    expiryDate: expDate,
    notes: (formData.get('notes') as string) || undefined,
  }

  const parsed = inventoryBatchSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Invalid batch data' }
  }

  const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } })
  if (!product) return { success: false, error: 'Product not found' }

  const prevQty = await getProductStock(parsed.data.productId)

  await prisma.$transaction([
    prisma.inventoryBatch.create({
      data: {
        productId: parsed.data.productId,
        batchNumber: parsed.data.batchNumber,
        quantity: parsed.data.quantity,
        remainingQty: parsed.data.quantity,
        manufacturingDate: parsed.data.manufacturingDate ? new Date(parsed.data.manufacturingDate) : null,
        expiryDate: parsed.data.expiryDate ? new Date(parsed.data.expiryDate) : null,
        notes: parsed.data.notes,
      },
    }),
    prisma.inventoryAdjustment.create({
      data: {
        productId: parsed.data.productId,
        type: 'PURCHASE',
        quantity: parsed.data.quantity,
        previousQty: prevQty,
        newQty: prevQty + parsed.data.quantity,
        reason: `New batch ${parsed.data.batchNumber || ''}`.trim(),
        adjustedBy: admin.id,
      },
    }),
  ])

  revalidatePath('/admin/inventory')
  revalidatePath('/admin/products')
  return { success: true }
}

export async function adjustInventoryAction(formData: FormData) {
  const admin = await requireAdmin()
  const raw = {
    productId: formData.get('productId') as string,
    type: formData.get('type') as 'MANUAL_ADJUSTMENT' | 'DAMAGE' | 'EXPIRED' | 'RETURN',
    quantity: parseInt(formData.get('quantity') as string, 10),
    reason: (formData.get('reason') as string) || undefined,
  }

  const parsed = inventoryAdjustmentSchema.safeParse(raw)
  if (!parsed.success || parsed.data.quantity === 0) {
    return { success: false, error: 'Please enter a valid non-zero quantity' }
  }

  const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } })
  if (!product) return { success: false, error: 'Product not found' }

  try {
    await prisma.$transaction(async (tx) => {
      const prevQty = await getProductStock(parsed.data.productId, null, tx)

      if (parsed.data.quantity > 0) {
        await tx.inventoryBatch.create({
          data: {
            productId: parsed.data.productId,
            quantity: parsed.data.quantity,
            remainingQty: parsed.data.quantity,
            notes: parsed.data.reason || 'Manual stock addition',
          },
        })
      } else {
        const toDeductTotal = Math.abs(parsed.data.quantity)
        if (toDeductTotal > prevQty) {
          throw new Error(`Cannot deduct ${toDeductTotal}; only ${prevQty} non-expired units available`)
        }
        let toDeduct = toDeductTotal
        const batches = await tx.inventoryBatch.findMany({
          where: {
            productId: parsed.data.productId,
            variantId: null,
            remainingQty: { gt: 0 },
            OR: [{ expiryDate: null }, { expiryDate: { gt: new Date() } }],
          },
          orderBy: [{ expiryDate: 'asc' }, { createdAt: 'asc' }],
        })
        for (const b of batches) {
          if (toDeduct <= 0) break
          const take = Math.min(b.remainingQty, toDeduct)
          await tx.inventoryBatch.update({
            where: { id: b.id },
            data: { remainingQty: { decrement: take } },
          })
          toDeduct -= take
        }
      }

      const newQty = await getProductStock(parsed.data.productId, null, tx)
      await tx.inventoryAdjustment.create({
        data: {
          productId: parsed.data.productId,
          type: parsed.data.type,
          quantity: parsed.data.quantity,
          previousQty: prevQty,
          newQty,
          reason: parsed.data.reason,
          adjustedBy: admin.id,
        },
      })
    })
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Stock adjustment failed' }
  }

  revalidatePath('/admin/inventory')
  revalidatePath('/admin/products')
  return { success: true }
}

// ============================================
// COUPONS, REVIEWS, CONTENT & SETTINGS
// ============================================

export async function createCouponAction(formData: FormData) {
  const admin = await requireAdmin()
  const rawCode = (formData.get('code') as string)?.trim()
  if (!rawCode) {
    return { success: false, error: 'Coupon code is required' }
  }

  const parsedExpiry = parseOptionalIsoDate(formData.get('expiresAt'))
  if (parsedExpiry === 'INVALID') {
    return { success: false, error: 'Invalid expiry date' }
  }

  const raw = {
    code: rawCode.toUpperCase(),
    description: (formData.get('description') as string) || undefined,
    discountType: formData.get('discountType') as 'FIXED' | 'PERCENTAGE',
    discountValue: parseFloat(formData.get('discountValue') as string),
    minimumOrder: formData.get('minimumOrder') ? parseFloat(formData.get('minimumOrder') as string) : null,
    maximumDiscount: formData.get('maximumDiscount') ? parseFloat(formData.get('maximumDiscount') as string) : null,
    usageLimit: formData.get('usageLimit') ? parseInt(formData.get('usageLimit') as string, 10) : null,
    expiresAt: parsedExpiry,
    isActive: true,
  }

  const parsed = couponSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Invalid coupon' }
  }
  if (parsed.data.discountType === 'PERCENTAGE' && parsed.data.discountValue > 100) {
    return { success: false, error: 'Percentage discount cannot exceed 100%' }
  }

  try {
    const coupon = await prisma.coupon.create({
      data: {
        ...parsed.data,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      },
    })
    await createAuditLog({ userId: admin.id, action: 'COUPON_CREATED', entity: 'Coupon', entityId: coupon.id })
    revalidatePath('/admin/coupons')
    return { success: true }
  } catch {
    return { success: false, error: 'Coupon code already exists' }
  }
}

export async function toggleCouponAction(couponId: string, isActive: boolean) {
  await requireAdmin()
  await prisma.coupon.update({ where: { id: couponId }, data: { isActive } })
  revalidatePath('/admin/coupons')
  return { success: true }
}

export async function moderateReviewAction(reviewId: string, approve: boolean) {
  const admin = await requireAdmin()
  const review = await prisma.review.findUnique({ where: { id: reviewId } })
  if (!review) return { success: false, error: 'Review not found' }

  if (approve) {
    await prisma.review.update({ where: { id: reviewId }, data: { isApproved: true } })
  } else {
    await prisma.review.delete({ where: { id: reviewId } })
  }

  const stats = await prisma.review.aggregate({
    where: { productId: review.productId, isApproved: true },
    _avg: { rating: true },
    _count: true,
  })

  await prisma.product.update({
    where: { id: review.productId },
    data: {
      avgRating: stats._avg.rating || 0,
      reviewCount: stats._count,
    },
  })

  await createAuditLog({
    userId: admin.id,
    action: approve ? 'REVIEW_APPROVED' : 'REVIEW_DELETED',
    entity: 'Review',
    entityId: reviewId,
  })
  revalidatePath('/admin/reviews')
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function upsertSiteContentAction(formData: FormData) {
  const admin = await requireAdmin()
  const raw = {
    type: formData.get('type') as 'HERO_BANNER' | 'PROMOTIONAL_BANNER' | 'ANNOUNCEMENT' | 'BRAND_STORY' | 'WHY_CHOOSE_US' | 'QUALITY_INFO' | 'FAQ' | 'ABOUT_US' | 'LEGAL_PAGE' | 'NEWSLETTER_HEADER',
    key: (formData.get('key') as string)?.trim(),
    title: (formData.get('title') as string) || undefined,
    content: (formData.get('content') as string) || undefined,
    isActive: true,
  }
  const parsed = siteContentSchema.safeParse(raw)
  if (!parsed.success) return { success: false, error: 'Invalid content data' }

  await prisma.siteContent.upsert({
    where: { key: parsed.data.key },
    update: { title: parsed.data.title, content: parsed.data.content, type: parsed.data.type, isActive: true },
    create: { ...parsed.data },
  })
  await createAuditLog({ userId: admin.id, action: 'CONTENT_UPDATED', entity: 'SiteContent', entityId: parsed.data.key })
  revalidatePath('/admin/content')
  if (parsed.data.key.startsWith('policy_')) {
    revalidatePath(`/policies/${parsed.data.key.replace('policy_', '')}`)
  }
  revalidatePath('/')
  return { success: true }
}

export async function updateSettingsAction(formData: FormData) {
  const admin = await requireSuperAdmin()
  for (const [key, value] of formData.entries()) {
    if (ALLOWED_SETTING_KEYS.has(key) && typeof value === 'string') {
      await setSetting(key, value.trim(), 'store')
    }
  }
  await createAuditLog({ userId: admin.id, action: 'SETTINGS_UPDATED', entity: 'Setting' })
  revalidatePath('/admin/settings')
  return { success: true }
}
