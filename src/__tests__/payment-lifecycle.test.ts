import { describe, expect, it } from 'vitest';
import {
  calculateCashChange,
  getQuickCashAmounts,
  toDbOrderPaymentMethod,
} from '@/features/pos-billing/utils';

describe('payment lifecycle helpers', () => {
  it('computes exact and rounded Pakistani quick-cash buttons above total', () => {
    expect(getQuickCashAmounts(1250)).toEqual([1250, 1500, 2000, 5000]);
    expect(getQuickCashAmounts(500)).toEqual([500, 1000, 5000]);
    expect(getQuickCashAmounts(0)).toEqual([0]);
  });

  it('calculates change (baqaya) when cash received covers total', () => {
    expect(calculateCashChange(1250, 2000)).toEqual({
      isSufficient: true,
      changeDue: 750,
      shortAmount: 0,
    });
    expect(calculateCashChange(1250, 1250)).toEqual({
      isSufficient: true,
      changeDue: 0,
      shortAmount: 0,
    });
  });

  it('reports shortage when cash received is below total', () => {
    expect(calculateCashChange(1250, 1000)).toEqual({
      isSufficient: false,
      changeDue: 0,
      shortAmount: 250,
    });
  });

  it('maps UI payment methods to existing order_payments CHECK constraint values', () => {
    expect(toDbOrderPaymentMethod('Cash')).toBe('Cash');
    expect(toDbOrderPaymentMethod('Card')).toBe('Card');
    expect(toDbOrderPaymentMethod('JazzCash / Easypaisa')).toBe('JazzCash / QR');
    expect(toDbOrderPaymentMethod('JazzCash / QR')).toBe('JazzCash / QR');
    expect(toDbOrderPaymentMethod('Bank')).toBe('Other');
  });
});
