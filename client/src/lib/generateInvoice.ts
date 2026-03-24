import type { Order } from "@shared/schema";

function esc(str: string | null | undefined): string {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fmtCents(cents: number | null | undefined): string {
  if (!cents) return "JD 0.00";
  return `JD ${(cents / 100).toFixed(2)}`;
}

interface OrderItem {
  name?: string;
  nameEn?: string;
  quantity?: number;
  price?: number;
}

export function generateInvoicePDF(order: Order) {
  const w = window.open("", "_blank");
  if (!w) return;

  const items: OrderItem[] = Array.isArray(order.items) ? (order.items as OrderItem[]) : [];

  const dateStr = order.date
    ? new Date(order.date).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })
    : new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

  const addressParts = [order.apartment, order.building, order.street, order.city, order.governorate].filter(Boolean);
  const addressLine = addressParts.map(esc).join(", ");

  const itemRows = items.length > 0
    ? items.map((item, i) => {
        const itemName = esc(item.nameEn ?? item.name ?? "Product");
        const qty = item.quantity ?? 1;
        const price = item.price ?? 0;
        const lineTotal = price * qty;
        return `
          <tr>
            <td>${i + 1}</td>
            <td>${itemName}</td>
            <td style="text-align:center">${qty}</td>
            <td style="text-align:right">${fmtCents(price)}</td>
            <td style="text-align:right">${fmtCents(lineTotal)}</td>
          </tr>`;
      }).join("")
    : `<tr><td colspan="5" style="text-align:center;color:#888;">No items recorded</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice #${order.id.slice(0, 8).toUpperCase()}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 13px;
      color: #222;
      background: #fff;
      padding: 48px 56px;
    }
    .top-bar {
      background: #8B1E2B;
      height: 6px;
      margin-bottom: 32px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 36px;
    }
    .company-name {
      font-size: 22px;
      font-weight: 700;
      color: #8B1E2B;
      letter-spacing: -0.5px;
    }
    .company-sub {
      font-size: 11px;
      color: #666;
      margin-top: 2px;
    }
    .invoice-title {
      text-align: right;
    }
    .invoice-title h1 {
      font-size: 30px;
      font-weight: 800;
      color: #8B1E2B;
      letter-spacing: 2px;
    }
    .invoice-title p {
      font-size: 12px;
      color: #555;
      margin-top: 4px;
    }

    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 36px;
    }
    .info-box h3 {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #8B1E2B;
      border-bottom: 2px solid #8B1E2B;
      padding-bottom: 5px;
      margin-bottom: 10px;
    }
    .info-box p {
      margin: 3px 0;
      line-height: 1.6;
    }
    .info-box .label {
      color: #888;
      font-size: 11px;
    }

    table.items {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    table.items thead tr {
      background: #8B1E2B;
      color: #fff;
    }
    table.items th {
      padding: 10px 12px;
      text-align: left;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    table.items td {
      padding: 10px 12px;
      border-bottom: 1px solid #eee;
      vertical-align: middle;
    }
    table.items tbody tr:last-child td { border-bottom: none; }
    table.items tbody tr:nth-child(even) td { background: #fafafa; }

    .totals {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 36px;
    }
    .totals table {
      min-width: 260px;
      border-collapse: collapse;
    }
    .totals td {
      padding: 6px 12px;
      font-size: 13px;
    }
    .totals td:first-child { color: #666; }
    .totals td:last-child { text-align: right; font-weight: 500; }
    .totals tr.discount td { color: #2e7d32; }
    .totals tr.grand-total {
      background: #8B1E2B;
      color: #fff;
    }
    .totals tr.grand-total td { font-size: 15px; font-weight: 700; }
    .totals tr.grand-total td:first-child { color: #fff; border-radius: 4px 0 0 4px; }
    .totals tr.grand-total td:last-child { border-radius: 0 4px 4px 0; }

    .divider { border: none; border-top: 1px solid #eee; margin: 24px 0; }

    .footer {
      text-align: center;
      font-size: 11px;
      color: #999;
      margin-top: 40px;
    }
    .footer strong { color: #8B1E2B; }

    .status-badge {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .status-pending   { background:#FEF9C3; color:#854D0E; }
    .status-processing{ background:#DBEAFE; color:#1E3A5F; }
    .status-completed { background:#DCFCE7; color:#14532D; }
    .status-cancelled { background:#FEE2E2; color:#7F1D1D; }

    @media print {
      body { padding: 20px 28px; }
      .top-bar { margin-bottom: 20px; }
    }
  </style>
</head>
<body>
  <div class="top-bar"></div>

  <div class="header">
    <div>
      <div class="company-name">Amman Pharmaceutical Industries</div>
      <div class="company-sub">API — ammanpharma.com</div>
      <div class="company-sub">P.O. Box 182, Amman 11512, Jordan</div>
      <div class="company-sub">Tel: +962 6 4023072 &nbsp;|&nbsp; BD@ammanpharma.com</div>
    </div>
    <div class="invoice-title">
      <h1>INVOICE</h1>
      <p><strong>Invoice #:</strong> ${esc(order.id.slice(0, 8).toUpperCase())}</p>
      <p><strong>Date:</strong> ${esc(dateStr)}</p>
      <p><strong>Status:</strong>
        <span class="status-badge status-${esc(order.status)}">${esc(order.status)}</span>
      </p>
      ${order.trackingNumber ? `<p><strong>Tracking:</strong> ${esc(order.trackingNumber)}</p>` : ""}
      ${order.paymentMethod ? `<p><strong>Payment:</strong> ${esc(order.paymentMethod.toUpperCase())}</p>` : ""}
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <h3>Bill To</h3>
      <p><strong>${esc(order.customerName)}</strong></p>
      ${order.customerEmail ? `<p>${esc(order.customerEmail)}</p>` : ""}
      ${order.customerPhone ? `<p>${esc(order.customerPhone)}</p>` : ""}
    </div>
    <div class="info-box">
      <h3>Ship To</h3>
      ${addressLine
        ? `<p>${addressLine}</p>`
        : `<p class="label">No address provided</p>`}
      ${order.deliveryMethod ? `<p><span class="label">Method: </span>${esc(order.deliveryMethod)}</p>` : ""}
      ${order.deliverySpeed ? `<p><span class="label">Speed: </span>${esc(order.deliverySpeed)}</p>` : ""}
      ${order.shippingNotes ? `<p><span class="label">Notes: </span>${esc(order.shippingNotes)}</p>` : ""}
    </div>
  </div>

  <table class="items">
    <thead>
      <tr>
        <th style="width:36px">#</th>
        <th>Product</th>
        <th style="width:60px;text-align:center">Qty</th>
        <th style="width:110px;text-align:right">Unit Price</th>
        <th style="width:110px;text-align:right">Total</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>

  <div class="totals">
    <table>
      ${(order.subtotal ?? 0) > 0 ? `<tr><td>Subtotal</td><td>${fmtCents(order.subtotal)}</td></tr>` : ""}
      ${(order.shippingFee ?? 0) > 0 ? `<tr><td>Shipping</td><td>${fmtCents(order.shippingFee)}</td></tr>` : ""}
      ${(order.tax ?? 0) > 0 ? `<tr><td>Tax (16%)</td><td>${fmtCents(order.tax)}</td></tr>` : ""}
      ${(order.discount ?? 0) > 0 ? `<tr class="discount"><td>Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}</td><td>- ${fmtCents(order.discount)}</td></tr>` : ""}
      <tr class="grand-total"><td>Total Due</td><td>${fmtCents(order.total)}</td></tr>
    </table>
  </div>

  <hr class="divider" />

  <div class="footer">
    <p>Thank you for your order with <strong>Amman Pharmaceutical Industries</strong>.</p>
    <p style="margin-top:4px">This is a computer-generated invoice. For inquiries: BD@ammanpharma.com | +962 6 4023072</p>
  </div>

  <script>window.onload = function() { window.print(); }</script>
</body>
</html>`;

  w.document.write(html);
  w.document.close();
}
