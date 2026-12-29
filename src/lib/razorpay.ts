import crypto from 'crypto'

// ============================================
// Razorpay Server-Side Integration
// ============================================

const RAZORPAY_API_URL = 'https://api.razorpay.com/v1'

function getAuthHeader(): string {
  const keyId = process.env.RAZORPAY_KEY_ID!
  const keySecret = process.env.RAZORPAY_KEY_SECRET!
  return 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64')
}

export async function createRazorpayOrder(params: {
  amount: number // in paise
  currency?: string
  receipt: string
  notes?: Record<string, string>
}) {
  const response = await fetch(`${RAZORPAY_API_URL}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': getAuthHeader(),
    },
    body: JSON.stringify({
      amount: params.amount,
      currency: params.currency || 'INR',
      receipt: params.receipt,
      notes: params.notes || {},
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Razorpay order creation failed: ${JSON.stringify(error)}`)
  }

  return response.json()
}

export function verifyRazorpaySignature(params: {
  orderId: string
  paymentId: string
  signature: string
}): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET!
  const body = `${params.orderId}|${params.paymentId}`
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(body)
    .digest('hex')

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature),
      Buffer.from(params.signature)
    )
  } catch {
    return false
  }
}

export function verifyWebhookSignature(body: string, signature: string): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET!
  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(body)
    .digest('hex')

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature),
      Buffer.from(signature)
    )
  } catch {
    return false
  }
}

export async function fetchRazorpayPayment(paymentId: string) {
  const response = await fetch(`${RAZORPAY_API_URL}/payments/${paymentId}`, {
    headers: {
      'Authorization': getAuthHeader(),
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch payment: ${paymentId}`)
  }

  return response.json()
}

export async function createRazorpayRefund(paymentId: string, params: {
  amount?: number // in paise, partial refund
  notes?: Record<string, string>
}) {
  const response = await fetch(`${RAZORPAY_API_URL}/payments/${paymentId}/refund`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': getAuthHeader(),
    },
    body: JSON.stringify({
      amount: params.amount,
      notes: params.notes || {},
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Razorpay refund failed: ${JSON.stringify(error)}`)
  }

  return response.json()
}

export function getRazorpayKeyId(): string {
  return process.env.RAZORPAY_KEY_ID!
}
