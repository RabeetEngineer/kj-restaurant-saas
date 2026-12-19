# Karobar Jadeed — Production Architecture & Product Requirements Document (PRD)

> **Status:** Planning-Only Specification (No code or migrations executed)  
> **Product Owner:** Karobar Jadeed (`https://www.karobar-jadeed.com/`)  
> **Target Hosted Web URL:** `https://pos.karobar-jadeed.com`  
> **Target Android App:** `com.karobarjadeed.restaurantsaas` (Capacitor Tablet POS & KDS)  
> **Lead Agent:** `product-architect` (with `backend-supabase-engineer`, `frontend-mobile-engineer`, `ui-ux-designer`, `qa-release-engineer`)

---

## Executive Summary

The existing repository contains a working multi-tenant UI prototype with 3 storefront themes (`qsr`, `bbq_dark`, `desi_spotlight`), a 12-column POS register, a live KDS board, a CSV menu importer, an A4 QR standee generator, and two Supabase SQL migrations (`001_init_schema.sql`, `002_multi_theme_and_packages.sql`). However, it is **not production-ready** due to:
1. **Zero authentication or RBAC** (no `/login`, no `staff_users` auth checks, and `UnifiedRestaurantSaaS` wraps all staff routes with a public demo tenant switcher).
2. **Open PostgreSQL RLS (`USING (true)`)** across all tables, allowing cross-tenant reads and writes.
3. **`output: 'export'` conflict** in `next.config.mjs`, which breaks dynamic `/m/[slug]` storefronts for newly onboarded tenants and disables Next.js `middleware.ts` / SSR.
4. **Local-only POS state** (`addToBill`, `changeQty`, `settle` in `PosTerminal.tsx` never persist to Supabase; `enable_split_bill` is unimplemented).
5. **Silent demo fallbacks & hardcoded KPIs** (`INITIAL_MENU`, `INITIAL_ORDERS`, and `AdminPanel.tsx` `baseRevenue`).

This document defines the complete target architecture, security model, feature requirements, and phased execution blueprint for Priorities 5–7.

---

## A. Production Architecture

### A.1 Next.js App Router & Hosted Web Application (`pos.karobar-jadeed.com`)
- **Current State:** `src/app/` uses Next.js 14 App Router (`^14.2.16`) with `(public)/m/[slug]`, `(dashboard)/pos`, `(dashboard)/kitchen`, `(dashboard)/admin`, `(super-admin)/agency`, and root `page.tsx`.
- **Target State:** `pos.karobar-jadeed.com` runs as a dynamic Next.js App Router application supporting:
  - Server-side session verification and role routing via `middleware.ts` + `@supabase/ssr`.
  - Request-time tenant resolution and metadata (`generateMetadata`) on `/m/[slug]` so any restaurant created in `/agency` is immediately live without rebuilding or redeploying.
  - Lightweight Route Handlers (`/api/public/orders`, `/api/staff/*`) for rate-limited public order submission and privileged staff provisioning.

### A.2 Explicit Conflict Analysis: `output: 'export'` vs. Dynamic `/m/[slug]`
- **Observed Conflict:**
  - `next.config.mjs` currently sets `output: 'export'` whenever `NODE_ENV === 'production'`.
  - `src/app/(public)/m/[slug]/page.tsx` uses `generateStaticParams()` populated from the hardcoded `TENANTS` array (`src/features/tenants/constants.ts`) plus `'karobar-bistro'`.
  - `capacitor.config.ts` sets `webDir: 'out'` for Android packaging.
- **Why This Breaks Production:**
  1. **New Tenants 404:** Any restaurant onboarded via `/agency` after deployment has no pre-rendered HTML in `out/`, so scanning its QR code at `/m/<new-slug>` returns HTTP 404.
  2. **No Server-Side Auth Middleware:** `output: 'export'` disables `middleware.ts`, `cookies()`, and Route Handlers, forcing client-only auth checks that flash protected UI before redirecting.
  3. **No Dynamic SEO/Metadata:** `generateMetadata()` cannot fetch restaurant name, tagline, or logo from Supabase at request time.

### A.3 Recommended Maintainable Dual-Target Architecture
Decouple the **Web SaaS build** from the **Capacitor Android build** using an explicit `BUILD_TARGET` environment variable (`BUILD_TARGET=web` vs. `BUILD_TARGET=android`) instead of `NODE_ENV === 'production'`:

| Dimension | Web Production (`pos.karobar-jadeed.com`) | Capacitor Android Tablet (`com.karobarjadeed.restaurantsaas`) |
| :--- | :--- | :--- |
| **Build Env** | `BUILD_TARGET=web` (default `next build`) | `BUILD_TARGET=android next build && npx cap sync android` |
| **Next.js Output** | Dynamic App Router SSR (or `standalone` for VPS) | `output: 'export'` into `out/` (`webDir: 'out'`) |
| **Included Routes** | `/`, `/m/[slug]`, `/login`, `/pos`, `/kitchen`, `/admin`, `/agency`, `/api/*` | Staff-only static shell: `/login`, `/pos`, `/kitchen`, `/admin` (`/m/[slug]` excluded from Android static export; customer QR codes always resolve on `https://pos.karobar-jadeed.com/m/[slug]`) |
| **Auth & RBAC** | `middleware.ts` + `@supabase/ssr` cookies + PostgreSQL RLS | Client-side `@supabase/supabase-js` session + PostgreSQL RLS |
| **Offline & Printing** | Standard browser print (`printHtmlDocument`) | Local asset boot from APK `out/`, IndexedDB offline POS queue, `PrintAdapter` abstraction (Android `PrintManager` bridge + future ESC/POS) |

**Trade-Off Explanation:**
- *Why not pure static SPA (`out/`) for Web too?* A pure static SPA requires host-level rewrite rules (`/m/:slug -> /m/index.html`), loses SSR metadata for shared restaurant links on WhatsApp, and cannot run `middleware.ts` or server-side rate-limiting Route Handlers.
- *Why not `server.url` in `capacitor.config.ts`?* Loading a remote URL in Capacitor fails with a blank/error WebView if a restaurant's Wi-Fi drops during tablet boot. Bundling the staff UI (`BUILD_TARGET=android`) guarantees instant offline cold-start on POS/KDS tablets.

### A.4 Zero-Additional-Cost Hosting Options & Commercial Limitations
| Platform | Free Tier Cost | Commercial SaaS Allowed? | Dynamic `/m/[slug]` + Middleware | Limitations & Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Vercel Hobby** | $0/mo | **NO** (Fair Use Policy prohibits commercial SaaS) | Yes | **Disqualified** for commercial `pos.karobar-jadeed.com`. |
| **Cloudflare Pages / Workers** | $0/mo (Free plan) | **YES** (Commercial use permitted) | Yes (via OpenNext Cloudflare adapter) | 100,000 Workers requests/day, 10ms CPU time/invocation on Free tier; unlimited static bandwidth. **Recommended zero-cost cloud option.** |
| **Netlify Starter** | $0/mo | **YES** (Commercial use permitted) | Yes (Netlify Next.js Runtime) | 100 GB bandwidth/mo, 125k serverless function invocations/mo; tighter limits than Cloudflare. **Viable fallback.** |
| **Self-Hosted VPS (`output: 'standalone'`)** | $0 extra (if Karobar Jadeed owns a VPS) | **YES** | Yes (Node.js + Nginx/Caddy) | Requires server maintenance/SSL renewal, but zero serverless cold starts or request caps. **Best if VPS is already available.** |

---

## B. Route Architecture and RBAC

### B.1 Removal of Demo Shell (`UnifiedRestaurantSaaS`)
- **Current State:** `/`, `/admin`, `/kitchen`, and `/pos` all render `<UnifiedRestaurantSaaS initialTab="..." />` (`src/shared/components/ui/UnifiedRestaurantSaaS.tsx`), which mounts `TopHeaderBar` containing a global `<select>` tenant demo switcher and links to `/agency` and all 4 modules.
- **Target State:**
  - Remove `UnifiedRestaurantSaaS` from all production routes.
  - Remove the `"Demo: ..."` tenant switcher dropdown from `TopHeaderBar.tsx`.
  - Root `/` redirects authenticated staff to their role-appropriate workspace, or renders a clean Karobar Jadeed portal landing with a **Staff Login** CTA (`/login`).

### B.2 Route Inventory & Authorization Boundaries

| Route | Persona | Auth Required | Allowed Roles (`staff_users.role`) | Feature Gate | Enforcement Layers |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`/m/[slug]`** | Public Customer | **No** | `anon` (or any) | `restaurants.is_active = true` | Server/client slug lookup; RLS restricts `anon` to active restaurant catalog + `place_public_order` RPC. |
| **`/login`** | Staff & Super Admin | **No** | `anon` (redirects if logged in) | None | Redirects authenticated users: `super_admin -> /agency`, `owner -> /admin`, `cashier -> /pos`, `kitchen -> /kitchen`. |
| **`/pos`** | Cashier, Owner | **Yes** | `cashier`, `owner`, `super_admin` | `enable_pos_kds = true` | `middleware.ts` + `AuthGuard` + PostgreSQL RLS (`restaurant_id = current_restaurant_id()`). |
| **`/kitchen`** | Kitchen Staff, Owner | **Yes** | `kitchen`, `owner`, `super_admin` | `enable_pos_kds = true` | `middleware.ts` + `AuthGuard` + PostgreSQL RLS (`restaurant_id = current_restaurant_id()`). |
| **`/admin`** | Restaurant Owner | **Yes** | `owner`, `super_admin` | `restaurants.is_active = true` | `middleware.ts` + `AuthGuard` + PostgreSQL RLS (`restaurant_id = current_restaurant_id()`). |
| **`/agency`** | Karobar Jadeed Admin | **Yes** | `super_admin` **only** | None | `middleware.ts` + `AuthGuard` + PostgreSQL RLS (`is_super_admin()`). |

- Unauthorized authenticated access (e.g., `cashier` navigating to `/admin` or `/agency`) renders an explicit **403 Permission Denied** state with a single CTA back to their allowed workspace.

---

## C. Database and Security

### C.1 Multi-Tenant Schema Gaps & Target Model
Building on `001_init_schema.sql` and `002_multi_theme_and_packages.sql`:
1. **`staff_users`:**
   - Make `auth_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE`.
   - Add `email TEXT`, `is_active BOOLEAN NOT NULL DEFAULT true`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`.
2. **`orders`:**
   - Add `UNIQUE (restaurant_id, order_code)`.
   - Expand `status` check to `('pending', 'preparing', 'ready', 'completed', 'cancelled')`.
   - Add `CHECK (order_type IN ('Dine-In', 'Takeaway', 'Delivery'))`.
   - Add `currency TEXT NOT NULL DEFAULT 'PKR' CHECK (currency IN ('PKR', 'AED', 'GBP', 'USD'))` (snapshot at order creation), `subtotal_amount NUMERIC(10,2) NOT NULL DEFAULT 0`, `discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0`, `tax_applied BOOLEAN NOT NULL DEFAULT true`, `service_applied BOOLEAN NOT NULL DEFAULT true`, `source TEXT NOT NULL DEFAULT 'qr_menu' CHECK (source IN ('qr_menu', 'online', 'pos'))`, `tracking_token UUID DEFAULT uuid_generate_v4()`, `settled_at TIMESTAMPTZ`, `settled_by UUID REFERENCES public.staff_users(id) ON DELETE SET NULL`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`.
3. **`order_items`:**
   - Add `restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE` (required for tenant-filtered Realtime subscriptions and direct RLS without expensive joins).
   - Add `currency TEXT NOT NULL DEFAULT 'PKR' CHECK (currency IN ('PKR', 'AED', 'GBP', 'USD'))` and `line_total NUMERIC(10,2) NOT NULL DEFAULT 0`.
4. **`order_payments` (New Table for Split Billing & Multi-Tender Settlement):**
   - Columns: `id`, `restaurant_id` (FK), `order_id` (FK), `payment_method` (`'Cash' | 'Card' | 'JazzCash / QR' | 'Other'`), `amount NUMERIC(10,2) CHECK (amount > 0)`, `currency`, `split_label` (e.g., `'Seat 1'`, `'50/50'`), `recorded_by` (FK `staff_users`), `created_at`.
5. **Uniqueness & Performance Indexes:**
   - `UNIQUE (restaurant_id, name)` on `categories`; `UNIQUE (restaurant_id, table_label)` on `restaurant_tables`.
   - Composite indexes on `(restaurant_id, status, created_at DESC)` for `orders`, `(restaurant_id, table_label)` partial index for open bills, `(restaurant_id, is_available)` for `menu_items`, and `(auth_user_id)` on `staff_users`.

### C.2 `restaurant_id`-Scoped RLS & `SECURITY DEFINER` Helpers
Create `STABLE SECURITY DEFINER` functions (`SET search_path = public`) to avoid recursive RLS lookups:
- `public.current_staff_role()` → returns active `staff_users.role` for `auth.uid()`.
- `public.current_restaurant_id()` → returns active `staff_users.restaurant_id` for `auth.uid()`.
- `public.is_super_admin()` → `current_staff_role() = 'super_admin'`.

| Table | `anon` (Public `/m/[slug]`) | `kitchen` | `cashier` | `owner` | `super_admin` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `restaurants` | `SELECT` (`is_active = true`) | `SELECT` own | `SELECT` own | `SELECT`, `UPDATE` own | `ALL` |
| `staff_users` | None | `SELECT` self | `SELECT` self | `ALL` own (cannot set `super_admin`) | `ALL` |
| `categories` | `SELECT` (active tenant) | `SELECT` own | `SELECT` own | `ALL` own | `ALL` |
| `menu_items` | `SELECT` (active tenant) | `SELECT`, `UPDATE` (`is_available`) own | `SELECT` own | `ALL` own | `ALL` |
| `restaurant_tables` | `SELECT` (`is_active = true`) | `SELECT` own | `SELECT` own | `ALL` own | `ALL` |
| `orders` | **RPC only** (no direct `SELECT`/`INSERT`) | `SELECT`, `UPDATE` (`status`) own | `SELECT`, `INSERT`, `UPDATE` own | `ALL` own | `ALL` |
| `order_items` | **RPC only** (no direct `SELECT`/`INSERT`) | `SELECT` own | `ALL` own | `ALL` own | `ALL` |
| `order_payments` | None | None | `SELECT`, `INSERT` own | `ALL` own | `ALL` |

### C.3 Public QR Menu Order Creation & Abuse Protection
Direct `anon` `INSERT` on `orders`/`order_items` allows price tampering (`unit_price: 0`), fake `completed` statuses, and spam.
- **Solution:** Replace direct `anon` inserts with a `SECURITY DEFINER` RPC `public.place_public_order(...)` (optionally fronted by `/api/public/orders` on Web):
  1. Validates `restaurants.is_active = true`; validates `enable_table_qr` + `restaurant_tables` for Dine-In, or `enable_delivery` + `delivery_address` for Delivery.
  2. **Server-Side Price Recalculation:** Ignores client prices; looks up `menu_items`, `portions`, and `addons` from DB scoped by `restaurant_id`, and computes `subtotal`, `service_charge_amount`, `tax_amount`, and `total_amount` using the tenant's `tax_rate` and `service_charge_rate`.
  3. Forces `status = 'pending'`, `discount_percent = 0`, and `currency = restaurant.currency`.
  4. **Abuse & Rate Limits:** Bounds item count (`1..50` lines, `qty 1..50`), enforces a DB sliding-window rate check (e.g., max 5 pending orders/minute per `(restaurant_id, table_label)` or `customer_phone`), and adds IP rate limiting at `/api/public/orders`.
  5. Returns `{ order_id, order_code, tracking_token, total_amount, currency }` so customers can poll `get_public_order_status(order_code, tracking_token)` without exposing other guests' orders.

### C.4 Supabase Storage Buckets
- **`restaurant-logos`** (public read, 2 MB max, `png/jpeg/webp/svg+xml`).
- **`menu-images`** (public read, 5 MB max, `png/jpeg/webp`).
- **Path Prefix Isolation:** `{restaurant_id}/{filename}`; RLS permits `INSERT`/`UPDATE`/`DELETE` only when `is_super_admin()` or (`current_staff_role() = 'owner'` AND `(storage.foldername(name))[1] = current_restaurant_id()::text`).

### C.5 Non-Destructive RLS Migration Plan (Not Executed)
1. **Stage A (Additive):** Add new schema columns, `order_payments`, indexes, helper functions, `place_public_order` / `get_public_order_status` RPCs, and Storage buckets (`003_schema_hardening_and_payments.sql`). Backfill `order_items.restaurant_id` from `orders`.
2. **Stage B (Auth & Client Cutover):** Deploy `/login`, `middleware.ts`, `StaffContext`, `place_public_order` client calls, and tenant-filtered Realtime subscriptions (`filter: 'restaurant_id=eq...'`).
3. **Stage C (Atomic Policy Swap):** In a single transaction (`004_strict_tenant_rls.sql`), drop all 13 `USING (true)` policies from `001_init_schema.sql` and create the strict RBAC + `restaurant_id` policies.
4. **Stage D (Verification):** Run automated cross-tenant and `anon` abuse tests against staging before production cutover.

---

## D. Missing and Broken Features

| Feature / Area | Current Behavior (Observed) | Target Production Behavior |
| :--- | :--- | :--- |
| **POS Persistence (`addToBill`, `changeQty`, `settle`)** | `PosTerminal.tsx` only calls `setOrders(...)` in React state; lost on refresh and invisible to KDS. | Persist every POS add, quantity edit, discount, and settlement to Supabase `orders`, `order_items`, and `order_payments` via atomic RPCs/queries with optimistic UI + error rollback. |
| **POS Split Bill (`enable_split_bill`)** | Flag exists in `FeatureFlags`, but no UI or DB logic exists. | Support Equal Split (`2..N` guests) and Split by Item in `PosTerminal.tsx`, recording multiple `order_payments` rows until balance reaches `0`. |
| **KDS `restaurant_id` Scoping** | `advanceOrderStatus` updates by `order_code` without `restaurant_id`; Realtime subscribes globally; `announcedOrderIds` is a module-level `Set` seeded with `INITIAL_ORDERS`. | Filter all queries, `UPDATE`s, and Realtime subscriptions by `restaurant_id`; reset/scope `announcedOrderIds` per authenticated `restaurant_id`. |
| **Multi-Currency `unit_price`** | `OrdersContext.tsx` writes `line.pricePKR` to `order_items.unit_price`; `supabase.ts` `toDualPrices` converts using hardcoded `PKR_PER_AED = 33.5`. | Store and display `price` / `unit_price` in the tenant's native `currency` (`PKR`, `AED`, `GBP`, `USD`) with zero cross-currency distortion. |
| **`delivery_address` Persistence** | `OrdersContext.tsx` omits `delivery_address` from `orders.insert(...)`, appending it to `notes` instead. | Persist `delivery_address` directly to `orders.delivery_address` (column added in `002_multi_theme_and_packages.sql`). |
| **Dish, Category, Table & Staff CRUD** | `AdminPanel.tsx` only has stock toggles, CSV import, and QR standees; no Dish/Category/Table/Staff CRUD UI or image upload. | Full CRUD workflows in `/admin` for Dishes (with Storage upload + Urdu name + portions/addons), Categories, Tables, and Staff (`staff_users`). |
| **Real DB-Backed KPIs** | `AdminPanel.tsx` adds hardcoded `baseRevenue` (`148500` PKR / `4280` AED / `1180`) and `46 + orders.length`. | Aggregate real `orders` (`status = 'completed'`) by date range (`Today`, `7d`, `30d`) directly from Supabase. |
| **Silent Demo Fallbacks & States** | `TenantContext`, `MenuContext`, `OrdersContext` silently fall back to `TENANTS`, `INITIAL_MENU`, `INITIAL_ORDERS`, `INITIAL_CART` on empty DB or error. | Remove all `INITIAL_*` runtime fallbacks. Expose explicit `isLoading`, `error`, and `refetch`; render **Loading/Skeleton**, **Empty**, and **Error** states. |

---

## E. Execution Blueprint (Priorities 5–7)

### Priority 5 — UI Redesign & Component Decomposition
- **Milestones:**
  1. Refactor `UnifiedRestaurantSaaS` out of app routes; create `/login` and role-gated layouts for `/pos`, `/kitchen`, `/admin`, `/agency`, and standalone `/m/[slug]`.
  2. Split monolithic components (`agency/page.tsx`, `CustomerMenuView.tsx`, `AdminPanel.tsx`, `PosTerminal.tsx`) into modular subcomponents under `src/features/*/components/`.
  3. Implement the Daylight SaaS Design System tokens, contrast-safe `--tenant-*` variables, persistent `/m/[slug]` order tracker, Split Bill modal UI, KDS 5-second Undo toast, Admin CRUD drawers, and all 7 UI states (Loading, Skeleton, Empty, Error, Success, Disabled, Permission Denied).
- **Dependencies:** Approved `ARCHITECTURE_AND_PRD.md` and `UI_UX_DESIGN_SYSTEM.md`.
- **Risks:** Breaking existing working flows (QR cart, KDS alerts, CSV importer, QR standee print) during decomposition. *Mitigation:* Preserve existing pure utils (`pos-billing/utils.ts`, `orders/utils.ts`, `admin/csv.ts`, `orders/alerts.ts`) untouched where valid.
- **Acceptance Criteria:** All routes match `UI_UX_DESIGN_SYSTEM.md`, zero demo switchers remain, and responsive checks pass on mobile (`390px`), tablet (`1024px`), and desktop (`1440px`).

### Priority 6 — Backend, Auth, RLS & Feature Implementation
- **Milestones:**
  1. Author migrations `003_schema_hardening_and_payments.sql` and `004_strict_tenant_rls.sql` (Storage buckets, `order_payments`, `place_public_order` RPC, `SECURITY DEFINER` helpers, strict RLS).
  2. Implement Supabase Auth (`/login`, `@supabase/ssr` `middleware.ts`, `StaffContext`) and remove all `INITIAL_*` demo fallbacks.
  3. Wire full Supabase persistence for POS (`addToBill`, `changeQty`, `settle`, `split_bill`), `restaurant_id`-scoped KDS updates, native multi-currency `unit_price`, `delivery_address`, real Admin KPIs, and Dish/Category/Table/Staff CRUD.
  4. Implement `PrintAdapter` abstraction and offline POS queue / Realtime reconnect resync.
- **Dependencies:** Priority 5 UI shells & components.
- **Risks:** RLS lockout on `/m/[slug]` public checkout or Realtime event drops. *Mitigation:* Staged migration (Stage A–D) and automated RLS integration tests.
- **Acceptance Criteria:** Zero `USING (true)` policies remain; cross-tenant queries return 0 rows; POS bills survive hard refresh; E2E QR -> KDS -> POS -> Admin KPI flow persists 100% in PostgreSQL.

### Priority 7 — QA Verification & Production Deployment
- **Milestones:**
  1. Add Vitest unit tests (bill math, currency, CSV parser, order utils, mappers) + Supabase RLS isolation tests + Playwright E2E suite.
  2. Run security audit (`tsc --noEmit`, `npm run lint`, bundle secret scan for `sb_secret_`/`service_role`, RBAC boundary checks).
  3. Configure `next.config.mjs` `BUILD_TARGET=web|android` split; deploy `pos.karobar-jadeed.com` on Cloudflare Pages/Workers (or VPS) and build/sync signed Capacitor Android APK/AAB for tablet testing.
- **Dependencies:** Priority 6 complete.
- **Risks:** Capacitor WebView printing quirks or `/m/[slug]` exclusion in Android static export. *Mitigation:* Physical/emulator tablet smoke test for Android `PrintManager` and `BUILD_TARGET=android` CI check.
- **Acceptance Criteria:** All unit, RLS, E2E, and security checks pass after the final edit; `pos.karobar-jadeed.com` serves dynamic `/m/<new-slug>` live; Android APK boots offline-capable staff shell and syncs with Supabase.
