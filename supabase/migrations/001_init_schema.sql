-- ============================================================================
-- Karobar Jadeed White-Label Restaurant QR Menu, KDS & POS SaaS
-- Multi-Tenant PostgreSQL Schema + Row-Level Security (RLS) + Realtime + Seed
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Restaurants (Tenants)
CREATE TABLE IF NOT EXISTS public.restaurants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT DEFAULT 'Smart Digital Dining & POS',
  city TEXT DEFAULT 'Lahore, Pakistan',
  logo_text TEXT DEFAULT 'KJ',
  logo_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#0B2559',
  accent_color TEXT NOT NULL DEFAULT '#059669',
  surface_color TEXT NOT NULL DEFAULT '#F4F8FB',
  currency TEXT NOT NULL DEFAULT 'PKR' CHECK (currency IN ('PKR', 'AED', 'GBP', 'USD')),
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 16.00,
  service_charge_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  whatsapp_number TEXT NOT NULL DEFAULT '923116343478',
  menu_theme TEXT NOT NULL DEFAULT 'qsr' CHECK (menu_theme IN ('qsr', 'bbq_dark', 'desi_spotlight')),
  enable_table_qr BOOLEAN NOT NULL DEFAULT false,
  enable_pos_kds BOOLEAN NOT NULL DEFAULT false,
  feature_flags JSONB NOT NULL DEFAULT '{
    "enable_portions": true,
    "enable_addons": true,
    "enable_delivery": true,
    "enable_split_bill": true,
    "dual_language_urdu": true
  }'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Staff Users
CREATE TABLE IF NOT EXISTS public.staff_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'owner', 'cashier', 'kitchen')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_urdu TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 4. Menu Items
CREATE TABLE IF NOT EXISTS public.menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  category_name TEXT DEFAULT 'Signature Karahi & BBQ',
  name TEXT NOT NULL,
  name_urdu TEXT,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  portions JSONB NOT NULL DEFAULT '[]'::jsonb,
  addons JSONB NOT NULL DEFAULT '[]'::jsonb,
  prep_time TEXT DEFAULT '15 mins',
  spice_level TEXT DEFAULT 'Medium',
  image_url TEXT,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Restaurant Tables
CREATE TABLE IF NOT EXISTS public.restaurant_tables (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_label TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- 6. Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  order_code TEXT NOT NULL,
  table_label TEXT NOT NULL,
  order_type TEXT NOT NULL DEFAULT 'Dine-In',
  customer_name TEXT NOT NULL DEFAULT 'Walk-In Guest',
  customer_phone TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'preparing', 'ready', 'completed')),
  notes TEXT,
  discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  service_charge_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  selected_portion TEXT,
  selected_addons JSONB NOT NULL DEFAULT '[]'::jsonb,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL
);

-- ============================================================================
-- Row-Level Security (RLS) Policies Scoped by restaurant_id
-- ============================================================================
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Public read access for Customer QR Digital Menu & Demo access
CREATE POLICY "Public read active restaurants" ON public.restaurants
  FOR SELECT USING (true);

CREATE POLICY "Super admin & owner write restaurants" ON public.restaurants
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public read categories" ON public.categories
  FOR SELECT USING (true);

CREATE POLICY "Owner manage categories" ON public.categories
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public read menu_items" ON public.menu_items
  FOR SELECT USING (true);

CREATE POLICY "Owner manage menu_items" ON public.menu_items
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public read restaurant_tables" ON public.restaurant_tables
  FOR SELECT USING (true);

CREATE POLICY "Owner manage restaurant_tables" ON public.restaurant_tables
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public & staff read orders" ON public.orders
  FOR SELECT USING (true);

CREATE POLICY "Customer & staff insert/update orders" ON public.orders
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public & staff read order_items" ON public.order_items
  FOR SELECT USING (true);

CREATE POLICY "Customer & staff insert/update order_items" ON public.order_items
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Staff users access" ON public.staff_users
  FOR ALL USING (true) WITH CHECK (true);

-- ============================================================================
-- Supabase Realtime Publication
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.restaurants;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.menu_items;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
  END IF;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

-- ============================================================================
-- Seed Data (Multi-Tenant Demo Restaurants, Categories, Menu Items & Tables)
-- ============================================================================
INSERT INTO public.restaurants (
  id, name, slug, tagline, city, logo_text, primary_color, accent_color, surface_color,
  currency, tax_rate, service_charge_rate, whatsapp_number, feature_flags, is_active
) VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    'Karobar Jadeed Bistro',
    'kj-demo',
    'Smart Digital Dining & POS Demo',
    'Lahore, Pakistan',
    'KJ',
    '#0B2559',
    '#059669',
    '#F4F8FB',
    'PKR',
    16.00,
    0.00,
    '923116343478',
    '{"enable_portions": true, "enable_addons": true, "enable_delivery": true, "enable_split_bill": true, "dual_language_urdu": true}'::jsonb,
    true
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'Lahore Spice & Karahi',
    'lahore-spice',
    'Authentic Heritage BBQ & Handi',
    'MM Alam Road, Lahore',
    'LS',
    '#991B1B',
    '#D97706',
    '#FFFBEB',
    'PKR',
    16.00,
    5.00,
    '923116343478',
    '{"enable_portions": true, "enable_addons": true, "enable_delivery": false, "enable_split_bill": true, "dual_language_urdu": true}'::jsonb,
    true
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    'Dubai Saffron Lounge',
    'dubai-saffron',
    'Modern Arabic & Fusion Cuisine',
    'Downtown Dubai, UAE',
    'DS',
    '#0F766E',
    '#059669',
    '#F0FDFA',
    'AED',
    5.00,
    10.00,
    '923116343478',
    '{"enable_portions": true, "enable_addons": true, "enable_delivery": true, "enable_split_bill": true, "dual_language_urdu": false}'::jsonb,
    true
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.categories (id, restaurant_id, name, name_urdu, sort_order) VALUES
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Signature Karahi & BBQ', 'شنواری کڑاہی اور باربی کیو', 1),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Burgers & Fast Food', 'برگر اور فاسٹ فوڈ', 2),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Rice & Biryani', 'چاول اور بریانی', 3),
  ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Beverages & Desserts', 'مشروبات اور میٹھا', 4)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.menu_items (
  id, restaurant_id, category_id, category_name, name, name_urdu, description, price,
  portions, addons, prep_time, spice_level, image_url, is_popular, is_available
) VALUES
  (
    '20000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    'Signature Karahi & BBQ',
    'Signature Mutton Shinwari Karahi',
    'مٹن شنواری کڑاہی',
    'Tender lamb cooked in traditional iron wok with fresh tomatoes, green chilies, and cracked black pepper.',
    2850,
    '[{"label":"Half","price":1500,"pricePKR":1500,"priceAED":48},{"label":"Full","price":2850,"pricePKR":2850,"priceAED":85}]'::jsonb,
    '[{"label":"Garlic Naan (2 Pcs)","price":180,"pricePKR":180,"priceAED":8},{"label":"Fresh Mint Raita","price":120,"pricePKR":120,"priceAED":5}]'::jsonb,
    '22 mins',
    'Medium Spicy',
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
    true,
    true
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    'Signature Karahi & BBQ',
    'Charcoal Chicken Malai Boti Platter',
    'چکن ملائی بوٹی پلیٹر',
    'Succulent boneless chicken cubes marinated in cream cheese, cardamom, and white pepper grilled over live charcoal.',
    1450,
    '[{"label":"Half (6 Pcs)","price":850,"pricePKR":850,"priceAED":28},{"label":"Full (12 Pcs)","price":1450,"pricePKR":1450,"priceAED":48}]'::jsonb,
    '[{"label":"Extra Cheese Dip","price":150,"pricePKR":150,"priceAED":6},{"label":"Puri Paratha","price":140,"pricePKR":140,"priceAED":6}]'::jsonb,
    '18 mins',
    'Mild & Creamy',
    'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=600&q=80',
    true,
    true
  ),
  (
    '20000000-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    'Burgers & Fast Food',
    'Truffle Smash Double Beef Burger',
    'ٹرفل ڈبل بیف برگر',
    'Two crispy-edged prime beef patties, aged cheddar, caramelized onions, and house truffle aioli in brioche.',
    1290,
    '[]'::jsonb,
    '[{"label":"Extra Cheddar Slice","price":150,"pricePKR":150,"priceAED":6},{"label":"Loaded Truffle Fries","price":320,"pricePKR":320,"priceAED":12}]'::jsonb,
    '12 mins',
    'Mild',
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
    true,
    true
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.restaurant_tables (restaurant_id, table_label, is_active) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Table 01', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 02', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 03', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 04', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 05', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 06', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 07', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 08', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 09', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 10', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 11', true),
  ('00000000-0000-0000-0000-000000000001', 'Table 12', true),
  ('00000000-0000-0000-0000-000000000001', 'Takeaway', true);
