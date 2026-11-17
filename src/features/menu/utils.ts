import type { CurrencyCode } from '@/features/tenants/types';

// Fixed demo FX rates used to derive the secondary stored price (PKR <-> AED).
const AED_PER_USD = 3.67;
const AED_PER_GBP = 4.65;
const PKR_PER_AED = 33.5;

/**
 * Converts a price typed in the tenant's currency into the two stored fields
 * (pricePKR / priceAED) so that getItemPrice() round-trips to the typed value.
 */
export function priceFromCurrency(
  price: number,
  currency: CurrencyCode
): { pricePKR: number; priceAED: number } {
  const p = Math.max(0, price);
  switch (currency) {
    case 'PKR':
      return { pricePKR: Math.round(p), priceAED: Math.max(1, Math.round(p / PKR_PER_AED)) };
    case 'AED':
      return { pricePKR: Math.round(p * PKR_PER_AED), priceAED: Math.round(p) };
    case 'USD': {
      const aed = Math.max(1, Math.round(p * AED_PER_USD));
      return { pricePKR: Math.round(aed * PKR_PER_AED), priceAED: aed };
    }
    case 'GBP': {
      const aed = Math.max(1, Math.round(p * AED_PER_GBP));
      return { pricePKR: Math.round(aed * PKR_PER_AED), priceAED: aed };
    }
    default:
      return { pricePKR: Math.round(p), priceAED: Math.max(1, Math.round(p / PKR_PER_AED)) };
  }
}
