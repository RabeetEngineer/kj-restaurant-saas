-- ============================================================================
-- Migration 007: Add 'out_for_delivery' to public.orders.status CHECK constraint
-- Enables full Delivery lifecycle:
--   pending -> preparing -> ready -> out_for_delivery -> completed | cancelled
-- ============================================================================

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'));
