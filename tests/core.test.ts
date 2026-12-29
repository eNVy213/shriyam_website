import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'

// Set test env before importing modules that read env
process.env.RAZORPAY_KEY_ID = 'rzp_test_unit_key'
process.env.RAZORPAY_KEY_SECRET = 'unit_test_secret_123'
process.env.RAZORPAY_WEBHOOK_SECRET = 'unit_webhook_secret_456'

import { hashPassword, verifyPassword, generateToken } from '../src/lib/crypto'
import { verifyRazorpaySignature, verifyWebhookSignature } from '../src/lib/razorpay'
import { checkRateLimit } from '../src/lib/api-utils'
import {
  formatPrice,
  getDiscountPercentage,
  slugify,
  generateOrderNumber,
  generateInvoiceNumber,
} from '../src/lib/utils'
import {
  registerSchema,
  checkoutSchema,
  couponSchema,
  productSchema,
} from '../src/lib/validations'

test('Password hashing and verification', async () => {
  const hash = await hashPassword('Ayurveda@2026')
  assert.notEqual(hash, 'Ayurveda@2026')
  assert.equal(await verifyPassword('Ayurveda@2026', hash), true)
  assert.equal(await verifyPassword('WrongPass', hash), false)
})

test('Token generation produces unique 64-char hex strings', () => {
  const t1 = generateToken()
  const t2 = generateToken()
  assert.equal(t1.length, 64)
  assert.notEqual(t1, t2)
})

test('Razorpay payment signature verification', () => {
  const orderId = 'order_Test123'
  const paymentId = 'pay_Test456'
  const validSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')

  assert.equal(
    verifyRazorpaySignature({ orderId, paymentId, signature: validSig }),
    true
  )
  assert.equal(
    verifyRazorpaySignature({ orderId, paymentId, signature: '0'.repeat(64) }),
    false
  )
})

test('Razorpay webhook signature verification', () => {
  const payload = JSON.stringify({ event: 'payment.captured', payload: {} })
  const validSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(payload)
    .digest('hex')

  assert.equal(verifyWebhookSignature(payload, validSig), true)
  assert.equal(verifyWebhookSignature(payload, 'invalid_sig'), false)
})

test('Rate limiter blocks after limit is exceeded', () => {
  const key = `test-ip-${Date.now()}`
  assert.equal(checkRateLimit(key, 2, 60_000), true)
  assert.equal(checkRateLimit(key, 2, 60_000), true)
  assert.equal(checkRateLimit(key, 2, 60_000), false)
})

test('Utility functions: price, discount, slugify, order/invoice numbers', () => {
  assert.ok(formatPrice(499).includes('499'))
  assert.equal(getDiscountPercentage(800, 1000), 20)
  assert.equal(getDiscountPercentage(1000, 800), 0)
  assert.equal(slugify('Ashwagandha Root Capsules!'), 'ashwagandha-root-capsules')
  assert.ok(generateOrderNumber().startsWith('SHR-'))
  assert.ok(generateInvoiceNumber().startsWith('INV/'))
})

test('Validation schemas enforce business rules', () => {
  const validUser = registerSchema.safeParse({
    firstName: 'Aarav',
    lastName: 'Sharma',
    email: 'aarav@example.com',
    phone: '9876543210',
    password: 'Password1',
  })
  assert.equal(validUser.success, true)

  const weakPass = registerSchema.safeParse({
    firstName: 'Aarav',
    lastName: 'Sharma',
    email: 'aarav@example.com',
    password: 'weak',
  })
  assert.equal(weakPass.success, false)

  const validCheckout = checkoutSchema.safeParse({
    fullName: 'Aarav Sharma',
    phone: '9876543210',
    email: 'aarav@example.com',
    line1: '12 MG Road',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    paymentMethod: 'RAZORPAY',
  })
  assert.equal(validCheckout.success, true)

  const invalidPincode = checkoutSchema.safeParse({
    fullName: 'Aarav Sharma',
    phone: '9876543210',
    email: 'aarav@example.com',
    line1: '12 MG Road',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '4110',
    paymentMethod: 'COD',
  })
  assert.equal(invalidPincode.success, false)

  const validCoupon = couponSchema.safeParse({
    code: 'welcome10',
    discountType: 'PERCENTAGE',
    discountValue: 10,
  })
  assert.equal(validCoupon.success, true)
  if (validCoupon.success) {
    assert.equal(validCoupon.data.code, 'WELCOME10')
  }

  const validProduct = productSchema.safeParse({
    name: 'Triphala Churna',
    sku: 'SHR-TRI-100',
    price: 349,
  })
  assert.equal(validProduct.success, true)
})
