import { Order, OrderItem, extractOrderWaiter } from '@/features/orders';
import { CurrencyCode, TenantConfig } from '@/features/tenants';
import { PosBillSummary, SettledReceiptOrder } from './types';

export const PKT_TIME_ZONE = 'Asia/Karachi';

/**
 * Parses an ISO/SQL timestamp string, epoch ms, or Date strictly in UTC.
 * Naive strings without a timezone designator (e.g. "2026-12-26T03:00:00" or
 * "2026-12-26 03:00:00") are treated as UTC rather than client-local time.
 */
export function parseUtcTimestamp(input: string | number | Date | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') {
    return Number.isFinite(input) ? input : null;
  }
  if (input instanceof Date) {
    const ms = input.getTime();
    return Number.isNaN(ms) ? null : ms;
  }

  const trimmed = input.trim();
  if (!trimmed) return null;

  // Normalize SQL space separator ("YYYY-MM-DD HH:mm:ss...") to ISO "T"
  let normalized = trimmed.replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/, '$1T$2');

  // Normalize short numeric offsets like "+00" or "-05" to "+00:00" / "-05:00"
  normalized = normalized.replace(/([+-]\d{2})$/, '$1:00');

  // If timestamp has date+time and no trailing timezone designator, assume UTC
  const hasDateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(normalized);
  const hasTimezone = /(?:Z|z|[+-]\d{2}:?\d{2})$/.test(normalized);
  if (hasDateTime && !hasTimezone) {
    normalized = `${normalized}Z`;
  }

  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? null : parsed;
}

const PKT_DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: PKT_TIME_ZONE,
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const PKT_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: PKT_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/** Formats a timestamp in explicit Asia/Karachi (PKT), e.g. "Dec 26, 08:40 AM". */
export function formatPktDateTime(input: string | number | Date): string {
  const ms = parseUtcTimestamp(input);
  if (ms === null) return '';
  return PKT_DATE_TIME_FORMATTER.format(new Date(ms));
}

/** Formats a time in explicit Asia/Karachi (PKT), e.g. "8:40 AM". */
export function formatPktTime(input: string | number | Date): string {
  const ms = parseUtcTimestamp(input);
  if (ms === null) return '';
  return PKT_TIME_FORMATTER.format(new Date(ms));
}

export interface PrepTimerStatus {
  label: string;
  remainingMins: number;
  isDelayed: boolean;
  isWarning: boolean;
  progressPct: number;
}

/**
 * Formats prep-time countdown cleanly:
 * - On time: "X Mins"
 * - Under 60 min overdue: "Overdue Xm"
 * - 60+ min overdue: "Overdue Xh Ym"
 * Progress bar width is clamped to [0, 100], pinned at 100% when overdue.
 */
export function formatPrepTimerStatus(elapsedMins: number, targetMins = 20): PrepTimerStatus {
  const safeTarget = Math.max(1, targetMins);
  const safeElapsed = Math.max(0, Math.floor(Number.isFinite(elapsedMins) ? elapsedMins : 0));
  const remainingMins = safeTarget - safeElapsed;

  if (remainingMins < 0) {
    const overdueMins = Math.abs(remainingMins);
    const label =
      overdueMins < 60
        ? `Overdue ${overdueMins}m`
        : `Overdue ${Math.floor(overdueMins / 60)}h ${overdueMins % 60}m`;
    return {
      label,
      remainingMins,
      isDelayed: true,
      isWarning: false,
      progressPct: 100,
    };
  }

  return {
    label: `${remainingMins} Mins`,
    remainingMins,
    isDelayed: false,
    isWarning: remainingMins <= 5,
    progressPct: Math.min(100, Math.max(0, Math.round((safeElapsed / safeTarget) * 100))),
  };
}

/**
 * Maps UI payment methods to the existing `public.order_payments` CHECK constraint values
 * (`'Cash' | 'Card' | 'JazzCash / QR' | 'Other'`).
 */
export function toDbOrderPaymentMethod(
  method: string
): 'Cash' | 'Card' | 'JazzCash / QR' | 'Other' {
  if (method === 'Cash') return 'Cash';
  if (method === 'Card') return 'Card';
  if (method === 'JazzCash / Easypaisa' || method === 'JazzCash / QR') {
    return 'JazzCash / QR';
  }
  return 'Other';
}

/**
 * Returns smart Pakistani quick-cash buttons for a payable total:
 * always includes exact total, plus the next rounded 500 / 1,000 / 5,000 notes above total.
 */
export function getQuickCashAmounts(total: number): number[] {
  const safeTotal = Math.max(0, Math.round(Number(total) || 0));
  if (safeTotal === 0) return [0];
  const candidates = [
    safeTotal,
    Math.ceil((safeTotal + 1) / 500) * 500,
    Math.ceil((safeTotal + 1) / 1000) * 1000,
    Math.ceil((safeTotal + 1) / 5000) * 5000,
  ];
  const unique: number[] = [];
  for (const val of candidates) {
    if (val >= safeTotal && !unique.includes(val)) unique.push(val);
  }
  return unique.slice(0, 4);
}

export interface CashChangeResult {
  isSufficient: boolean;
  changeDue: number;
  shortAmount: number;
}

/** Calculates cash change (baqaya) or shortage against the payable total. */
export function calculateCashChange(total: number, received: number): CashChangeResult {
  const safeTotal = Math.max(0, Math.round(Number(total) || 0));
  const safeReceived = Math.max(0, Math.round(Number(received) || 0));
  if (safeReceived >= safeTotal) {
    return {
      isSufficient: true,
      changeDue: safeReceived - safeTotal,
      shortAmount: 0,
    };
  }
  return {
    isSufficient: false,
    changeDue: 0,
    shortAmount: safeTotal - safeReceived,
  };
}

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
  if (!order || !order.items || order.items.length === 0) {
    return { subtotal: 0, discount: 0, serviceCharge: 0, tax: 0, grandTotal: 0 };
  }
  const safeDiscountPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  const safeServiceRate = Math.max(0, Number(serviceRate) || 0);

  const subtotal = Math.round(
    order.items.reduce((sum, i) => {
      const qty = Math.max(0, Number(i.qty) || 0);
      const unit = Math.max(0, Number(getItemPrice(i)) || 0);
      return sum + unit * qty;
    }, 0)
  );
  const discount = Math.round((subtotal * safeDiscountPct) / 100);
  const taxable = Math.max(0, subtotal - discount);
  const serviceCharge = Math.round((taxable * safeServiceRate) / 100);
  const tax = applyTax ? Math.round((taxable * safeTaxRate) / 100) : 0;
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
  extras: {
    discountPercent?: number;
    paymentMethod?: string;
    paymentStatus?: 'unpaid' | 'paid';
    amountReceived?: number;
    changeDue?: number;
  } = {}
): string {
  const waiterName = extractOrderWaiter(orderObj.notes);
  const resolvedPaid =
    extras.paymentStatus === 'paid' || orderObj.paymentStatus === 'paid';
  const resolvedMethod = extras.paymentMethod || orderObj.paymentMethod;
  const resolvedReceived = extras.amountReceived ?? orderObj.amountReceived;
  const resolvedChange = extras.changeDue ?? orderObj.changeDue;

  const lines = [
    `*${tenant.name.toUpperCase()}*`,
    tenant.city,
    orderObj.table
      ? `Receipt: ${orderObj.id} | ${orderObj.table}`
      : `Receipt: ${orderObj.id} | ${orderObj.orderType}`,
    waiterName ? `Waiter: ${waiterName}` : null,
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
    `Payment Status: ${resolvedPaid ? 'PAID' : 'UNPAID'}`,
    resolvedMethod ? `Method: ${resolvedMethod}` : null,
    resolvedPaid &&
    resolvedMethod === 'Cash' &&
    resolvedReceived !== undefined &&
    resolvedReceived > 0
      ? `Cash Received: ${formatMoney(resolvedReceived)}`
      : null,
    resolvedPaid &&
    resolvedMethod === 'Cash' &&
    resolvedChange !== undefined &&
    resolvedChange >= 0 &&
    resolvedReceived !== undefined &&
    resolvedReceived > 0
      ? `Change / Baqaya: ${formatMoney(resolvedChange)}`
      : null,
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
<p>Receipt: ${esc(r.id)}</p><p>${r.table ? `${esc(r.table)} &middot; ` : ''}${esc(r.orderType)}</p>
<p>${esc(r.settledDate)} ${esc(r.settledAt)}</p><p>Guest: ${esc(r.customerName)}</p>
${extractOrderWaiter(r.notes) ? `<p>Waiter: ${esc(extractOrderWaiter(r.notes))}</p>` : ''}
<div class="sep"></div>${items}<div class="sep"></div>
${row('Subtotal', formatMoney(r.subtotal))}
${r.discount > 0 ? row(`Discount (${r.discountPercent}%)`, `-${formatMoney(r.discount)}`) : ''}
${r.serviceCharge > 0 ? row(`Service (${tenant.serviceChargeRate}%)`, formatMoney(r.serviceCharge)) : ''}
${r.tax > 0 ? row(`Tax (${tenant.taxRate}%)`, formatMoney(r.tax)) : ''}
<div class="sep"></div>
<div class="row b big"><span>TOTAL</span><span>${esc(formatMoney(r.grandTotal))}</span></div>
<p>Payment Status: ${r.paymentStatus === 'paid' || !r.isPreview ? 'PAID' : 'UNPAID'}</p>
<p>Method: ${esc(r.paymentMethod)}</p>
${
  (r.paymentStatus === 'paid' || !r.isPreview) &&
  r.paymentMethod === 'Cash' &&
  r.amountReceived !== undefined &&
  r.amountReceived > 0
    ? `${row('Cash Received', formatMoney(r.amountReceived))}${row(
        'Change / Baqaya',
        formatMoney(r.changeDue ?? Math.max(0, r.amountReceived - r.grandTotal))
      )}`
    : ''
}
<div class="sep"></div>
<div class="c"><p>Thank you for dining with us!</p><p>Powered by Karobar Jadeed</p><p>www.karobar-jadeed.com</p></div>
</body></html>`;
}

/**
 * Returns true when an order exists only in the local POS cart and has not yet
 * been explicitly submitted to Supabase / Kitchen.
 */
export function isLocalDraftOrder(order: Pick<Order, 'dbId'> | null | undefined): boolean {
  return Boolean(order && !order.dbId);
}

/**
 * Counts how many rendered cart item cards extend below the scroll container's
 * visible bottom edge (using actual DOM rects rather than a fixed row-height guess).
 */
export function countHiddenCartItemsBelowFold(
  containerBottom: number,
  itemRects: Array<{ top: number; bottom: number }>,
  thresholdPx = 12
): number {
  let count = 0;
  for (const rect of itemRects) {
    if (rect.bottom > containerBottom + thresholdPx) {
      count += 1;
    }
  }
  return count;
}
