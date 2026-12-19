-- ============================================================================
-- Migration 002: Modular Multi-Theme Upgrade & Commercial Package Flags
-- Adds menu_theme, enable_table_qr, and enable_pos_kds to public.restaurants
-- ============================================================================

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS menu_theme TEXT NOT NULL DEFAULT 'qsr',
  ADD COLUMN IF NOT EXISTS enable_table_qr BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS enable_pos_kds BOOLEAN NOT NULL DEFAULT false;

-- Optional constraint for supported storefront themes (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'restaurants_menu_theme_check'
  ) THEN
    ALTER TABLE public.restaurants
      ADD CONSTRAINT restaurants_menu_theme_check
      CHECK (menu_theme IN ('qsr', 'bbq_dark', 'desi_spotlight'));
  END IF;
END $$;

-- Optional delivery_address column on orders for Online Delivery & Pickup mode
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_address TEXT;

-- Seed / update existing demo tenants to showcase the 3 themes
UPDATE public.restaurants
SET
  menu_theme = 'qsr',
  enable_table_qr = true,
  enable_pos_kds = true
WHERE slug = 'kj-demo';

UPDATE public.restaurants
SET
  menu_theme = 'bbq_dark',
  enable_table_qr = true,
  enable_pos_kds = true
WHERE slug = 'lahore-spice';

UPDATE public.restaurants
SET
  menu_theme = 'desi_spotlight',
  enable_table_qr = false,
  enable_pos_kds = false
WHERE slug = 'dubai-saffron';
