export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed';

export interface OrderItem {
  id: string;
  name: string;
  qty: number;
  pricePKR: number;
  priceAED: number;
  /** Native-currency unit price from DB when available. */
  price?: number;
  /** Unique cart/ticket line key (item id + portion + add-ons). Falls back to id. */
  lineKey?: string;
  selectedPortion?: string;
  /** pricePKR / priceAED on a line are the UNIT price incl. portion + add-ons. */
  selectedAddons?: string[];
}

export interface Order {
  id: string;
  /** Underlying PostgreSQL UUID when persisted. */
  dbId?: string;
  table: string;
  orderType: 'Dine-In' | 'Takeaway' | 'Delivery';
  customerName: string;
  customerPhone?: string;
  deliveryAddress?: string;
  status: OrderStatus;
  createdAtMinutesAgo: number;
  /** Epoch ms creation time; used by the KDS for live elapsed timers. */
  createdAt?: number;
  notes: string;
  items: OrderItem[];
}

export interface CartTotals {
  subtotal: number;
  serviceCharge: number;
  tax: number;
  total: number;
  count: number;
}
