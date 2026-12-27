import { describe, expect, it, vi } from 'vitest';
import {
  calculatePosBillSummary,
  describeLineOptions,
  normalizeWhatsAppNumber,
  buildWhatsAppUrl,
  buildThermalReceiptHtml,
} from '@/features/pos-billing/utils';
import {
  browserPrintAdapter,
  getPrintAdapter,
  setPrintAdapter,
  type PrintAdapter,
} from '@/shared/lib/print';
import type { Order, OrderItem } from '@/features/orders';
import type { TenantConfig } from '@/features/tenants';

const mockTenant: TenantConfig = {
  id: '11111111-1111-1111-1111-111111111111',
  slug: 'lahore-spice',
  name: 'Lahore Spice & Karahi',
  tagline: 'Authentic Heritage BBQ',
  city: 'Lahore, Pakistan',
  primary: '#991B1B',
  accent: '#D97706',
  surface: '#FFFBEB',
  currency: 'PKR',
  taxRate: 16,
  serviceChargeRate: 5,
  whatsapp: '923116343478',
  logoText: 'LS',
  menuTheme: 'bbq_dark',
  enableTableQr: true,
  enablePosKds: true,
  featureFlags: {
    enable_portions: true,
    enable_addons: true,
    enable_delivery: true,
    enable_split_bill: true,
    dual_language_urdu: true,
  },
  isActive: true,
};

const sampleOrder: Order = {
  id: 'ORD-1042',
  table: 'Table 4',
  orderType: 'Dine-In',
  customerName: 'Ahsan Ali',
  status: 'ready',
  createdAtMinutesAgo: 12,
  createdAt: Date.now(),
  notes: 'Less spicy',
  items: [
    {
      id: 'item-1',
      name: 'Mutton Karahi',
      qty: 1,
      pricePKR: 2800,
      priceAED: 40,
      selectedPortion: 'Full',
      selectedAddons: ['Garlic Naan'],
    },
    {
      id: 'item-2',
      name: 'Mint Margarita',
      qty: 2,
      pricePKR: 350,
      priceAED: 5,
    },
  ],
};

const getPrice = (item: OrderItem) => item.pricePKR;
const formatPkr = (n: number) => `Rs. ${n.toLocaleString('en-US')}`;

describe('POS Bill Summary, Split Bill Math & Receipt Formatting', () => {
  it('calculates subtotal, discount, service charge, tax, and grandTotal accurately', () => {
    // Subtotal = 2800 + (350 * 2) = 3500
    // Discount 10% = 350 -> Taxable = 3150
    // Service 5% of 3150 = 157.5 -> 158
    // Tax 16% of 3150 = 504
    // GrandTotal = 3150 + 158 + 504 = 3812
    const summary = calculatePosBillSummary(sampleOrder, 10, true, 16, getPrice, 5);
    expect(summary).toEqual({
      subtotal: 3500,
      discount: 350,
      serviceCharge: 158,
      tax: 504,
      grandTotal: 3812,
    });
  });

  it('handles equal split and per-seat item split math consistently', () => {
    const full = calculatePosBillSummary(sampleOrder, 0, true, 16, getPrice, 0);
    // 3500 + 560 tax = 4060
    expect(full.grandTotal).toBe(4060);
    const equalShareFor2 = Math.round(full.grandTotal / 2);
    expect(equalShareFor2 * 2).toBe(4060);

    // Per-seat item split: Seat 1 = Mutton Karahi (2800), Seat 2 = 2x Mint Margarita (700)
    const seat1 = calculatePosBillSummary(
      { ...sampleOrder, items: [sampleOrder.items[0]] },
      0,
      true,
      16,
      getPrice,
      0
    );
    const seat2 = calculatePosBillSummary(
      { ...sampleOrder, items: [sampleOrder.items[1]] },
      0,
      true,
      16,
      getPrice,
      0
    );
    expect(seat1.grandTotal + seat2.grandTotal).toBe(full.grandTotal);
  });

  it('normalizes local WhatsApp numbers across PKR/AED/GBP/USD and builds wa.me URL', () => {
    expect(normalizeWhatsAppNumber('0311-6343478', 'PKR')).toBe('923116343478');
    expect(normalizeWhatsAppNumber('050 123 4567', 'AED')).toBe('971501234567');
    expect(normalizeWhatsAppNumber('00447123456789', 'GBP')).toBe('447123456789');
    expect(buildWhatsAppUrl('923116343478', 'hello')).toBe('https://wa.me/923116343478?text=hello');
  });

  it('formats line options and builds escaped 80mm thermal receipt HTML', () => {
    expect(describeLineOptions(sampleOrder.items[0])).toBe('Full • + Garlic Naan');
    const summary = calculatePosBillSummary(sampleOrder, 0, true, 16, getPrice, 5);
    const html = buildThermalReceiptHtml(
      mockTenant,
      {
        ...sampleOrder,
        ...summary,
        discountPercent: 0,
        taxApplied: true,
        serviceApplied: true,
        paymentMethod: 'Cash',
        settledAt: '10:30 PM',
        settledDate: '2026-11-20',
      },
      getPrice,
      formatPkr
    );
    expect(html).toContain('Lahore Spice &amp; Karahi');
    expect(html).toContain('ORD-1042');
    expect(html).toContain('Mutton Karahi');
    expect(html).toContain('Payment Status: PAID');
    expect(html).toContain('Method: Cash');
  });
});

describe('PrintAdapter Abstraction', () => {
  it('defaults to browserPrintAdapter and supports registering a native Android PrintAdapter', () => {
    expect(getPrintAdapter().name).toBe('browser-print-service');

    const printSpy = vi.fn();
    const androidAdapter: PrintAdapter = {
      name: 'capacitor-android-print-manager',
      printHtml: printSpy,
    };

    setPrintAdapter(androidAdapter);
    expect(getPrintAdapter().name).toBe('capacitor-android-print-manager');
    getPrintAdapter().printHtml('<html><body>Receipt</body></html>', 'Receipt ORD-1042');
    expect(printSpy).toHaveBeenCalledWith('<html><body>Receipt</body></html>', 'Receipt ORD-1042');

    // Restore default adapter
    setPrintAdapter(browserPrintAdapter);
    expect(getPrintAdapter().name).toBe('browser-print-service');
  });
});
