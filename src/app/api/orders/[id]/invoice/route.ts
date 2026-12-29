import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { getSetting } from '@/lib/services'
import { generateInvoiceNumber, formatDate, formatPrice } from '@/lib/utils'

function escapeHtml(value: string | null | undefined): string {
  if (!value) return ''
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSession()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const { id } = await context.params
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  })

  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'STAFF'
  if (!isAdmin && order.userId !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let invoiceNumber = order.invoiceNumber
  if (!invoiceNumber) {
    invoiceNumber = generateInvoiceNumber()
    await prisma.order.update({
      where: { id: order.id },
      data: { invoiceNumber, invoiceGenerated: true },
    })
  }

  const [sellerName, sellerGstin, sellerAddress, sellerState] = await Promise.all([
    getSetting('seller_name'),
    getSetting('seller_gstin'),
    getSetting('seller_address'),
    getSetting('seller_state'),
  ])

  const isIntraState =
    Boolean(sellerState) &&
    order.shippingState.toLowerCase() === sellerState!.toLowerCase()
  const totalTax = Number(order.taxAmount)

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice ${escapeHtml(invoiceNumber)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1F1B16; max-width: 820px; margin: 24px auto; padding: 24px; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #4A3F2B; padding-bottom: 16px; margin-bottom: 20px; }
    .title { font-size: 22px; font-weight: bold; color: #4A3F2B; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
    th, td { border: 1px solid #E6DCCA; padding: 8px 10px; text-align: left; }
    th { background: #FFF9EC; }
    .right { text-align: right; }
    .totals { max-width: 320px; margin-left: auto; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .grand { font-weight: bold; font-size: 15px; border-top: 2px solid #1F1B16; padding-top: 8px !important; margin-top: 6px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 16px;">
    <button onclick="window.print()" style="padding: 8px 16px; background: #4A3F2B; color: #FFF9EC; border: none; border-radius: 6px; cursor: pointer;">Print / Save as PDF</button>
  </div>
  <div class="header">
    <div>
      <div class="title">${escapeHtml(sellerName || 'Shriyam Ayurvedic')}</div>
      <div style="font-size:12px; color:#555; margin-top:4px;">
        ${escapeHtml(sellerAddress || '[Configure Seller Address in Admin Settings]')}<br/>
        GSTIN: ${escapeHtml(sellerGstin || '[Configure GSTIN in Admin Settings]')}
      </div>
    </div>
    <div style="text-align:right; font-size:13px;">
      <strong>TAX INVOICE</strong><br/>
      Invoice #: ${escapeHtml(invoiceNumber)}<br/>
      Order #: ${escapeHtml(order.orderNumber)}<br/>
      Date: ${escapeHtml(formatDate(order.createdAt))}
    </div>
  </div>
  <div class="grid">
    <div>
      <strong>Billed &amp; Shipped To:</strong><br/>
      ${escapeHtml(order.shippingName)}<br/>
      ${escapeHtml(order.shippingLine1)}${order.shippingLine2 ? ', ' + escapeHtml(order.shippingLine2) : ''}<br/>
      ${escapeHtml(order.shippingCity)}, ${escapeHtml(order.shippingState)} - ${escapeHtml(order.shippingPincode)}<br/>
      Phone: ${escapeHtml(order.shippingPhone)}
    </div>
    <div style="text-align:right;">
      <strong>Payment Method:</strong> ${escapeHtml(order.paymentMethod)}<br/>
      <strong>Payment Status:</strong> ${escapeHtml(order.paymentStatus)}<br/>
      <strong>Place of Supply:</strong> ${escapeHtml(order.shippingState)}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th>HSN</th>
        <th class="right">Qty</th>
        <th class="right">Unit Price</th>
        <th class="right">Tax %</th>
        <th class="right">${isIntraState ? 'CGST + SGST' : 'IGST'}</th>
        <th class="right">Total</th>
      </tr>
    </thead>
    <tbody>
      ${order.items
        .map(
          item => `<tr>
            <td>${escapeHtml(item.productName)}${item.variantName ? ` (${escapeHtml(item.variantName)})` : ''}</td>
            <td>${escapeHtml(item.hsnCode || '—')}</td>
            <td class="right">${item.quantity}</td>
            <td class="right">${escapeHtml(formatPrice(Number(item.price)))}</td>
            <td class="right">${item.taxRate ? `${Number(item.taxRate)}%` : '—'}</td>
            <td class="right">${escapeHtml(formatPrice(Number(item.taxAmount)))}</td>
            <td class="right">${escapeHtml(formatPrice(Number(item.total)))}</td>
          </tr>`
        )
        .join('')}
    </tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${escapeHtml(formatPrice(Number(order.subtotal)))}</span></div>
    ${Number(order.discount) > 0 ? `<div><span>Discount</span><span>-${escapeHtml(formatPrice(Number(order.discount)))}</span></div>` : ''}
    <div><span>Shipping</span><span>${escapeHtml(formatPrice(Number(order.shippingCharge)))}</span></div>
    ${
      isIntraState && totalTax > 0
        ? `<div><span>CGST</span><span>${escapeHtml(formatPrice(Math.round((totalTax / 2) * 100) / 100))}</span></div>
           <div><span>SGST</span><span>${escapeHtml(formatPrice(Math.round((totalTax - Math.round((totalTax / 2) * 100) / 100) * 100) / 100))}</span></div>`
        : `<div><span>IGST / Tax</span><span>${escapeHtml(formatPrice(totalTax))}</span></div>`
    }
    <div class="grand"><span>Grand Total</span><span>${escapeHtml(formatPrice(Number(order.totalAmount)))}</span></div>
  </div>
</body>
</html>`

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
