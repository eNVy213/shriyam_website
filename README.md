# Shriyam Ayurvedic — E-Commerce Platform

Production-ready Ayurvedic supplement e-commerce platform built with Next.js (App Router), TypeScript, Tailwind CSS v4, PostgreSQL, Prisma ORM, Razorpay, Cloudinary, and modular Shiprocket shipping.

---

## 1. Tech Stack

- **Frontend / Backend:** Next.js 16.4.6 (App Router, Server Components, Server Actions, Route Handlers)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 + Radix UI primitives
- **Database & ORM:** PostgreSQL + Prisma 6
- **Authentication:** Session-based auth (`bcryptjs` password hashing + HTTP-only cookies + DB sessions)
- **Payments:** Razorpay Standard Checkout + Server-side signature & idempotent webhook verification + configurable COD
- **Media:** Cloudinary signed image upload API (`/api/upload`)
- **Shipping:** Modular shipping provider (`Shiprocket` when credentials are set, `Manual` fallback otherwise)

---

## 2. Local Development Setup

### Prerequisites
- Node.js 20+ (tested on v24.11.1)
- PostgreSQL 15+

### Steps
1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```

3. **Generate Prisma client & run migrations:**
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

4. **Seed initial categories, settings, coupon, and optional Super Admin:**
   ```bash
   # Optional: set ADMIN_EMAIL and ADMIN_PASSWORD in your environment before running
   npx prisma db seed
   ```
   *(If `tsx` is not installed globally, run: `npx tsx prisma/seed.ts`)*

5. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## 3. Environment Variables & Credentials Guide

See [.env.example](.env.example) for the full template. Never commit `.env`.

| Variable | Required | Where to Obtain |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (e.g., Neon, Supabase, RDS, or local Postgres) |
| `NEXTAUTH_SECRET` | Yes | Random 32+ char secret (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_APP_URL` | Yes | Your site URL (`http://localhost:3000` locally, `https://yourdomain.com` in prod) |
| `RAZORPAY_KEY_ID` | Yes (for online pay) | Razorpay Dashboard → Account & Settings → API Keys |
| `RAZORPAY_KEY_SECRET` | Yes (for online pay) | Razorpay Dashboard → Account & Settings → API Keys |
| `RAZORPAY_WEBHOOK_SECRET` | Yes (for webhooks) | Razorpay Dashboard → Webhooks → Secret |
| `CLOUDINARY_CLOUD_NAME` | Optional (for uploads) | Cloudinary Console → Dashboard |
| `CLOUDINARY_API_KEY` | Optional (for uploads) | Cloudinary Console → Dashboard |
| `CLOUDINARY_API_SECRET` | Optional (for uploads) | Cloudinary Console → Dashboard |
| `SHIPROCKET_EMAIL` | Optional | Shiprocket API user email (leave blank for manual shipping) |
| `SHIPROCKET_PASSWORD` | Optional | Shiprocket API user password |

---

## 4. Razorpay Test Mode & Live Mode

1. **Test Mode:** Use `rzp_test_...` credentials in `.env`. Configure a webhook pointing to `https://<your-domain>/api/webhooks/razorpay` with events `payment.captured`, `payment.failed`, and `refund.created`.
2. **Going Live:**
   - Complete KYC in your Razorpay Dashboard.
   - Generate Live API Keys (`rzp_live_...`) and update `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
   - Create a Live Webhook pointing to `/api/webhooks/razorpay` and update `RAZORPAY_WEBHOOK_SECRET`.

---

## 5. Admin Account Creation

Run the seed script with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set, or register a user via `/register` and promote their role in PostgreSQL:
```sql
UPDATE "User" SET role = 'SUPER_ADMIN' WHERE email = 'your-admin@example.com';
```
Then sign in at `/login` to access `/admin`.

---

## 6. Database Schema Overview

Defined in [prisma/schema.prisma](prisma/schema.prisma):
- **Auth & Users:** `User`, `Session`, `Address`
- **Catalogue:** `Category`, `Product` (with Ayurvedic regulatory fields, HSN, GST rate), `ProductImage`, `ProductVariant`
- **Inventory:** `InventoryBatch` (FEFO expiry tracking), `InventoryAdjustment`
- **Commerce:** `CartItem`, `Order`, `OrderItem` (price/tax snapshots), `OrderStatusHistory`, `Payment`, `Coupon`
- **Retention & Ops:** `Review`, `WishlistItem`, `SiteContent`, `Testimonial`, `FAQ`, `NewsletterSubscriber`, `Notification`, `AbandonedCart`, `AuditLog`, `Setting`

---

## 7. Running Tests & Type Checks

```bash
# TypeScript check
npx tsc --noEmit

# Unit & integration tests
node --test tests/core.test.ts
```

---

## 8. Deployment (Vercel)

1. Push repository to GitHub/GitLab.
2. Import project in Vercel and add all environment variables from `.env.example`.
3. Provision a PostgreSQL database and run `npx prisma migrate deploy`.
4. Deploy.
