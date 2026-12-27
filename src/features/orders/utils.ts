import type { MenuItem, MenuPortion, MenuAddon } from '@/features/menu/types';
import type { Order, OrderItem } from './types';

export interface BuildLineOptions {
  portion?: MenuPortion;
  addons?: MenuAddon[];
  qty?: number;
  note?: string;
}

/** Stable key for a ticket/cart line: item id + portion + sorted add-ons (+ optional note). */
export function buildLineKey(
  itemId: string,
  portion?: string,
  addons: string[] = [],
  note?: string
): string {
  const cleanNote = note?.trim() || '';
  const base = [itemId, portion ?? '', [...addons].sort().join('+')].join('|');
  return cleanNote ? `${base}|${cleanNote}` : base;
}

/**
 * Builds an order line. pricePKR / priceAED hold the UNIT price including the
 * chosen portion and add-ons, so every consumer can keep using getItemPrice().
 */
export function buildOrderLine(item: MenuItem, options: BuildLineOptions = {}): OrderItem {
  const { portion, addons = [], qty = 1, note } = options;
  const addonLabels = addons.map((a) => a.label);
  const cleanNote = note?.trim() || undefined;
  return {
    id: item.id,
    lineKey: buildLineKey(item.id, portion?.label, addonLabels, cleanNote),
    name: item.name,
    qty,
    pricePKR: (portion ? portion.pricePKR : item.pricePKR) + addons.reduce((s, a) => s + a.pricePKR, 0),
    priceAED: (portion ? portion.priceAED : item.priceAED) + addons.reduce((s, a) => s + a.priceAED, 0),
    selectedPortion: portion?.label,
    selectedAddons: addonLabels.length > 0 ? addonLabels : undefined,
    note: cleanNote,
  };
}

/** Adds a line to a list, merging quantities when the lineKey already exists. */
export function mergeOrderLine(items: OrderItem[], line: OrderItem): OrderItem[] {
  const key = line.lineKey ?? line.id;
  if (items.some((i) => (i.lineKey ?? i.id) === key)) {
    return items.map((i) => ((i.lineKey ?? i.id) === key ? { ...i, qty: i.qty + line.qty } : i));
  }
  return [...items, line];
}

/** Whole minutes since an order was created (falls back to the seeded value before mount). */
export function getOrderAgeMinutes(order: Order, now: number | null): number {
  if (now === null || order.createdAt === undefined) return order.createdAtMinutesAgo;
  return Math.max(0, Math.floor((now - order.createdAt) / 60000));
}

/**
 * Returns the authoritative order grand total:
 * - Prefers persisted DB total_amount (includes tax, service charge & discount).
 * - Falls back to computing subtotal + service + tax when total_amount is missing/0.
 */
export function getOrderGrandTotal(
  order: Pick<
    Order,
    'items' | 'totalAmount' | 'subtotalAmount' | 'discountAmount' | 'serviceChargeAmount' | 'taxAmount'
  >,
  getItemPrice: (item: OrderItem) => number,
  fallbackTaxRate = 0,
  fallbackServiceRate = 0
): number {
  if (
    typeof order.totalAmount === 'number' &&
    Number.isFinite(order.totalAmount) &&
    order.totalAmount > 0
  ) {
    return Math.round(order.totalAmount);
  }
  const subtotal = Math.round(
    order.items.reduce((sum, i) => sum + getItemPrice(i) * i.qty, 0)
  );
  const discount =
    typeof order.discountAmount === 'number' && Number.isFinite(order.discountAmount)
      ? Math.round(order.discountAmount)
      : 0;
  const taxable = Math.max(0, subtotal - discount);
  const serviceCharge =
    typeof order.serviceChargeAmount === 'number' &&
    Number.isFinite(order.serviceChargeAmount)
      ? Math.round(order.serviceChargeAmount)
      : Math.round((taxable * Math.max(0, fallbackServiceRate)) / 100);
  const tax =
    typeof order.taxAmount === 'number' && Number.isFinite(order.taxAmount)
      ? Math.round(order.taxAmount)
      : Math.round((taxable * Math.max(0, fallbackTaxRate)) / 100);
  return Math.max(0, taxable + serviceCharge + tax);
}

/**
 * Returns the next status when Kitchen clicks "Mark Done":
 * - Dine-In: 'completed' (served directly to table)
 * - Delivery / Takeaway: 'ready' (Ready for Dispatch / Ready for Pickup)
 */
export function getKitchenDoneNextStatus(
  orderType?: Order['orderType']
): 'completed' | 'ready' {
  if (orderType === 'Delivery' || orderType === 'Takeaway') {
    return 'ready';
  }
  return 'completed';
}

/**
 * Formats completed KDS order duration cleanly:
 * - Delivery / Takeaway: "Ready in Xm" / "Ready in Xh Ym" (fallback "Ready")
 * - Dine-In: "Served in Xm" / "Served in Xh Ym" (fallback "Completed")
 */
export function formatCompletedDurationCopy(
  createdAt?: number,
  completedAt?: number,
  orderType?: Order['orderType']
): string {
  const isOffPremise = orderType === 'Delivery' || orderType === 'Takeaway';
  const fallbackLabel = isOffPremise ? 'Ready' : 'Completed';
  const verb = isOffPremise ? 'Ready in' : 'Served in';
  if (
    typeof createdAt !== 'number' ||
    typeof completedAt !== 'number' ||
    !Number.isFinite(createdAt) ||
    !Number.isFinite(completedAt) ||
    completedAt <= createdAt
  ) {
    return fallbackLabel;
  }
  const durationMins = Math.floor((completedAt - createdAt) / 60000);
  if (durationMins <= 0) return fallbackLabel;
  if (durationMins < 60) return `${verb} ${durationMins}m`;
  return `${verb} ${Math.floor(durationMins / 60)}h ${durationMins % 60}m`;
}

/** Parse numeric suffix from an order code such as "ORD-1052" -> 1052. */
export function extractOrderCodeNumber(code: string): number {
  const n = parseInt(code.replace(/\D/g, ''), 10);
  return Number.isNaN(n) ? 0 : n;
}

/** Increment an order code such as "ORD-1052" -> "ORD-1053". */
export function incrementOrderCode(code: string): string {
  const next = Math.max(1041, extractOrderCodeNumber(code) + 1);
  return `ORD-${next}`;
}

/** Next sequential ticket id from raw order code strings (with optional minimum floor). */
export function nextOrderCodeFromList(codes: string[], minFloor = 1040): string {
  const max = codes.reduce((m, code) => {
    const n = extractOrderCodeNumber(code);
    return n > m ? n : m;
  }, minFloor);
  return `ORD-${max + 1}`;
}

/** Next sequential ticket id, derived from the highest existing number. */
export function nextOrderId(orders: Order[], minFloor = 1040): string {
  return nextOrderCodeFromList(
    orders.map((o) => o.id),
    minFloor
  );
}

/**
 * Formats long legacy timestamp order codes (e.g. ORD-261227175705-949)
 * into a compact display label (ORD-949) so card headers never truncate.
 * Short codes like ORD-1042 are returned unchanged (without leading #).
 */
export function formatOrderCode(code?: string | null): string {
  const raw = (code || '').trim().replace(/^#/, '');
  if (!raw) return 'ORD';
  const legacyMatch = raw.match(/^ORD-\d{10,}-(\d{2,4})$/i);
  if (legacyMatch) return `ORD-${legacyMatch[1]}`;
  if (raw.length > 14) {
    const digits = raw.replace(/\D/g, '');
    if (digits.length >= 4) return `ORD-${digits.slice(-4)}`;
  }
  return raw;
}

/**
 * Returns a real dining table label only when an actual table is assigned
 * (never returns synthetic labels like "Online Delivery", "Online Pickup",
 * "Takeaway", "Delivery", or "Counter").
 */
export function getRealTableLabel(
  table?: string | null,
  orderType?: Order['orderType']
): string {
  if (orderType === 'Delivery' || orderType === 'Takeaway') return '';
  const trimmed = (table || '').trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('takeaway') ||
    lower.includes('delivery') ||
    lower.includes('pickup') ||
    lower.includes('online') ||
    lower === 'counter'
  ) {
    return '';
  }
  return trimmed;
}

/**
 * Returns a clean, untruncated order-type label for cards & KDS headers.
 * Only appends a table label for Dine-In orders with a real assigned table.
 */
export function formatCleanOrderTypeLabel(
  order: Pick<Order, 'orderType' | 'table'>,
  options?: { compact?: boolean }
): string {
  if (order.orderType === 'Delivery') {
    return options?.compact ? 'Delivery' : 'Online Delivery';
  }
  if (order.orderType === 'Takeaway') {
    return options?.compact ? 'Pickup' : 'Self Pickup';
  }
  const realTable = getRealTableLabel(order.table, order.orderType);
  return realTable ? `Dine In · ${realTable}` : 'Dine In';
}

const WAITER_NOTE_REGEX = /(?:^|\|)\s*Waiter:\s*([^|]+?)(?=\s*\||$)/i;
const RIDER_NOTE_REGEX = /(?:^|\|)\s*Rider:\s*([^|]+?)(?=\s*\||$)/i;

/** Extract rider name persisted inside order notes (`Rider: <name>`). */
export function extractOrderRider(notes?: string | null): string {
  if (!notes) return '';
  const match = notes.match(RIDER_NOTE_REGEX);
  return match ? match[1].trim() : '';
}

/** Upsert or remove `Rider: <name>` segment inside order notes without losing other notes. */
export function withOrderRider(notes: string | null | undefined, riderName: string): string {
  const cleaned = (notes || '')
    .split('|')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !/^Rider:/i.test(part));
  const trimmedRider = riderName.trim();
  if (trimmedRider) {
    cleaned.push(`Rider: ${trimmedRider}`);
  }
  return cleaned.join(' | ');
}

/** Extract waiter name persisted inside order notes (`Waiter: <name>`). */
export function extractOrderWaiter(notes?: string | null): string {
  if (!notes) return '';
  const match = notes.match(WAITER_NOTE_REGEX);
  return match ? match[1].trim() : '';
}

/** Upsert or remove `Waiter: <name>` segment inside order notes without losing other notes. */
export function withOrderWaiter(notes: string | null | undefined, waiterName: string): string {
  const cleaned = (notes || '')
    .split('|')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !/^Waiter:/i.test(part));
  const trimmedWaiter = waiterName.trim();
  if (trimmedWaiter) {
    cleaned.push(`Waiter: ${trimmedWaiter}`);
  }
  return cleaned.join(' | ');
}
