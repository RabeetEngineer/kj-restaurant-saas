-- ============================================================================
-- Migration 003: Schema Hardening, Multi-Currency, Split Payments & Public RPCs
-- Stage A (Additive & Non-Destructive — safe to run before RLS swap 004)
-- ============================================================================

-- 1. Harden staff_users
ALTER TABLE public.staff_users
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.staff_users WHERE auth_user_id IS NULL) THEN
    ALTER TABLE public.staff_users ALTER COLUMN auth_user_id SET NOT NULL;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_users_auth_user_unique
  ON public.staff_users(auth_user_id);

-- 2. Harden categories & restaurant_tables uniqueness
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'categories_restaurant_name_unique') THEN
    ALTER TABLE public.categories
      ADD CONSTRAINT categories_restaurant_name_unique UNIQUE (restaurant_id, name);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'restaurant_tables_restaurant_label_unique') THEN
    ALTER TABLE public.restaurant_tables
      ADD CONSTRAINT restaurant_tables_restaurant_label_unique UNIQUE (restaurant_id, table_label);
  END IF;
END $$;

-- 3. Harden orders (currency snapshot, totals, tracking_token, settlement audit)
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'PKR',
  ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_applied BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS service_applied BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'qr_menu',
  ADD COLUMN IF NOT EXISTS tracking_token UUID NOT NULL DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS settled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS settled_by UUID REFERENCES public.staff_users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Expand status check to include 'cancelled'
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'preparing', 'ready', 'completed', 'cancelled'));

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_order_type_check') THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_order_type_check
      CHECK (order_type IN ('Dine-In', 'Takeaway', 'Delivery'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_currency_check') THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_currency_check
      CHECK (currency IN ('PKR', 'AED', 'GBP', 'USD'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_source_check') THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_source_check
      CHECK (source IN ('qr_menu', 'online', 'pos'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_restaurant_order_code_unique') THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_restaurant_order_code_unique UNIQUE (restaurant_id, order_code);
  END IF;
END $$;

-- 4. Harden order_items (restaurant_id for tenant-filtered Realtime & RLS, currency, line_total)
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'PKR',
  ADD COLUMN IF NOT EXISTS line_total NUMERIC(10,2) NOT NULL DEFAULT 0;

UPDATE public.order_items oi
SET restaurant_id = o.restaurant_id,
    currency = o.currency,
    line_total = oi.quantity * oi.unit_price
FROM public.orders o
WHERE oi.order_id = o.id
  AND oi.restaurant_id IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.order_items WHERE restaurant_id IS NULL) THEN
    ALTER TABLE public.order_items ALTER COLUMN restaurant_id SET NOT NULL;
  END IF;
END $$;

-- 5. Create order_payments for split billing & multi-tender settlement
CREATE TABLE IF NOT EXISTS public.order_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'Card', 'JazzCash / QR', 'Other')),
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL CHECK (currency IN ('PKR', 'AED', 'GBP', 'USD')),
  split_label TEXT,
  recorded_by UUID REFERENCES public.staff_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.order_payments ENABLE ROW LEVEL SECURITY;

-- 6. Performance & Multi-Tenant Indexes
CREATE INDEX IF NOT EXISTS idx_staff_users_auth_user
  ON public.staff_users(auth_user_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_staff_users_restaurant
  ON public.staff_users(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_categories_restaurant_sort
  ON public.categories(restaurant_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_avail
  ON public.menu_items(restaurant_id, is_available);
CREATE INDEX IF NOT EXISTS idx_restaurant_tables_restaurant
  ON public.restaurant_tables(restaurant_id, is_active);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_status_created
  ON public.orders(restaurant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_table_open
  ON public.orders(restaurant_id, table_label)
  WHERE status NOT IN ('completed', 'cancelled');
CREATE INDEX IF NOT EXISTS idx_order_items_order
  ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_restaurant
  ON public.order_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_order_payments_order
  ON public.order_payments(order_id);
CREATE INDEX IF NOT EXISTS idx_order_payments_restaurant
  ON public.order_payments(restaurant_id);

-- 7. SECURITY DEFINER RBAC Helper Functions
CREATE OR REPLACE FUNCTION public.current_staff_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.staff_users
  WHERE auth_user_id = auth.uid()
    AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_restaurant_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT restaurant_id
  FROM public.staff_users
  WHERE auth_user_id = auth.uid()
    AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_staff_role() = 'super_admin', false);
$$;

CREATE OR REPLACE FUNCTION public.is_tenant_staff(target_restaurant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin()
    OR (public.current_restaurant_id() IS NOT NULL AND public.current_restaurant_id() = target_restaurant_id);
$$;

-- 8. Safe Public Order Creation RPC (Server-side price recalculation + rate limiting)
CREATE OR REPLACE FUNCTION public.place_public_order(
  p_restaurant_slug TEXT,
  p_table_label TEXT,
  p_order_type TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_delivery_address TEXT,
  p_notes TEXT,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rest public.restaurants%ROWTYPE;
  v_item JSONB;
  v_menu public.menu_items%ROWTYPE;
  v_qty INTEGER;
  v_portion_label TEXT;
  v_unit_price NUMERIC(10,2);
  v_addon_price NUMERIC(10,2);
  v_addon_label TEXT;
  v_selected_addons JSONB;
  v_subtotal NUMERIC(10,2) := 0;
  v_service_charge NUMERIC(10,2) := 0;
  v_tax NUMERIC(10,2) := 0;
  v_total NUMERIC(10,2) := 0;
  v_recent_count INTEGER := 0;
  v_order_code TEXT;
  v_order_id UUID;
  v_tracking_token UUID;
  v_resolved_table TEXT;
  v_resolved_source TEXT;
  v_portion_el JSONB;
  v_addon_el JSONB;
  v_found_portion BOOLEAN;
BEGIN
  -- 1. Validate restaurant
  SELECT * INTO v_rest
  FROM public.restaurants
  WHERE slug = p_restaurant_slug AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant not found or currently inactive';
  END IF;

  -- 2. Validate order_type & package/feature gates
  IF p_order_type NOT IN ('Dine-In', 'Takeaway', 'Delivery') THEN
    RAISE EXCEPTION 'Invalid order type';
  END IF;

  IF p_order_type = 'Dine-In' THEN
    IF NOT v_rest.enable_table_qr THEN
      RAISE EXCEPTION 'Table QR ordering is not enabled for this restaurant';
    END IF;
    IF p_table_label IS NULL OR btrim(p_table_label) = '' THEN
      RAISE EXCEPTION 'Table label is required for Dine-In orders';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.restaurant_tables
      WHERE restaurant_id = v_rest.id
        AND table_label = p_table_label
        AND is_active = true
    ) THEN
      RAISE EXCEPTION 'Selected table is not active';
    END IF;
    v_resolved_table := p_table_label;
    v_resolved_source := 'qr_menu';
  ELSE
    IF p_order_type = 'Delivery' THEN
      IF COALESCE((v_rest.feature_flags->>'enable_delivery')::boolean, true) = false THEN
        RAISE EXCEPTION 'Delivery is not enabled for this restaurant';
      END IF;
      IF p_delivery_address IS NULL OR btrim(p_delivery_address) = '' THEN
        RAISE EXCEPTION 'Delivery address is required';
      END IF;
    END IF;
    v_resolved_table := CASE WHEN p_order_type = 'Delivery' THEN 'Online Delivery' ELSE 'Online Pickup' END;
    v_resolved_source := 'online';
  END IF;

  -- 3. Validate items array bounds
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Order must contain between 1 and 50 line items';
  END IF;

  -- 4. Rate limiting (max 5 pending orders in 60s per table or phone)
  SELECT COUNT(*) INTO v_recent_count
  FROM public.orders
  WHERE restaurant_id = v_rest.id
    AND created_at > NOW() - INTERVAL '60 seconds'
    AND (
      (p_order_type = 'Dine-In' AND table_label = v_resolved_table)
      OR (p_customer_phone IS NOT NULL AND btrim(p_customer_phone) <> '' AND customer_phone = btrim(p_customer_phone))
    );

  IF v_recent_count >= 5 THEN
    RAISE EXCEPTION 'Too many orders placed recently. Please wait a minute before ordering again.';
  END IF;

  -- 5. Generate unique order_code
  v_order_code := 'ORD-' || to_char(clock_timestamp(), 'YYMMDDHH24MISS') || '-' || lpad((floor(random() * 900 + 100))::int::text, 3, '0');

  -- 6. Insert order shell first (totals updated after computing lines)
  INSERT INTO public.orders (
    restaurant_id,
    order_code,
    table_label,
    order_type,
    customer_name,
    customer_phone,
    delivery_address,
    status,
    notes,
    discount_percent,
    currency,
    source
  ) VALUES (
    v_rest.id,
    v_order_code,
    v_resolved_table,
    p_order_type,
    COALESCE(NULLIF(btrim(p_customer_name), ''), CASE WHEN p_order_type = 'Dine-In' THEN 'Walk-In Guest' ELSE 'Online Customer' END),
    NULLIF(btrim(COALESCE(p_customer_phone, '')), ''),
    CASE WHEN p_order_type = 'Delivery' THEN NULLIF(btrim(COALESCE(p_delivery_address, '')), '') ELSE NULL END,
    'pending',
    NULLIF(btrim(COALESCE(p_notes, '')), ''),
    0,
    v_rest.currency,
    v_resolved_source
  )
  RETURNING id, tracking_token INTO v_order_id, v_tracking_token;

  -- 7. Recalculate every line item price from menu_items in DB
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'qty')::integer, 0);
    IF v_qty < 1 OR v_qty > 50 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT * INTO v_menu
    FROM public.menu_items
    WHERE id = (v_item->>'menu_item_id')::uuid
      AND restaurant_id = v_rest.id
      AND is_available = true
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'One or more selected dishes are unavailable';
    END IF;

    v_unit_price := v_menu.price;
    v_portion_label := NULLIF(btrim(COALESCE(v_item->>'selected_portion', '')), '');

    IF v_portion_label IS NOT NULL AND jsonb_typeof(v_menu.portions) = 'array' THEN
      v_found_portion := false;
      FOR v_portion_el IN SELECT * FROM jsonb_array_elements(v_menu.portions)
      LOOP
        IF v_portion_el->>'label' = v_portion_label THEN
          v_unit_price := COALESCE(
            (v_portion_el->>'price')::numeric,
            CASE WHEN v_rest.currency = 'AED' THEN (v_portion_el->>'priceAED')::numeric ELSE (v_portion_el->>'pricePKR')::numeric END,
            v_menu.price
          );
          v_found_portion := true;
          EXIT;
        END IF;
      END LOOP;
      IF NOT v_found_portion THEN
        v_portion_label := NULL;
      END IF;
    END IF;

    v_addon_price := 0;
    v_selected_addons := '[]'::jsonb;
    IF jsonb_typeof(v_item->'selected_addons') = 'array' AND jsonb_typeof(v_menu.addons) = 'array' THEN
      FOR v_addon_label IN SELECT jsonb_array_elements_text(v_item->'selected_addons')
      LOOP
        FOR v_addon_el IN SELECT * FROM jsonb_array_elements(v_menu.addons)
        LOOP
          IF v_addon_el->>'label' = v_addon_label THEN
            v_addon_price := v_addon_price + COALESCE(
              (v_addon_el->>'price')::numeric,
              CASE WHEN v_rest.currency = 'AED' THEN (v_addon_el->>'priceAED')::numeric ELSE (v_addon_el->>'pricePKR')::numeric END,
              0
            );
            v_selected_addons := v_selected_addons || jsonb_build_array(jsonb_build_object('label', v_addon_label));
            EXIT;
          END IF;
        END LOOP;
      END LOOP;
    END IF;

    v_unit_price := v_unit_price + v_addon_price;
    v_subtotal := v_subtotal + (v_unit_price * v_qty);

    INSERT INTO public.order_items (
      order_id,
      restaurant_id,
      menu_item_id,
      item_name,
      selected_portion,
      selected_addons,
      quantity,
      unit_price,
      currency,
      line_total
    ) VALUES (
      v_order_id,
      v_rest.id,
      v_menu.id,
      v_menu.name,
      v_portion_label,
      v_selected_addons,
      v_qty,
      v_unit_price,
      v_rest.currency,
      v_unit_price * v_qty
    );
  END LOOP;

  v_service_charge := ROUND((v_subtotal * COALESCE(v_rest.service_charge_rate, 0)) / 100.0);
  v_tax := ROUND((v_subtotal * COALESCE(v_rest.tax_rate, 0)) / 100.0);
  v_total := v_subtotal + v_service_charge + v_tax;

  UPDATE public.orders
  SET subtotal_amount = v_subtotal,
      service_charge_amount = v_service_charge,
      tax_amount = v_tax,
      total_amount = v_total
  WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_code', v_order_code,
    'tracking_token', v_tracking_token,
    'total_amount', v_total,
    'currency', v_rest.currency
  );
END;
$$;

-- 9. Safe Public Order Status Polling RPC (requires tracking_token)
CREATE OR REPLACE FUNCTION public.get_public_order_status(
  p_order_code TEXT,
  p_tracking_token UUID
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'order_code', o.order_code,
    'status', o.status,
    'table_label', o.table_label,
    'order_type', o.order_type,
    'total_amount', o.total_amount,
    'currency', o.currency,
    'created_at', o.created_at
  )
  FROM public.orders o
  WHERE o.order_code = p_order_code
    AND o.tracking_token = p_tracking_token
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.place_public_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_order_status(TEXT, UUID) TO anon, authenticated;

-- 10. Supabase Storage Buckets & Tenant-Prefixed RLS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('restaurant-logos', 'restaurant-logos', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('menu-images', 'menu-images', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read restaurant assets" ON storage.objects;
CREATE POLICY "Public read restaurant assets" ON storage.objects
  FOR SELECT USING (bucket_id IN ('restaurant-logos', 'menu-images'));

DROP POLICY IF EXISTS "Tenant owner upload restaurant assets" ON storage.objects;
CREATE POLICY "Tenant owner upload restaurant assets" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('restaurant-logos', 'menu-images')
    AND auth.role() = 'authenticated'
    AND (
      public.is_super_admin()
      OR (
        public.current_staff_role() = 'owner'
        AND (storage.foldername(name))[1] = public.current_restaurant_id()::text
      )
    )
  );

DROP POLICY IF EXISTS "Tenant owner update restaurant assets" ON storage.objects;
CREATE POLICY "Tenant owner update restaurant assets" ON storage.objects
  FOR UPDATE USING (
    bucket_id IN ('restaurant-logos', 'menu-images')
    AND auth.role() = 'authenticated'
    AND (
      public.is_super_admin()
      OR (
        public.current_staff_role() = 'owner'
        AND (storage.foldername(name))[1] = public.current_restaurant_id()::text
      )
    )
  );

DROP POLICY IF EXISTS "Tenant owner delete restaurant assets" ON storage.objects;
CREATE POLICY "Tenant owner delete restaurant assets" ON storage.objects
  FOR DELETE USING (
    bucket_id IN ('restaurant-logos', 'menu-images')
    AND auth.role() = 'authenticated'
    AND (
      public.is_super_admin()
      OR (
        public.current_staff_role() = 'owner'
        AND (storage.foldername(name))[1] = public.current_restaurant_id()::text
      )
    )
  );

-- Add order_payments to Realtime publication if available
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.order_payments;
  END IF;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
