-- ============================================================================
-- Migration 005: Guarantee Public (anon + authenticated) Read Access for Active
-- Restaurant Menus, Categories & Tables
-- ============================================================================

BEGIN;

-- 1. Ensure anon & authenticated roles have schema usage and table SELECT grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.restaurants, public.categories, public.menu_items, public.restaurant_tables TO anon, authenticated;

-- 2. SECURITY DEFINER helper so child table policies do not depend on nested RLS evaluation
CREATE OR REPLACE FUNCTION public.is_restaurant_active(target_restaurant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurants r
    WHERE r.id = target_restaurant_id
      AND r.is_active = true
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_restaurant_active(UUID) TO anon, authenticated;

-- 3. Re-apply explicit SELECT policies for anon + authenticated on public menu tables
DROP POLICY IF EXISTS "restaurants_select_public_or_staff" ON public.restaurants;
CREATE POLICY "restaurants_select_public_or_staff" ON public.restaurants
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR public.is_tenant_staff(id)
  );

DROP POLICY IF EXISTS "categories_select_active_or_staff" ON public.categories;
CREATE POLICY "categories_select_active_or_staff" ON public.categories
  FOR SELECT TO anon, authenticated
  USING (
    public.is_restaurant_active(restaurant_id)
    OR public.is_tenant_staff(restaurant_id)
  );

DROP POLICY IF EXISTS "menu_items_select_active_or_staff" ON public.menu_items;
CREATE POLICY "menu_items_select_active_or_staff" ON public.menu_items
  FOR SELECT TO anon, authenticated
  USING (
    public.is_restaurant_active(restaurant_id)
    OR public.is_tenant_staff(restaurant_id)
  );

DROP POLICY IF EXISTS "restaurant_tables_select_active_or_staff" ON public.restaurant_tables;
CREATE POLICY "restaurant_tables_select_active_or_staff" ON public.restaurant_tables
  FOR SELECT TO anon, authenticated
  USING (
    (is_active = true AND public.is_restaurant_active(restaurant_id))
    OR public.is_tenant_staff(restaurant_id)
  );

COMMIT;
