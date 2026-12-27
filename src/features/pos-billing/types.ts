import { Order, PaymentStatus } from '@/features/orders';

export type PaymentMethod =
  | 'Cash'
  | 'Card'
  | 'JazzCash / Easypaisa'
  | 'Bank'
  | 'JazzCash / QR';
export type PosOrderType = 'Dine-In' | 'Takeaway' | 'Delivery';
export type PosViewTab = 'terminal' | 'tables';

export interface PosCustomer {
  name: string;
  phone?: string;
  address?: string;
}

export interface PosBillSummary {
  subtotal: number;
  discount: number;
  serviceCharge: number;
  tax: number;
  grandTotal: number;
}

export interface PaymentCollectionResult {
  method: PaymentMethod;
  amountReceived: number;
  changeDue: number;
}

export interface SettledReceiptOrder extends Order, PosBillSummary {
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  amountReceived?: number;
  changeDue?: number;
  /** Human readable settlement time, e.g. "10:42 AM". */
  settledAt: string;
  /** Human readable settlement date, e.g. "16 Nov 2026". */
  settledDate: string;
  discountPercent: number;
  taxApplied: boolean;
  serviceApplied: boolean;
  /** True when opened from "Print" on an unpaid/active order rather than after settling. */
  isPreview?: boolean;
}

export interface HeldOrder {
  id: string;
  orderId: string;
  label: string;
  table: string;
  orderType: PosOrderType;
  customerName: string;
  customerPhone?: string;
  deliveryAddress?: string;
  waiter: string;
  notes: string;
  items: Order['items'];
  discountPercent: number;
  applyTax: boolean;
  applyService: boolean;
  paymentMethod: PaymentMethod;
  subtotal: number;
  total: number;
  heldAt: number;
}
