import { Order } from '@/features/orders';

export type PaymentMethod = 'Cash' | 'Card' | 'JazzCash / QR';

export interface PosBillSummary {
  subtotal: number;
  discount: number;
  serviceCharge: number;
  tax: number;
  grandTotal: number;
}

export interface SettledReceiptOrder extends Order, PosBillSummary {
  paymentMethod: PaymentMethod;
  /** Human readable settlement time, e.g. "10:42 AM". */
  settledAt: string;
  /** Human readable settlement date, e.g. "16 Nov 2026". */
  settledDate: string;
  discountPercent: number;
  taxApplied: boolean;
  serviceApplied: boolean;
}
