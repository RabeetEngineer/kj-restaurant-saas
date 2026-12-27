import { describe, expect, it } from 'vitest';
import { calculatePosBillSummary } from '@/features/pos-billing/utils';
import type { Order, OrderItem } from '@/features/orders';

const unitPrice = (item: OrderItem) => item.price ?? item.pricePKR;

function makeOrder(items: OrderItem[]): Order {
  return {
    id: 'ORD-TEST-1',
    table: 'Table 01',
    orderType: 'Dine-In',
    customerName: 'Walk-in Guest',
    status: 'pending',
    createdAtMinutesAgo: 0,
    notes: '',
    items,
  };
}

describe('POS Bill Calculation Math (Integer-Safe PKR)', () => {
  it('computes single Zinger Burger (PKR 550) with 16% GST', () => {
    const order = makeOrder([
      { id: 'z1', name: 'Zinger Burger', qty: 1, pricePKR: 550, priceAED: 12 },
    ]);
    const res = calculatePosBillSummary(order, 0, true, 16, unitPrice, 0);
    expect(res).toEqual({
      subtotal: 550,
      discount: 0,
      serviceCharge: 0,
      tax: 88,
      grandTotal: 638,
    });
  });

  it('recomputes accurately when quantity increments to 2', () => {
    const order = makeOrder([
      { id: 'z1', name: 'Zinger Burger', qty: 2, pricePKR: 550, priceAED: 12 },
    ]);
    const res = calculatePosBillSummary(order, 0, true, 16, unitPrice, 0);
    expect(res).toEqual({
      subtotal: 1100,
      discount: 0,
      serviceCharge: 0,
      tax: 176,
      grandTotal: 1276,
    });
  });

  it('updates total instantly when Tax checkbox is toggled OFF', () => {
    const order = makeOrder([
      { id: 'z1', name: 'Zinger Burger', qty: 2, pricePKR: 550, priceAED: 12 },
    ]);
    const res = calculatePosBillSummary(order, 0, false, 16, unitPrice, 0);
    expect(res).toEqual({
      subtotal: 1100,
      discount: 0,
      serviceCharge: 0,
      tax: 0,
      grandTotal: 1100,
    });
  });

  it('computes multiple items with service charge and tax', () => {
    const order = makeOrder([
      { id: 'z1', name: 'Zinger Burger', qty: 2, pricePKR: 550, priceAED: 12 },
      { id: 'f1', name: 'Loaded Fries', qty: 1, pricePKR: 400, priceAED: 9 },
      { id: 'd1', name: 'Cold Drink', qty: 3, pricePKR: 150, priceAED: 4 },
    ]);
    // subtotal = 1100 + 400 + 450 = 1950
    // service (5%) = 98, tax (16%) = 312, grandTotal = 2360
    const res = calculatePosBillSummary(order, 0, true, 16, unitPrice, 5);
    expect(res).toEqual({
      subtotal: 1950,
      discount: 0,
      serviceCharge: 98,
      tax: 312,
      grandTotal: 2360,
    });
  });

  it('handles discount edge cases safely (10%, >100%, negative)', () => {
    const order = makeOrder([
      { id: 'z1', name: 'Zinger Burger', qty: 1, pricePKR: 1000, priceAED: 20 },
    ]);

    const tenPct = calculatePosBillSummary(order, 10, true, 16, unitPrice, 0);
    expect(tenPct).toEqual({
      subtotal: 1000,
      discount: 100,
      serviceCharge: 0,
      tax: 144, // 16% of 900
      grandTotal: 1044,
    });

    const overHundred = calculatePosBillSummary(order, 150, true, 16, unitPrice, 0);
    expect(overHundred).toEqual({
      subtotal: 1000,
      discount: 1000,
      serviceCharge: 0,
      tax: 0,
      grandTotal: 0,
    });

    const negative = calculatePosBillSummary(order, -25, true, 16, unitPrice, 0);
    expect(negative).toEqual({
      subtotal: 1000,
      discount: 0,
      serviceCharge: 0,
      tax: 160,
      grandTotal: 1160,
    });
  });

  it('recomputes cleanly to zero when all items are removed or order is null', () => {
    expect(calculatePosBillSummary(null, 10, true, 16, unitPrice, 5)).toEqual({
      subtotal: 0,
      discount: 0,
      serviceCharge: 0,
      tax: 0,
      grandTotal: 0,
    });
    expect(calculatePosBillSummary(makeOrder([]), 10, true, 16, unitPrice, 5)).toEqual({
      subtotal: 0,
      discount: 0,
      serviceCharge: 0,
      tax: 0,
      grandTotal: 0,
    });
  });
});
