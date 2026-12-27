export type OrderStatus =
  | 'pending'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid';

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
  /** Optional customer special instruction / kitchen note for this item. */
  note?: string;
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
  /** Independent payment lifecycle track ('unpaid' default → 'paid' after collection). */
  paymentStatus?: PaymentStatus;
  paymentMethod?: string;
  amountReceived?: number;
  changeDue?: number;
  paidAt?: number;
  /** Persisted monetary snapshot from public.orders (includes tax/service/discount). */
  subtotalAmount?: number;
  discountPercent?: number;
  discountAmount?: number;
  serviceChargeAmount?: number;
  taxAmount?: number;
  totalAmount?: number;
  createdAtMinutesAgo: number;
  /** Epoch ms creation time; used by the KDS for live elapsed timers. */
  createdAt?: number;
  /** Epoch ms completion/settlement time when available (from settled_at or updated_at). */
  completedAt?: number;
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
