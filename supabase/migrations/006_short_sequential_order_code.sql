-- ============================================================================
-- Migration 006: Short Sequential Order Codes for Public /m/[slug] Orders
-- Replaces long timestamp codes (ORD-YYMMDDHHMMSS-NNN) with short sequential
-- codes (ORD-1042, ORD-1043, ...) matching Counter POS, retry-safe against
-- orders_restaurant_order_code_unique.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.next_short_order_code(target_restaurant_id UUID)
RETURNS TEXT
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 'ORD-' || (
    GREATEST(
      1040,
      COALESCE((
        SELECT MAX(substring(order_code from '^ORD-([0-9]+)$')::bigint)
        FROM public.orders
        WHERE restaurant_id = target_restaurant_id
          AND order_code ~ '^ORD-[0-9]{1,8}$'
      ), 1040)
    ) + 1
  )::text;
$$;

-- Helper note: place_public_order should call public.next_short_order_code(v_rest.id)
-- inside a retry loop catching unique_violation on orders_restaurant_order_code_unique.
-- Existing rows are preserved untouched (frontend formatOrderCode compacts legacy display).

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
  v_attempt INTEGER := 0;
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

  -- 5. Generate short sequential order_code (retry-safe on orders_restaurant_order_code_unique)
  LOOP
    v_attempt := v_attempt + 1;
    v_order_code := public.next_short_order_code(v_rest.id);
    BEGIN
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
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      IF v_attempt >= 5 THEN
        RAISE EXCEPTION 'Unable to allocate a unique order code. Please try again.';
      END IF;
    END;
  END LOOP;

  -- 6. Recalculate every line item price from menu_items in DB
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

GRANT EXECUTE ON FUNCTION public.next_short_order_code(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_public_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;
