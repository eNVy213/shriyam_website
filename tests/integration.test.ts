import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { prisma } from '../src/lib/db'
import { createUser, authenticateUser } from '../src/lib/auth'
import { allocateStock, getProductStock, returnStock } from '../src/lib/services'
import { generateOrderNumber } from '../src/lib/utils'

const BASE_URL = 'http://localhost:3000'

test('Storefront public pages return HTTP 200', async () => {
  const routes = [
    '/',
    '/shop',
    '/search?q=ashwagandha',
    '/about',
    '/contact',
    '/policies/shipping',
    '/policies/returns',
    '/policies/privacy',
    '/policies/terms',
    '/cart',
    '/checkout',
    '/login',
    '/register',
    '/sitemap.xml',
    '/robots.txt',
  ]

  for (const route of routes) {
    const res = await fetch(`${BASE_URL}${route}`, { redirect: 'manual' })
    assert.equal(res.status, 200, `Expected 200 for ${route}, got ${res.status}`)
  }
})

test('Public API endpoints return valid JSON', async () => {
  const prodRes = await fetch(`${BASE_URL}/api/products`)
  assert.equal(prodRes.status, 200)
  const prodJson = await prodRes.json()
  assert.equal(prodJson.success, true)
  assert.ok(Array.isArray(prodJson.data.products))

  const catRes = await fetch(`${BASE_URL}/api/categories`)
  assert.equal(catRes.status, 200)
  const catJson = await catRes.json()
  assert.equal(catJson.success, true)
  assert.ok(catJson.data.length >= 4)
})

test('Protected routes reject unauthenticated access', async () => {
  const adminRes = await fetch(`${BASE_URL}/admin`, { redirect: 'manual' })
  assert.ok([302, 307].includes(adminRes.status), `Expected redirect for /admin, got ${adminRes.status}`)
  assert.ok(adminRes.headers.get('location')?.includes('/login'))

  const accountRes = await fetch(`${BASE_URL}/account`, { redirect: 'manual' })
  assert.ok([302, 307].includes(accountRes.status), `Expected redirect for /account, got ${accountRes.status}`)

  const invoiceRes = await fetch(`${BASE_URL}/api/orders/nonexistent/invoice`)
  assert.equal(invoiceRes.status, 401)

  const uploadRes = await fetch(`${BASE_URL}/api/upload`, { method: 'POST' })
  assert.equal(uploadRes.status, 401)
})

test('Razorpay webhook rejects missing or invalid signatures', async () => {
  const missingSig = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
    method: 'POST',
    body: JSON.stringify({ event: 'payment.captured' }),
  })
  assert.equal(missingSig.status, 400)

  const invalidSig = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
    method: 'POST',
    headers: { 'x-razorpay-signature': 'invalid' },
    body: JSON.stringify({ event: 'payment.captured' }),
  })
  assert.equal(invalidSig.status, 400)
})

test('Database E2E: Customer auth, Product, FEFO Inventory, Order, Webhook & Authorization', async () => {
  const suffix = Date.now()
  const customerEmail = `test-cust-${suffix}@example.com`
  const otherEmail = `test-other-${suffix}@example.com`
  const sku = `TEST-SKU-${suffix}`
  const slug = `test-ashwagandha-${suffix}`

  let customerId = ''
  let otherId = ''
  let productId = ''
  let orderId = ''

  try {
    // 1. Customer registration & login
    const customer = await createUser({
      email: customerEmail,
      password: 'Password1',
      firstName: 'Test',
      lastName: 'Customer',
      phone: '9876543210',
    })
    customerId = customer.id

    const other = await createUser({
      email: otherEmail,
      password: 'Password1',
      firstName: 'Other',
      lastName: 'User',
    })
    otherId = other.id

    const authed = await authenticateUser(customerEmail, 'Password1')
    assert.ok(authed)
    assert.equal(authed.email, customerEmail)

    const badAuth = await authenticateUser(customerEmail, 'WrongPass')
    assert.equal(badAuth, null)

    // 2. Create product & two batches (test FEFO)
    const category = await prisma.category.findFirst()
    const product = await prisma.product.create({
      data: {
        name: `Test Ashwagandha ${suffix}`,
        slug,
        sku,
        price: 499,
        compareAtPrice: 599,
        status: 'ACTIVE',
        categoryId: category?.id,
        classification: 'HEALTH_SUPPLEMENT',
        ingredients: 'Withania somnifera root extract',
        usageInstructions: '1 capsule twice daily',
        warnings: 'Consult physician if pregnant',
        manufacturerName: 'Shriyam Ayurvedic',
        netQuantity: '60 Capsules',
        fssaiLicense: '12345678901234',
        hsnCode: '30049011',
        taxRate: 12,
      },
    })
    productId = product.id

    const earlyBatch = await prisma.inventoryBatch.create({
      data: {
        productId,
        batchNumber: `EARLY-${suffix}`,
        quantity: 3,
        remainingQty: 3,
        expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    })

    const lateBatch = await prisma.inventoryBatch.create({
      data: {
        productId,
        batchNumber: `LATE-${suffix}`,
        quantity: 10,
        remainingQty: 10,
        expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      },
    })

    assert.equal(await getProductStock(productId), 13)

    // 3. Verify product page & search return HTTP 200
    const pdpRes = await fetch(`${BASE_URL}/products/${slug}`)
    assert.equal(pdpRes.status, 200)
    const pdpHtml = await pdpRes.text()
    assert.ok(pdpHtml.includes(`Test Ashwagandha ${suffix}`))

    // 4. Allocate 5 units -> should consume all 3 from earlyBatch and 2 from lateBatch (FEFO)
    const allocated = await allocateStock(productId, 5)
    assert.equal(allocated, true)

    const earlyAfter = await prisma.inventoryBatch.findUnique({ where: { id: earlyBatch.id } })
    const lateAfter = await prisma.inventoryBatch.findUnique({ where: { id: lateBatch.id } })
    assert.equal(earlyAfter?.remainingQty, 0)
    assert.equal(lateAfter?.remainingQty, 8)
    assert.equal(await getProductStock(productId), 8)

    // Oversell protection
    const oversell = await allocateStock(productId, 20)
    assert.equal(oversell, false)

    // Return stock
    await returnStock(productId, 2, null, 'Test return')
    assert.equal(await getProductStock(productId), 10)

    // 5. Order creation + Razorpay webhook idempotency
    const rzpOrderId = `order_test_${suffix}`
    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: customerId,
        shippingName: 'Test Customer',
        shippingPhone: '9876543210',
        shippingEmail: customerEmail,
        shippingLine1: '123 Herbal Lane',
        shippingCity: 'Pune',
        shippingState: 'Maharashtra',
        shippingPincode: '411001',
        subtotal: 499,
        taxAmount: 59.88,
        totalAmount: 558.88,
        razorpayOrderId: rzpOrderId,
        items: {
          create: {
            productId,
            productName: product.name,
            productSku: product.sku,
            price: 499,
            quantity: 1,
            taxRate: 12,
            taxAmount: 59.88,
            total: 558.88,
            hsnCode: '30049011',
          },
        },
        payment: {
          create: {
            amount: 558.88,
            razorpayOrderId: rzpOrderId,
          },
        },
      },
    })
    orderId = order.id

    // Simulate valid Razorpay webhook if RAZORPAY_WEBHOOK_SECRET is set
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'placeholder_webhook_secret'
    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_test_${suffix}`,
            order_id: rzpOrderId,
          },
        },
      },
    })
    const sig = crypto.createHmac('sha256', webhookSecret).update(webhookBody).digest('hex')

    const wh1 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'x-razorpay-signature': sig, 'Content-Type': 'application/json' },
      body: webhookBody,
    })
    assert.equal(wh1.status, 200)

    const paidOrder = await prisma.order.findUnique({ where: { id: orderId } })
    assert.equal(paidOrder?.paymentStatus, 'PAID')
    assert.equal(paidOrder?.status, 'CONFIRMED')

    // Duplicate webhook call must be idempotent
    const wh2 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'x-razorpay-signature': sig, 'Content-Type': 'application/json' },
      body: webhookBody,
    })
    assert.equal(wh2.status, 200)

    // 6. Session cookie check on protected invoice & admin routes
    const customerToken = `tok_cust_${suffix}`
    await prisma.session.create({
      data: {
        userId: customerId,
        token: customerToken,
        expiresAt: new Date(Date.now() + 3600_000),
      },
    })

    const otherToken = `tok_other_${suffix}`
    await prisma.session.create({
      data: {
        userId: otherId,
        token: otherToken,
        expiresAt: new Date(Date.now() + 3600_000),
      },
    })

    // Owner can access their GST invoice
    const ownerInv = await fetch(`${BASE_URL}/api/orders/${orderId}/invoice`, {
      headers: { Cookie: `shriyam_session=${customerToken}` },
    })
    assert.equal(ownerInv.status, 200)
    const invHtml = await ownerInv.text()
    assert.ok(invHtml.includes('TAX INVOICE'))
    assert.ok(invHtml.includes('30049011'))

    // Another customer cannot access someone else's invoice
    const otherInv = await fetch(`${BASE_URL}/api/orders/${orderId}/invoice`, {
      headers: { Cookie: `shriyam_session=${otherToken}` },
    })
    assert.equal(otherInv.status, 403)

    // Customer cannot access /admin (either 302/307 redirect or streamed NEXT_REDIRECT without admin UI)
    const custAdmin = await fetch(`${BASE_URL}/admin`, {
      headers: { Cookie: `shriyam_session=${customerToken}` },
      redirect: 'manual',
    })
    if (![302, 307].includes(custAdmin.status)) {
      const body = await custAdmin.text()
      assert.ok(!body.includes('Dashboard Overview'), 'Customer should never see admin dashboard')
      assert.ok(body.includes('NEXT_REDIRECT'), 'Expected NEXT_REDIRECT for unauthorized customer')
    }

    // Admin session CAN access all /admin pages
    const adminUser = await prisma.user.findUnique({ where: { email: 'admin@shriyam.local' } })
    assert.ok(adminUser)
    const adminToken = `tok_admin_${suffix}`
    await prisma.session.create({
      data: {
        userId: adminUser.id,
        token: adminToken,
        expiresAt: new Date(Date.now() + 3600_000),
      },
    })

    const adminPages = [
      '/admin',
      '/admin/products',
      '/admin/products/new',
      `/admin/products/${productId}`,
      '/admin/orders',
      `/admin/orders/${orderId}`,
      '/admin/inventory',
      '/admin/coupons',
      '/admin/customers',
      '/admin/reviews',
      '/admin/content',
      '/admin/settings',
    ]

    for (const page of adminPages) {
      const res = await fetch(`${BASE_URL}${page}`, {
        headers: { Cookie: `shriyam_session=${adminToken}` },
        redirect: 'manual',
      })
      assert.equal(res.status, 200, `Expected 200 for ${page}, got ${res.status}`)
    }
  } finally {
    // Cleanup test records
    if (orderId) await prisma.order.deleteMany({ where: { id: orderId } })
    if (productId) {
      await prisma.inventoryAdjustment.deleteMany({ where: { productId } })
      await prisma.product.deleteMany({ where: { id: productId } })
    }
    await prisma.session.deleteMany({ where: { token: { endsWith: `_${suffix}` } } })
    if (customerId) await prisma.user.deleteMany({ where: { id: customerId } })
    if (otherId) await prisma.user.deleteMany({ where: { id: otherId } })
    await prisma.$disconnect()
  }
})
