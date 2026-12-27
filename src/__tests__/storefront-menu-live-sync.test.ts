import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  mapDbMenuItemToMenuItem,
  mapDbRestaurantToTenant,
  type DbMenuItem,
  type DbRestaurant,
} from '@/shared/lib/supabase';
import { buildOrderLine } from '@/features/orders/utils';

describe('Storefront 100% live Supabase mappers (zero hardcoded fallbacks)', () => {
  it('strips legacy placeholder taglines and does not invent city, whatsapp, or tax rate', () => {
    const row: DbRestaurant = {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Jade Grill',
      slug: 'jade-grill',
      tagline: 'Smart Digital Dining & POS',
      city: null,
      logo_url: null,
      primary_color: '#0F6B4E',
      accent_color: '#0F6B4E',
      currency: 'PKR',
      tax_rate: undefined as unknown as number,
      service_charge_rate: 0,
      whatsapp_number: '',
      feature_flags: {
        enable_portions: true,
        enable_addons: true,
        enable_delivery: false,
        enable_split_bill: true,
        dual_language_urdu: true,
        delivery_fee: 150,
      },
      is_active: true,
      created_at: '2026-12-01T00:00:00Z',
    };

    const tenant = mapDbRestaurantToTenant(row);
    expect(tenant.tagline).toBe('');
    expect(tenant.city).toBe('');
    expect(tenant.whatsapp).toBe('');
    expect(tenant.taxRate).toBe(0);
    expect(tenant.deliveryFee).toBe(150);
    expect(tenant.featureFlags.enable_delivery).toBe(false);

    const demoTagline = mapDbRestaurantToTenant({
      ...row,
      tagline: 'Smart Digital Dining & POS Demo',
    });
    expect(demoTagline.tagline).toBe('');
  });

  it('does not invent description, prepTime, spice, or SVG image text when null in DB', () => {
    const row: DbMenuItem = {
      id: '22222222-2222-2222-2222-222222222222',
      restaurant_id: '11111111-1111-1111-1111-111111111111',
      category_id: 'cat-1',
      name: 'Chicken Karahi',
      name_urdu: 'چکن کڑاہی',
      description: null,
      price: 1800,
      portions: null,
      addons: null,
      prep_time: null,
      spice_level: null,
      image_url: null,
      is_popular: true,
      is_available: true,
    };

    const item = mapDbMenuItemToMenuItem(row, new Map([['cat-1', 'Karahi']]));
    expect(item.category).toBe('Karahi');
    expect(item.description).toBe('');
    expect(item.prepTime).toBe('');
    expect(item.spice).toBe('');
    expect(item.image).toBe('');
  });

  it('keeps backward-compatible lineKey without note and separates lines with special instructions', () => {
    const dish = {
      id: 'dish-1',
      name: 'Beef Burger',
      category: 'Burgers',
      pricePKR: 750,
      priceAED: 22,
      prepTime: '',
      spice: '',
      popular: false,
      available: true,
      description: '',
      image: '',
    };

    const plain = buildOrderLine(dish);
    expect(plain.lineKey).toBe('dish-1||');
    expect(plain.note).toBeUndefined();

    const noted = buildOrderLine(dish, { note: '  No onions  ' });
    expect(noted.note).toBe('No onions');
    expect(noted.lineKey).toBe('dish-1|||No onions');
    expect(noted.lineKey).not.toBe(plain.lineKey);
  });

  it('contains zero legacy hardcoded copy in storefront view, panel, and themes', () => {
    const files = [
      'src/features/menu/CustomerMenuView.tsx',
      'src/features/menu/components/StorefrontOrderPanel.tsx',
      'src/components/storefront/themes/QsrTheme.tsx',
      'src/components/storefront/themes/BbqDarkTheme.tsx',
      'src/components/storefront/themes/DesiSpotlightTheme.tsx',
    ];
    const forbidden = [
      'More From The Kitchen',
      'Smart Digital Dining & POS',
      'Freshly prepared in our kitchen.',
      'Slow-grilled over open coals',
      'With 4 hot tandoori naans',
    ];

    for (const rel of files) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      for (const phrase of forbidden) {
        expect(content, `${rel} should not contain "${phrase}"`).not.toContain(phrase);
      }
    }
  });
});
