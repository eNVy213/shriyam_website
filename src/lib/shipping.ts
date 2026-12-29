// Shipping integration - modular design supporting Shiprocket and manual management

export interface ShipmentProvider {
  name: string
  createShipment(params: CreateShipmentParams): Promise<ShipmentResult>
  trackShipment(awbNumber: string): Promise<TrackingResult>
  cancelShipment(shipmentId: string): Promise<boolean>
}

export interface CreateShipmentParams {
  orderId: string
  orderNumber: string
  pickupLocation?: string
  billingInfo: {
    name: string
    phone: string
    email?: string
    address: string
    city: string
    state: string
    pincode: string
  }
  shippingInfo: {
    name: string
    phone: string
    email?: string
    address: string
    city: string
    state: string
    pincode: string
  }
  items: Array<{
    name: string
    sku: string
    quantity: number
    price: number
    weight?: number
  }>
  weight: number // in kg
  dimensions?: { length: number; width: number; height: number }
  paymentMethod: 'prepaid' | 'cod'
  codAmount?: number
}

export interface ShipmentResult {
  success: boolean
  shipmentId?: string
  awbNumber?: string
  courierName?: string
  estimatedDelivery?: Date
  error?: string
}

export interface TrackingEvent {
  date: string
  activity: string
  location?: string
}

export interface TrackingResult {
  success: boolean
  status?: string
  currentLocation?: string
  estimatedDelivery?: string
  events: TrackingEvent[]
  error?: string
}

// ============================================
// Shiprocket Provider
// ============================================

class ShiprocketProvider implements ShipmentProvider {
  name = 'Shiprocket'
  private apiUrl: string
  private token: string | null = null

  constructor() {
    this.apiUrl = process.env.SHIPROCKET_API_URL || 'https://apiv2.shiprocket.in/v1/external'
  }

  private async getToken(): Promise<string> {
    if (this.token) return this.token

    const email = process.env.SHIPROCKET_EMAIL
    const password = process.env.SHIPROCKET_PASSWORD

    if (!email || !password) {
      throw new Error('Shiprocket credentials not configured')
    }

    const response = await fetch(`${this.apiUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    if (!response.ok) {
      throw new Error('Shiprocket authentication failed')
    }

    const data = await response.json()
    this.token = data.token
    return data.token
  }

  private async apiRequest(endpoint: string, options: RequestInit = {}) {
    const token = await this.getToken()
    const response = await fetch(`${this.apiUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Shiprocket API error: ${error}`)
    }

    return response.json()
  }

  async createShipment(params: CreateShipmentParams): Promise<ShipmentResult> {
    try {
      // Create order in Shiprocket
      const orderData = {
        order_id: params.orderNumber,
        order_date: new Date().toISOString(),
        pickup_location: params.pickupLocation || 'Primary',
        billing_customer_name: params.billingInfo.name.split(' ')[0],
        billing_last_name: params.billingInfo.name.split(' ').slice(1).join(' ') || '',
        billing_address: params.billingInfo.address,
        billing_city: params.billingInfo.city,
        billing_pincode: params.billingInfo.pincode,
        billing_state: params.billingInfo.state,
        billing_country: 'India',
        billing_email: params.billingInfo.email || '',
        billing_phone: params.billingInfo.phone,
        shipping_is_billing: false,
        shipping_customer_name: params.shippingInfo.name.split(' ')[0],
        shipping_last_name: params.shippingInfo.name.split(' ').slice(1).join(' ') || '',
        shipping_address: params.shippingInfo.address,
        shipping_city: params.shippingInfo.city,
        shipping_pincode: params.shippingInfo.pincode,
        shipping_state: params.shippingInfo.state,
        shipping_country: 'India',
        shipping_email: params.shippingInfo.email || '',
        shipping_phone: params.shippingInfo.phone,
        order_items: params.items.map(item => ({
          name: item.name,
          sku: item.sku,
          units: item.quantity,
          selling_price: item.price,
        })),
        payment_method: params.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
        sub_total: params.items.reduce((sum, i) => sum + i.price * i.quantity, 0),
        length: params.dimensions?.length || 10,
        breadth: params.dimensions?.width || 10,
        height: params.dimensions?.height || 10,
        weight: params.weight,
      }

      const result = await this.apiRequest('/orders/create/adhoc', {
        method: 'POST',
        body: JSON.stringify(orderData),
      })

      return {
        success: true,
        shipmentId: result.shipment_id?.toString(),
        awbNumber: result.awb_code,
        courierName: result.courier_name,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Shipment creation failed',
      }
    }
  }

  async trackShipment(awbNumber: string): Promise<TrackingResult> {
    try {
      const data = await this.apiRequest(`/courier/track/awb/${awbNumber}`)
      
      const trackingData = data?.tracking_data
      if (!trackingData) {
        return { success: false, events: [], error: 'No tracking data available' }
      }

      return {
        success: true,
        status: trackingData.shipment_status?.toString(),
        currentLocation: trackingData.current_status,
        events: (trackingData.shipment_track || []).map((event: { date: string; activity: string; location: string }) => ({
          date: event.date,
          activity: event.activity,
          location: event.location,
        })),
      }
    } catch (error) {
      return {
        success: false,
        events: [],
        error: error instanceof Error ? error.message : 'Tracking failed',
      }
    }
  }

  async cancelShipment(shipmentId: string): Promise<boolean> {
    try {
      await this.apiRequest('/orders/cancel', {
        method: 'POST',
        body: JSON.stringify({ ids: [parseInt(shipmentId)] }),
      })
      return true
    } catch {
      return false
    }
  }
}

// ============================================
// Manual Shipping Provider (fallback)
// ============================================

class ManualShippingProvider implements ShipmentProvider {
  name = 'Manual'

  async createShipment(): Promise<ShipmentResult> {
    // Manual shipping - admin will update tracking details
    return {
      success: true,
      shipmentId: `MANUAL-${Date.now()}`,
    }
  }

  async trackShipment(): Promise<TrackingResult> {
    return {
      success: true,
      status: 'Contact support for tracking updates',
      events: [],
    }
  }

  async cancelShipment(): Promise<boolean> {
    return true
  }
}

// ============================================
// Factory
// ============================================

export function getShippingProvider(): ShipmentProvider {
  const email = process.env.SHIPROCKET_EMAIL
  const password = process.env.SHIPROCKET_PASSWORD

  if (email && password) {
    return new ShiprocketProvider()
  }

  return new ManualShippingProvider()
}
