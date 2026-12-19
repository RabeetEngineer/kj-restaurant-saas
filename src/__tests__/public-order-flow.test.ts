import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Public QR Order Flow (place_public_order & get_public_order_status)', () => {
  const migration003 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/003_schema_hardening_and_payments.sql'),
    'utf8'
  );
  const ordersContext = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/orders/OrdersContext.tsx'),
    'utf8'
  );

  it('defines SECURITY DEFINER RPCs for place_public_order and get_public_order_status', () => {
    expect(migration003).toContain('CREATE OR REPLACE FUNCTION public.place_public_order');
    expect(migration003).toContain('CREATE OR REPLACE FUNCTION public.get_public_order_status');
    expect(migration003).toContain('SECURITY DEFINER');
    expect(migration003).toContain(
      'GRANT EXECUTE ON FUNCTION public.place_public_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;'
    );
    expect(migration003).toContain(
      'GRANT EXECUTE ON FUNCTION public.get_public_order_status(TEXT, UUID) TO anon, authenticated;'
    );
  });

  it('requires tracking_token UUID alongside order_code in get_public_order_status', () => {
    expect(migration003).toContain('p_order_code TEXT');
    expect(migration003).toContain('p_tracking_token UUID');
    expect(ordersContext).toContain("supabase.rpc('get_public_order_status'");
    expect(ordersContext).toContain('p_order_code: orderCode');
    expect(ordersContext).toContain('p_tracking_token: trackingToken');
  });

  it('sends server-validated item payload (menu_item_id, qty, selected_portion, selected_addons) to place_public_order', () => {
    expect(ordersContext).toContain("supabase.rpc('place_public_order'");
    expect(ordersContext).toContain('p_restaurant_slug: tenant.slug');
    expect(ordersContext).toContain('menu_item_id: line.id');
    expect(ordersContext).toContain('qty: line.qty');
    expect(ordersContext).toContain('selected_portion: line.selectedPortion || null');
    expect(ordersContext).toContain('selected_addons: line.selectedAddons || []');
  });
});
