import { z } from 'zod'
import { INDIAN_STATES } from './utils'

// ============================================
// AUTH SCHEMAS
// ============================================

export const registerSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number').optional(),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
})

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const updateProfileSchema = z.object({
  firstName: z.string().min(2).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number').optional().nullable(),
})

// ============================================
// ADDRESS SCHEMAS
// ============================================

export const addressSchema = z.object({
  label: z.string().max(50).optional(),
  fullName: z.string().min(2, 'Full name is required').max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid mobile number'),
  line1: z.string().min(1, 'Address line 1 is required').max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1, 'City is required').max(100),
  state: z.enum(INDIAN_STATES as unknown as [string, ...string[]], {
    message: 'Please select a valid state',
  }),
  pincode: z.string().regex(/^\d{6}$/, 'Invalid PIN code'),
  isDefault: z.boolean().optional(),
})

// ============================================
// PRODUCT SCHEMAS
// ============================================

export const productSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(200),
  slug: z.string().min(1).max(200).optional(),
  sku: z.string().min(1, 'SKU is required').max(50),
  shortDescription: z.string().max(500).optional(),
  description: z.string().optional(),
  categoryId: z.string().optional().nullable(),
  price: z.number().positive('Price must be positive'),
  compareAtPrice: z.number().positive().optional().nullable(),
  costPrice: z.number().positive().optional().nullable(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).optional(),
  isFeatured: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  classification: z.enum(['HEALTH_SUPPLEMENT', 'AYURVEDA_AAHARA', 'AYURVEDIC_MEDICINE', 'COSMETIC', 'FOOD_PRODUCT', 'OTHER']).optional(),
  ingredients: z.string().optional(),
  botanicalNames: z.string().optional(),
  servingSize: z.string().optional(),
  usageInstructions: z.string().optional(),
  warnings: z.string().optional(),
  contraindications: z.string().optional(),
  storageInstructions: z.string().optional(),
  fssaiLicense: z.string().optional(),
  ayushLicense: z.string().optional(),
  manufacturerName: z.string().optional(),
  manufacturerAddress: z.string().optional(),
  countryOfOrigin: z.string().optional(),
  netQuantity: z.string().optional(),
  packagingInfo: z.string().optional(),
  hsnCode: z.string().optional(),
  taxRate: z.number().min(0).max(100).optional().nullable(),
  seoTitle: z.string().max(70).optional(),
  seoDescription: z.string().max(160).optional(),
})

export const productVariantSchema = z.object({
  name: z.string().min(1, 'Variant name is required'),
  sku: z.string().min(1, 'SKU is required'),
  price: z.number().positive('Price must be positive'),
  compareAtPrice: z.number().positive().optional().nullable(),
  stock: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
})

// ============================================
// CATEGORY SCHEMAS
// ============================================

export const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required').max(100),
  slug: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  parentId: z.string().optional().nullable(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  seoTitle: z.string().max(70).optional(),
  seoDesc: z.string().max(160).optional(),
})

// ============================================
// CART SCHEMAS
// ============================================

export const addToCartSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional().nullable(),
  quantity: z.number().int().positive().max(10, 'Maximum 10 items per product'),
})

export const updateCartSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.number().int().min(0).max(10),
})

// ============================================
// CHECKOUT SCHEMAS
// ============================================

export const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid mobile number'),
  email: z.string().email('Invalid email address'),
  line1: z.string().min(1, 'Address is required').max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1, 'City is required').max(100),
  state: z.enum(INDIAN_STATES as unknown as [string, ...string[]], {
    message: 'Please select a valid state',
  }),
  pincode: z.string().regex(/^\d{6}$/, 'Invalid PIN code'),
  paymentMethod: z.enum(['RAZORPAY', 'COD']),
  couponCode: z.string().optional(),
  notes: z.string().max(500).optional(),
  addressId: z.string().optional(),
})

// ============================================
// COUPON SCHEMAS
// ============================================

export const couponSchema = z.object({
  code: z.string().min(3, 'Code must be at least 3 characters').max(20).toUpperCase(),
  description: z.string().max(200).optional(),
  discountType: z.enum(['FIXED', 'PERCENTAGE']),
  discountValue: z.number().positive('Discount must be positive'),
  minimumOrder: z.number().min(0).optional().nullable(),
  maximumDiscount: z.number().positive().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  perUserLimit: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
  startsAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional().nullable(),
})

// ============================================
// REVIEW SCHEMAS
// ============================================

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(100).optional(),
  comment: z.string().max(1000).optional(),
})

// ============================================
// INVENTORY SCHEMAS
// ============================================

export const inventoryBatchSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional().nullable(),
  batchNumber: z.string().optional(),
  quantity: z.number().int().positive('Quantity must be positive'),
  costPrice: z.number().positive().optional().nullable(),
  manufacturingDate: z.string().datetime().optional().nullable(),
  expiryDate: z.string().datetime().optional().nullable(),
  notes: z.string().optional(),
})

export const inventoryAdjustmentSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional().nullable(),
  batchId: z.string().optional().nullable(),
  type: z.enum(['PURCHASE', 'SALE', 'RETURN', 'DAMAGE', 'EXPIRED', 'MANUAL_ADJUSTMENT', 'INITIAL_STOCK']),
  quantity: z.number().int(),
  reason: z.string().optional(),
})

// ============================================
// CONTENT SCHEMAS
// ============================================

export const siteContentSchema = z.object({
  type: z.enum(['HERO_BANNER', 'PROMOTIONAL_BANNER', 'ANNOUNCEMENT', 'BRAND_STORY', 'WHY_CHOOSE_US', 'QUALITY_INFO', 'FAQ', 'ABOUT_US', 'LEGAL_PAGE', 'NEWSLETTER_HEADER']),
  key: z.string().min(1).max(100),
  title: z.string().max(200).optional(),
  content: z.string().optional(),
  imageUrl: z.string().url().optional(),
  linkUrl: z.string().url().optional(),
  linkText: z.string().max(100).optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  metadata: z.string().optional(),
})

export const newsletterSchema = z.object({
  email: z.string().email('Invalid email address'),
})

// ============================================
// SETTINGS SCHEMAS
// ============================================

export const settingSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
  type: z.enum(['string', 'number', 'boolean', 'json']).optional(),
  group: z.string().optional(),
  label: z.string().optional(),
})

// ============================================
// SEARCH SCHEMA
// ============================================

export const searchSchema = z.object({
  q: z.string().min(1).max(100),
  page: z.number().int().positive().optional(),
  limit: z.number().int().positive().max(50).optional(),
  category: z.string().optional(),
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().positive().optional(),
  sort: z.enum(['price_asc', 'price_desc', 'newest', 'popular', 'rating']).optional(),
  inStock: z.boolean().optional(),
})

// Type exports
export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type AddressInput = z.infer<typeof addressSchema>
export type ProductInput = z.infer<typeof productSchema>
export type CategoryInput = z.infer<typeof categorySchema>
export type CheckoutInput = z.infer<typeof checkoutSchema>
export type CouponInput = z.infer<typeof couponSchema>
export type ReviewInput = z.infer<typeof reviewSchema>
export type SearchInput = z.infer<typeof searchSchema>
