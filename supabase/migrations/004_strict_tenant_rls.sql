-- ============================================================================
-- Migration 004: Strict Multi-Tenant & Role-Based Row-Level Security (RLS)
-- Stage C: Run ONLY after Migration 003, Auth (/login), and RPC cutover are live.
-- ============================================================================

BEGIN;

-- 1. Drop all permissive USING (true) policies from 001_init_schema.sql
DROP POLICY IF EXISTS "Public read active restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Super admin & owner write restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Public read categories" ON public.categories;
DROP POLICY IF EXISTS "Owner manage categories" ON public.categories;
DROP POLICY IF EXISTS "Public read menu_items" ON public.menu_items;
DROP POLICY IF EXISTS "Owner manage menu_items" ON public.menu_items;
DROP POLICY IF EXISTS "Public read restaurant_tables" ON public.restaurant_tables;
DROP POLICY IF EXISTS "Owner manage restaurant_tables" ON public.restaurant_tables;
DROP POLICY IF EXISTS "Public & staff read orders" ON public.orders;
DROP POLICY IF EXISTS "Customer & staff insert/update orders" ON public.orders;
DROP POLICY IF EXISTS "Public & staff read order_items" ON public.order_items;
DROP POLICY IF EXISTS "Customer & staff insert/update order_items" ON public.order_items;
DROP POLICY IF EXISTS "Staff users access" ON public.staff_users;

-- 2. restaurants
CREATE POLICY "restaurants_select_public_or_staff" ON public.restaurants
  FOR SELECT USING (
    is_active = true
    OR public.is_tenant_staff(id)
  );

CREATE POLICY "restaurants_super_admin_insert" ON public.restaurants
  FOR INSERT WITH CHECK (public.is_super_admin());

CREATE POLICY "restaurants_owner_or_super_update" ON public.restaurants
  FOR UPDATE USING (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND id = public.current_restaurant_id())
  )
  WITH CHECK (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND id = public.current_restaurant_id())
  );

CREATE POLICY "restaurants_super_admin_delete" ON public.restaurants
  FOR DELETE USING (public.is_super_admin());

-- 3. staff_users
CREATE POLICY "staff_users_select_self_or_owner" ON public.staff_users
  FOR SELECT USING (
    auth_user_id = auth.uid()
    OR public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND restaurant_id = public.current_restaurant_id())
  );

CREATE POLICY "staff_users_owner_or_super_insert" ON public.staff_users
  FOR INSERT WITH CHECK (
    public.is_super_admin()
    OR (
      public.current_staff_role() = 'owner'
      AND restaurant_id = public.current_restaurant_id()
      AND role IN ('owner', 'cashier', 'kitchen')
    )
  );

CREATE POLICY "staff_users_owner_or_super_update" ON public.staff_users
  FOR UPDATE USING (
    public.is_super_admin()
    OR (
      public.current_staff_role() = 'owner'
      AND restaurant_id = public.current_restaurant_id()
      AND role IN ('owner', 'cashier', 'kitchen')
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      public.current_staff_role() = 'owner'
      AND restaurant_id = public.current_restaurant_id()
      AND role IN ('owner', 'cashier', 'kitchen')
    )
  );

CREATE POLICY "staff_users_owner_or_super_delete" ON public.staff_users
  FOR DELETE USING (
    public.is_super_admin()
    OR (
      public.current_staff_role() = 'owner'
      AND restaurant_id = public.current_restaurant_id()
      AND role IN ('cashier', 'kitchen')
    )
  );

-- 4. categories
CREATE POLICY "categories_select_active_or_staff" ON public.categories
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.is_active = true)
    OR public.is_tenant_staff(restaurant_id)
  );

CREATE POLICY "categories_owner_or_super_write" ON public.categories
  FOR ALL USING (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND restaurant_id = public.current_restaurant_id())
  )
  WITH CHECK (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND restaurant_id = public.current_restaurant_id())
  );

-- 5. menu_items
CREATE POLICY "menu_items_select_active_or_staff" ON public.menu_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.is_active = true)
    OR public.is_tenant_staff(restaurant_id)
  );

CREATE POLICY "menu_items_owner_or_super_insert" ON public.menu_items
  FOR INSERT WITH CHECK (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND restaurant_id = public.current_restaurant_id())
  );

CREATE POLICY "menu_items_staff_update" ON public.menu_items
  FOR UPDATE USING (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'kitchen', 'cashier')
      AND restaurant_id = public.current_restaurant_id()
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'kitchen', 'cashier')
      AND restaurant_id = public.current_restaurant_id()
    )
  );

CREATE POLICY "menu_items_owner_or_super_delete" ON public.menu_items
  FOR DELETE USING (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND restaurant_id = public.current_restaurant_id())
  );

-- 6. restaurant_tables
CREATE POLICY "restaurant_tables_select_active_or_staff" ON public.restaurant_tables
  FOR SELECT USING (
    (is_active = true AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.is_active = true))
    OR public.is_tenant_staff(restaurant_id)
  );

CREATE POLICY "restaurant_tables_owner_or_super_write" ON public.restaurant_tables
  FOR ALL USING (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND restaurant_id = public.current_restaurant_id())
  )
  WITH CHECK (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND restaurant_id = public.current_restaurant_id())
  );

-- 7. orders (Public anon MUST use place_public_order & get_public_order_status RPCs)
CREATE POLICY "orders_tenant_staff_select" ON public.orders
  FOR SELECT USING (public.is_tenant_staff(restaurant_id));

CREATE POLICY "orders_cashier_owner_super_insert" ON public.orders
  FOR INSERT WITH CHECK (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'cashier')
      AND restaurant_id = public.current_restaurant_id()
    )
  );

CREATE POLICY "orders_tenant_staff_update" ON public.orders
  FOR UPDATE USING (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'cashier', 'kitchen')
      AND restaurant_id = public.current_restaurant_id()
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'cashier', 'kitchen')
      AND restaurant_id = public.current_restaurant_id()
    )
  );

CREATE POLICY "orders_owner_super_delete" ON public.orders
  FOR DELETE USING (
    public.is_super_admin()
    OR (public.current_staff_role() = 'owner' AND restaurant_id = public.current_restaurant_id())
  );

-- 8. order_items
CREATE POLICY "order_items_tenant_staff_select" ON public.order_items
  FOR SELECT USING (public.is_tenant_staff(restaurant_id));

CREATE POLICY "order_items_cashier_owner_super_write" ON public.order_items
  FOR ALL USING (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'cashier')
      AND restaurant_id = public.current_restaurant_id()
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'cashier')
      AND restaurant_id = public.current_restaurant_id()
    )
  );

-- 9. order_payments
CREATE POLICY "order_payments_tenant_staff_select" ON public.order_payments
  FOR SELECT USING (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'cashier')
      AND restaurant_id = public.current_restaurant_id()
    )
  );

CREATE POLICY "order_payments_cashier_owner_super_insert" ON public.order_payments
  FOR INSERT WITH CHECK (
    public.is_super_admin()
    OR (
      public.current_staff_role() IN ('owner', 'cashier')
      AND restaurant_id = public.current_restaurant_id()
    )
  );

COMMIT;
