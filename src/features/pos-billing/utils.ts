import { Order, OrderItem } from '@/features/orders';
import { CurrencyCode, TenantConfig } from '@/features/tenants';
import { PosBillSummary, SettledReceiptOrder } from './types';

/**
 * Bill maths (all rounded to whole currency units, matching the QR cart):
 *   discount = subtotal x discount%
 *   taxable  = subtotal - discount
 *   service  = taxable x service%     (only when applied)
 *   tax      = taxable x tax%         (only when applied)
 *   total    = taxable + service + tax
 */
export function calculatePosBillSummary(
  order: Order | null,
  discountPercent: number,
  applyTax: boolean,
  taxRate: number,
  getItemPrice: (item: OrderItem) => number,
  serviceRate = 0
): PosBillSummary {
  if (!order) {
    return { subtotal: 0, discount: 0, serviceCharge: 0, tax: 0, grandTotal: 0 };
  }
  const subtotal = order.items.reduce((sum, i) => sum + getItemPrice(i) * i.qty, 0);
  const discount = Math.round((subtotal * discountPercent) / 100);
  const taxable = Math.max(0, subtotal - discount);
  const serviceCharge = Math.round((taxable * serviceRate) / 100);
  const tax = applyTax ? Math.round((taxable * taxRate) / 100) : 0;
  const grandTotal = taxable + serviceCharge + tax;
  return { subtotal, discount, serviceCharge, tax, grandTotal };
}

/** "Half • + Garlic Naan, Raita" style description of a line's options. */
export function describeLineOptions(item: OrderItem): string {
  return [item.selectedPortion, ...(item.selectedAddons ?? []).map((a) => `+ ${a}`)]
    .filter(Boolean)
    .join(' • ');
}

const DIAL_CODES: Record<CurrencyCode, string> = {
  PKR: '92',
  AED: '971',
  GBP: '44',
  USD: '1',
};

/** Normalises a typed phone number into wa.me digits (local leading 0 -> country code). */
export function normalizeWhatsAppNumber(raw: string, currency: CurrencyCode): string {
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = DIAL_CODES[currency] + digits.slice(1);
  return digits;
}

export function buildWhatsAppUrl(phoneDigits: string, encodedText: string): string {
  return `https://wa.me/${phoneDigits}?text=${encodedText}`;
}

interface ReceiptLike extends Order, PosBillSummary {
  discountPercent?: number;
}

export function getWhatsAppBillText(
  tenant: TenantConfig,
  orderObj: Order,
  summaryObj: PosBillSummary,
  getItemPrice: (item: OrderItem) => number,
  formatMoney: (amount: number) => string,
  extras: { discountPercent?: number; paymentMethod?: string } = {}
): string {
  const lines = [
    `*${tenant.name.toUpperCase()}*`,
    tenant.city,
    `Receipt: ${orderObj.id} | ${orderObj.table}`,
    `----------------------------`,
    ...orderObj.items.flatMap((i) => {
      const opts = describeLineOptions(i);
      return [
        `${i.qty}x ${i.name} - ${formatMoney(getItemPrice(i) * i.qty)}`,
        opts ? `    _${opts}_` : null,
      ];
    }),
    `----------------------------`,
    `Subtotal: ${formatMoney(summaryObj.subtotal)}`,
    summaryObj.discount > 0
      ? `Discount${extras.discountPercent ? ` (${extras.discountPercent}%)` : ''}: -${formatMoney(summaryObj.discount)}`
      : null,
    summaryObj.serviceCharge > 0
      ? `Service Charge (${tenant.serviceChargeRate}%): ${formatMoney(summaryObj.serviceCharge)}`
      : null,
    summaryObj.tax > 0 ? `Tax (${tenant.taxRate}%): ${formatMoney(summaryObj.tax)}` : null,
    `*TOTAL: ${formatMoney(summaryObj.grandTotal)}*`,
    extras.paymentMethod ? `Paid via ${extras.paymentMethod}` : null,
    ``,
    `Thank you for dining with us!`,
    `_Powered by Karobar Jadeed (www.karobar-jadeed.com)_`,
  ].filter((l): l is string => l !== null);

  return encodeURIComponent(lines.join('\n'));
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Self-contained 80mm thermal receipt document (printed through a hidden iframe). */
export function buildThermalReceiptHtml(
  tenant: TenantConfig,
  r: SettledReceiptOrder & ReceiptLike,
  getItemPrice: (item: OrderItem) => number,
  formatMoney: (amount: number) => string
): string {
  const row = (l: string, v: string, bold = false) =>
    `<div class="row${bold ? ' b' : ''}"><span>${esc(l)}</span><span>${esc(v)}</span></div>`;
  const items = r.items
    .map((i) => {
      const opts = describeLineOptions(i);
      return `<div class="row"><span>${i.qty} x ${esc(i.name)}</span><span>${esc(
        formatMoney(getItemPrice(i) * i.qty)
      )}</span></div>${opts ? `<div class="opt">${esc(opts)}</div>` : ''}`;
    })
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${esc(r.id)}</title>
<style>
@page { size: 80mm auto; margin: 3mm; }
* { box-sizing: border-box; }
body { width: 74mm; margin: 0 auto; font-family: 'Courier New', monospace; font-size: 12px; color: #000; }
.c { text-align: center; } .b { font-weight: bold; }
.row { display: flex; justify-content: space-between; gap: 8px; margin: 2px 0; }
.opt { margin: 0 0 3px 10px; font-size: 10px; color: #333; }
.sep { border-top: 1px dashed #000; margin: 6px 0; }
h1 { font-size: 15px; margin: 0; } p { margin: 1px 0; }
.big { font-size: 14px; }
</style></head><body>
<div class="c"><h1>${esc(tenant.name)}</h1><p>${esc(tenant.city)}</p><p>WhatsApp: ${esc(tenant.whatsapp)}</p></div>
<div class="sep"></div>
<p>Receipt: ${esc(r.id)}</p><p>${esc(r.table)} &middot; ${esc(r.orderType)}</p>
<p>${esc(r.settledDate)} ${esc(r.settledAt)}</p><p>Guest: ${esc(r.customerName)}</p>
<div class="sep"></div>${items}<div class="sep"></div>
${row('Subtotal', formatMoney(r.subtotal))}
${r.discount > 0 ? row(`Discount (${r.discountPercent}%)`, `-${formatMoney(r.discount)}`) : ''}
${r.serviceCharge > 0 ? row(`Service (${tenant.serviceChargeRate}%)`, formatMoney(r.serviceCharge)) : ''}
${r.tax > 0 ? row(`Tax (${tenant.taxRate}%)`, formatMoney(r.tax)) : ''}
<div class="sep"></div>
<div class="row b big"><span>TOTAL</span><span>${esc(formatMoney(r.grandTotal))}</span></div>
<p>Paid via ${esc(r.paymentMethod)}</p>
<div class="sep"></div>
<div class="c"><p>Thank you for dining with us!</p><p>Powered by Karobar Jadeed</p><p>www.karobar-jadeed.com</p></div>
</body></html>`;
}
