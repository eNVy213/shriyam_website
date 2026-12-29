import { PrismaClient } from '@prisma/client'
import bcryptjs from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding Shriyam Ayurvedic database...')

  // 1. Default Store Settings
  const defaultSettings = [
    { key: 'cod_enabled', value: 'true', group: 'checkout', label: 'Cash on Delivery Enabled' },
    { key: 'free_shipping_threshold', value: '499', group: 'shipping', label: 'Free Shipping Threshold (INR)' },
    { key: 'flat_shipping_rate', value: '49', group: 'shipping', label: 'Flat Shipping Rate (INR)' },
    { key: 'seller_name', value: 'Shriyam Ayurvedic', group: 'gst', label: 'Seller Legal Name' },
    { key: 'seller_gstin', value: '', group: 'gst', label: 'Seller GSTIN' },
    { key: 'seller_address', value: '', group: 'gst', label: 'Seller Registered Address' },
    { key: 'seller_state', value: 'Maharashtra', group: 'gst', label: 'Seller State' },
  ]

  for (const s of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    })
  }

  // 2. Categories
  const categories = [
    { name: 'Immunity', slug: 'immunity', description: 'Ayurvedic formulations for daily immunity support.', sortOrder: 1 },
    { name: 'Digestion', slug: 'digestion', description: 'Traditional digestive wellness supplements.', sortOrder: 2 },
    { name: 'Energy & Vitality', slug: 'energy-vitality', description: 'Natural vitality and stamina support.', sortOrder: 3 },
    { name: 'Mind & Focus', slug: 'mind-focus', description: 'Herbal support for calm, clarity, and focus.', sortOrder: 4 },
  ]

  for (const c of categories) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    })
  }

  // 3. Default Welcome Coupon
  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10',
      description: '10% off on your first order',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minimumOrder: 299,
      maximumDiscount: 250,
      isActive: true,
    },
  })

  // 4. Optional Admin Account (only if ADMIN_EMAIL and ADMIN_PASSWORD env vars are provided)
  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD
  if (adminEmail && adminPassword) {
    const hash = await bcryptjs.hash(adminPassword, 12)
    await prisma.user.upsert({
      where: { email: adminEmail.toLowerCase() },
      update: { role: 'SUPER_ADMIN' },
      create: {
        email: adminEmail.toLowerCase(),
        passwordHash: hash,
        firstName: 'Admin',
        lastName: 'User',
        role: 'SUPER_ADMIN',
        emailVerified: true,
      },
    })
    console.log(`Super Admin ensured for ${adminEmail}`)
  }

  console.log('Seed completed successfully.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
