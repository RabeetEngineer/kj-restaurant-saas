import type { MenuItem, MenuPortion, MenuAddon } from '@/features/menu/types';
import type { Order, OrderItem } from './types';

export interface BuildLineOptions {
  portion?: MenuPortion;
  addons?: MenuAddon[];
  qty?: number;
}

/** Stable key for a ticket/cart line: item id + portion + sorted add-ons. */
export function buildLineKey(itemId: string, portion?: string, addons: string[] = []): string {
  return [itemId, portion ?? '', [...addons].sort().join('+')].join('|');
}

/**
 * Builds an order line. pricePKR / priceAED hold the UNIT price including the
 * chosen portion and add-ons, so every consumer can keep using getItemPrice().
 */
export function buildOrderLine(item: MenuItem, options: BuildLineOptions = {}): OrderItem {
  const { portion, addons = [], qty = 1 } = options;
  const addonLabels = addons.map((a) => a.label);
  return {
    id: item.id,
    lineKey: buildLineKey(item.id, portion?.label, addonLabels),
    name: item.name,
    qty,
    pricePKR: (portion ? portion.pricePKR : item.pricePKR) + addons.reduce((s, a) => s + a.pricePKR, 0),
    priceAED: (portion ? portion.priceAED : item.priceAED) + addons.reduce((s, a) => s + a.priceAED, 0),
    selectedPortion: portion?.label,
    selectedAddons: addonLabels.length > 0 ? addonLabels : undefined,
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

/** Next sequential ticket id, derived from the highest existing number. */
export function nextOrderId(orders: Order[]): string {
  const max = orders.reduce((m, o) => {
    const n = parseInt(o.id.replace(/\D/g, ''), 10);
    return Number.isNaN(n) ? m : Math.max(m, n);
  }, 1040);
  return `ORD-${max + 1}`;
}
