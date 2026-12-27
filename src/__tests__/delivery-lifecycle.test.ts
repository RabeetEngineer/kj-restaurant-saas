import { describe, expect, it } from 'vitest';
import {
  extractOrderRider,
  formatCleanOrderTypeLabel,
  formatCompletedDurationCopy,
  formatOrderCode,
  getKitchenDoneNextStatus,
  getOrderGrandTotal,
  getRealTableLabel,
  withOrderRider,
} from '@/features/orders/utils';

describe('Delivery vs Dine-In order lifecycle helpers', () => {
  it('routes Kitchen Mark Done to ready for Delivery/Takeaway and completed for Dine-In', () => {
    expect(getKitchenDoneNextStatus('Dine-In')).toBe('completed');
    expect(getKitchenDoneNextStatus('Delivery')).toBe('ready');
    expect(getKitchenDoneNextStatus('Takeaway')).toBe('ready');
  });

  it('formats completed duration copy as Ready in Xm for Delivery/Takeaway and Served in Xm for Dine-In', () => {
    const start = Date.UTC(2026, 11, 27, 10, 0, 0);
    const done12m = start + 12 * 60000;
    const done75m = start + 75 * 60000;

    expect(formatCompletedDurationCopy(start, done12m, 'Dine-In')).toBe('Served in 12m');
    expect(formatCompletedDurationCopy(start, done12m, 'Delivery')).toBe('Ready in 12m');
    expect(formatCompletedDurationCopy(start, done12m, 'Takeaway')).toBe('Ready in 12m');
    expect(formatCompletedDurationCopy(start, done75m, 'Delivery')).toBe('Ready in 1h 15m');
    expect(formatCompletedDurationCopy(undefined, undefined, 'Delivery')).toBe('Ready');
    expect(formatCompletedDurationCopy(undefined, undefined, 'Dine-In')).toBe('Completed');
  });

  it('persists and extracts rider names cleanly inside notes without overwriting waiter notes', () => {
    const base = 'Less spicy | Waiter: Ali';
    const withRider = withOrderRider(base, 'Kamran');
    expect(extractOrderRider(withRider)).toBe('Kamran');
    expect(withRider).toContain('Waiter: Ali');
    expect(withRider).toContain('Less spicy');

    const replaced = withOrderRider(withRider, 'Bilal');
    expect(extractOrderRider(replaced)).toBe('Bilal');
    expect(replaced).not.toContain('Kamran');

    const cleared = withOrderRider(replaced, '   ');
    expect(extractOrderRider(cleared)).toBe('');
    expect(cleared).toContain('Waiter: Ali');
  });

  it('compacts long legacy timestamp order codes and never exposes fake table numbers', () => {
    expect(formatOrderCode('ORD-261227175705-949')).toBe('ORD-949');
    expect(formatOrderCode('#ORD-1042')).toBe('ORD-1042');
    expect(formatOrderCode('ORD-1042')).toBe('ORD-1042');

    expect(getRealTableLabel('Online Delivery', 'Delivery')).toBe('');
    expect(getRealTableLabel('Online Pickup', 'Takeaway')).toBe('');
    expect(getRealTableLabel('Table 04', 'Dine-In')).toBe('Table 04');

    expect(formatCleanOrderTypeLabel({ orderType: 'Delivery', table: 'Online Delivery' })).toBe(
      'Online Delivery'
    );
    expect(formatCleanOrderTypeLabel({ orderType: 'Takeaway', table: 'Online Pickup' })).toBe(
      'Self Pickup'
    );
    expect(formatCleanOrderTypeLabel({ orderType: 'Dine-In', table: 'Table 04' })).toBe(
      'Dine In · Table 04'
    );
  });

  it('uses persisted totalAmount (incl. tax) instead of raw item subtotal on /orders', () => {
    const items = [
      { id: 'm1', name: 'Chicken Karahi', qty: 1, pricePKR: 2850, priceAED: 85 },
    ];
    const getPrice = (i: { pricePKR: number }) => i.pricePKR;

    // Persisted DB total_amount includes 16% tax (2850 + 456 = 3306)
    expect(
      getOrderGrandTotal(
        { items, subtotalAmount: 2850, taxAmount: 456, totalAmount: 3306 },
        getPrice,
        16,
        0
      )
    ).toBe(3306);

    // Fallback when totalAmount is absent still applies taxRate
    expect(getOrderGrandTotal({ items }, getPrice, 16, 0)).toBe(3306);
  });
});
