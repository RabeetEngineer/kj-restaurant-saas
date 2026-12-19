# Karobar Jadeed — UI/UX Design System Specification

> **Status:** Planning-Only Specification (No code files modified)  
> **Product Owner:** Karobar Jadeed (`https://www.karobar-jadeed.com/`)  
> **Scope:** Design tokens, typography, white-label theming, screen-by-screen UX (Current vs. Proposed), responsive patterns (Android Capacitor tablets, Desktop, Mobile), and exhaustive UI states.

---

## A. Design Tokens & Foundation

### A.1 Daylight SaaS Color Palette
All operational surfaces (`/login`, `/pos`, `/kitchen`, `/admin`, `/agency`) and the default customer storefront use the **Daylight SaaS** foundation:

| Token Role | Hex | Tailwind / CSS Usage | Accessibility & Usage Notes |
| :--- | :--- | :--- | :--- |
| **Surface / Cards** | `#FFFFFF` | `bg-white` | Primary card, modal, and POS register surface |
| **App Background** | `#F4F8FB` | `--tenant-surface` / `bg-[#F4F8FB]` | Soft Sky Ivory canvas separating cards from page |
| **Default Brand Primary** | `#0B2559` | `--tenant-primary` / `bg-brand-primary` | Deep Navy; headers, primary CTAs, active rings (`>12:1` on white) |
| **Default Brand Accent** | `#059669` | `--tenant-accent` / `bg-brand-accent` | Emerald Green; success, live badges, add-to-cart CTAs |
| **Text Primary** | `#0F172A` | `text-slate-900` | Headings, dish titles, prices, totals |
| **Text Secondary** | `#475569` / `#64748B` | `text-slate-600` / `text-slate-500` | Subtitles, metadata, form labels |
| **Border Subtle** | `#E2E8F0` | `border-slate-200` | Card outlines, dividers, table rows |
| **Semantic Warning** | `#D97706` / `#F59E0B` | `amber-600` / `amber-500` | Preparing status, late-soon alerts |
| **Semantic Danger** | `#BE123C` / `#E11D48` | `rose-700` / `rose-600` | Sold out, late KDS tickets (`>=15m`), destructive actions |
| **Semantic Info** | `#0284C7` | `sky-600` | Ready-to-bill floor state, realtime sync |

### A.2 Tenant-Specific CSS Variable Overrides (White-Label Branding)
- **Current Foundation (`src/app/globals.css`, `tailwind.config.ts`):**
  ```css
  :root {
    --tenant-primary: #0B2559;
    --tenant-accent: #059669;
    --tenant-surface: #F4F8FB;
  }
  ```
  Mapped in `tailwind.config.ts` under `theme.extend.colors.brand.{primary, accent, surface}`.
- **Proposed Production Standard:**
  - Scope `--tenant-primary`, `--tenant-accent`, and `--tenant-surface` on the tenant root container so `/m/[slug]` SSR and staff shells apply branding without flash.
  - Add auto-computed contrast foreground tokens (`--tenant-on-primary`, `--tenant-on-accent` resolved to `#FFFFFF` or `#0F172A` via relative luminance) so light custom brand colors always meet WCAG AA contrast.
  - Replace hardcoded hexes inside `ItemCustomizer` and `CustomerMenuView` (`#059669`, `#18181B`, `#1E1B4B`) with theme-aware tokens (`--storefront-header-bg`, `--storefront-cta-bg`, `--storefront-cta-fg`).

### A.3 Typography System
Loaded via `next/font/google` in `src/app/layout.tsx`:
- **Headings (`--font-plus-jakarta`):** `Plus Jakarta Sans` (`600`, `700`, `800`) → `font-heading` / `font-sans`.
- **Body, Tabular Numbers & Receipts (`--font-inter`):** `Inter` (`400`, `500`, `600`, `700`) → `font-sans`, `font-mono` (pair with `tabular-nums` on all prices, timers, and POS totals).
- **Urdu Dual-Language (`--font-urdu`):** `Noto Nastaliq Urdu` (`400`, `700`) → `.font-urdu` with `dir="rtl"` and `line-height: 2.1` to prevent Nastaliq clipping.

| Token | Size / Line-Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| `display-lg` | `28px / 34px` (`text-2xl sm:text-3xl`) | `800` | Hero titles, login heading |
| `heading-lg` | `20px / 28px` (`text-xl`) | `800` | Section headers, KPI values (`text-2xl`) |
| `heading-md` | `16px / 24px` (`text-base`) | `800` | Card titles, modal headers, POS register title |
| `heading-sm` | `14px / 20px` (`text-sm`) | `800` | Dish titles, KDS table labels, nav items |
| `body-sm` | `12px / 18px` (`text-xs`) | `500`–`600` | Descriptions, form inputs, table cells |
| `label-xs` | `11px / 14px` (`text-[11px]`) | `700`–`800` | Badges, status pills, uppercase micro-labels (`10px`) |
| `urdu-dish` | `14px–16px / 2.1` | `700` | Urdu dish names (`dir="rtl"`, `.font-urdu`) |

### A.4 Spacing, Grids, Radii, Shadows & Component Standards
- **Spacing:** `4px` base grid (`p-3` 12px, `p-4` 16px, `p-5` 20px, `gap-4` 16px, `gap-5` 20px).
- **Containers:** Public `/m/[slug]` uses `max-w-5xl` (full-bleed mobile); Staff `/pos`, `/kitchen`, `/admin`, `/agency` use `max-w-7xl mx-auto px-4 sm:px-6`.
- **Grids:** KPI strip (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), POS (`lg:col-span-7` + `lg:col-span-5`), KDS (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`), Agency (`grid-cols-1 lg:grid-cols-3`).
- **Radii:** Cards/Modals `rounded-3xl` (`24px`), Inner panels `rounded-2xl` (`16px`), Inputs/Buttons `rounded-xl` (`12px`), Pills/Steppers `rounded-full`.
- **Elevation:** Cards `border border-slate-200 shadow-sm`; Sticky register/cart `shadow-md`/`shadow-lg`; Modals `shadow-2xl` over `bg-slate-900/60 backdrop-blur-xs`.
- **Touch & A11y:** Minimum `44×44px` touch targets on mobile/POS/KDS; `tabular-nums` for all `PKR`/`AED`/`GBP`/`USD` amounts; visible `focus-visible` rings; `role="dialog" aria-modal="true"` on modals.

---

## B. Screen-by-Screen UX (Current vs. Proposed)

### B.1 `/login` — Professional Authentication Experience
- **Current State:** Does not exist. Staff access `/pos`, `/kitchen`, `/admin`, `/agency` without login via `UnifiedRestaurantSaaS`.
- **Proposed UX:**
  - Centered Daylight SaaS card (`max-w-md`) on `#F4F8FB` with Karobar Jadeed badge (`#0B2559`) and `AgencyFooter`.
  - Email + Password sign-in form with inline validation, show/hide password toggle, and Forgot Password flow.
  - Optional 4–6 digit **Staff PIN Quick-Switch** modal on shared POS/KDS tablets after primary restaurant session sign-in.
  - Automatic role-based redirect (`super_admin -> /agency`, `owner -> /admin`, `cashier -> /pos`, `kitchen -> /kitchen`).
  - Zero demo credential quick-fill buttons in production.

### B.2 `/m/[slug]` — Public Customer Storefront
- **Current State:** `CustomerMenuView.tsx` renders `QsrTheme`, `BbqDarkTheme`, or `DesiSpotlightTheme` with Table QR (`?table=`) vs. Online Delivery/Pickup mode, `ItemCustomizer` bottom sheet, slide-over cart drawer, and a one-time confirmation modal. `QsrTheme` uses hardcoded `PROMO_SLIDES`.
- **Proposed UX:**
  - **QSR Theme (`qsr`):** Crisp `#FFFFFF` cards on `#F4F8FB`, tenant logo, Table/Delivery pill, search bar, category chips, 2-col Popular grid + compact Quick Bites list with tactile green `- 1 +` pill steppers. Promo banner is driven by tenant-configured promos (omitted when none exist).
  - **BBQ Dark Theme (`bbq_dark`):** High-contrast `#09090B` / `#18181B` surface with `#F59E0B` amber & `#EA580C` ember accents, story-style SVG category rings, and "Chef's Fire Pick" hero spotlight.
  - **Desi Spotlight Theme (`desi_spotlight`):** `#FFFFFF` surface with `#1E1B4B` Deep Indigo, `#F59E0B` Saffron, and `#E11D48` Rose accents, quick filter pills (`All`, `Spicy`, `Family`, `Bestsellers`), interactive Spotlight switcher, and `.font-urdu` subtitles when `dual_language_urdu` is enabled.
  - **Persistent Order Tracker:** Non-blocking sticky bottom pill (persisted per `restaurant_id` + `order_code` + `tracking_token` in `localStorage`) showing live status (`Received → Preparing → Ready → Completed`), expandable on tap without blocking menu browsing.
  - **Clean Public Chrome:** No demo tenant switchers or staff links.

### B.3 `/pos` — Counter POS Terminal
- **Current State:** `PosTerminal.tsx` implements a 12-column floor map + quick-add grid + sticky bill register with discount presets, tax/service toggles, payment modes (`Cash`, `Card`, `JazzCash / QR`), thermal receipt modal, and WhatsApp link—but mutations are local-only and `enable_split_bill` has no UI.
- **Proposed UX:**
  - **Two-Column Floor Map & Ordering:** Left (`lg:col-span-7`) houses the color-coded Table Floor Map (`Available` emerald, `In Kitchen` amber, `Ready to Bill` sky + `Takeaway`/`Delivery` tabs) and touch-friendly Quick-Add dish grid (`min-h-[64px]`). Right (`lg:col-span-5`) houses the sticky Live Bill Register with `tabular-nums` alignment, `- / +` steppers, and item removal.
  - **Split Bill Modal (when `enable_split_bill` is true):**
    - *Split Equally:* Choose `2`, `3`, `4`, or custom `N` guests; settle each share independently across `Cash` / `Card` / `JazzCash / QR`.
    - *Split by Item:* Assign line items to Seat/Bill A, B, C… with live recalculated subtotal, tax, and service charge per split.
  - **Receipt Experience:** 80mm thermal receipt preview (`#FFFEF8` paper, `font-mono`) with one-tap **Print Thermal** (`PrintAdapter` for Web & Android `PrintManager`) and **Send WhatsApp Bill**.

### B.4 `/kitchen` — Kitchen Display System (KDS)
- **Current State:** `KitchenDisplay.tsx` renders FIFO ticket cards, status filter tabs, Web Audio chimes, 15m late alerts, single-tap progression, and a collapsible `Recently served` recall list (seeded with `INITIAL_ORDERS`).
- **Proposed UX:**
  - **FIFO KDS Cards:** High-contrast daylight cards (`rounded-3xl`, `18px+` table/order headers, `tabular-nums` elapsed timer).
  - **Late Order Alerts:** Automatic escalation at `15m` (`#BE123C` crimson header, `LATE` badge, `ring-2 ring-rose-400`) + optional Web Audio chime.
  - **Recall & Undo:**
    - **5-Second Undo Toast:** Advancing any ticket displays a non-blocking Undo toast (`"Ticket #ORD-1045 marked Ready — Undo"`) to revert accidental taps immediately.
    - **Recently Served Drawer:** Expandable footer panel with `Recall to Ready`, strictly scoped to the restaurant's real DB orders.

### B.5 `/admin` — Restaurant Owner Portal
- **Current State:** `AdminPanel.tsx` has KPIs (with hardcoded `baseRevenue` + `46`), Theme/Package switcher, Online Orders queue, Stock In/Out toggles, `QrStandeeGenerator`, and `CsvMenuImporter`. Missing Dish/Category/Table/Staff CRUD.
- **Proposed UX:** Clean 5-tab workspace:
  1. **Overview & Analytics:** Real DB-backed KPIs (Revenue, Orders, Avg Order Value, Active Tables) with date-range filter (`Today`, `7 Days`, `30 Days`), Top Sellers, and Order Type split. Zero hardcoded baselines.
  2. **Menu & Categories (Dish CRUD + Category CRUD):** Category add/rename/reorder/delete; Dish search/filter + **Add/Edit Dish Drawer** (English & `.font-urdu` name, price in tenant currency, Supabase Storage image upload, spice level, portions & add-ons builders).
  3. **Tables & QR Standees (Table CRUD):** Add/rename/delete tables + `QrStandeeGenerator` for printable A4/table-tent QR standees.
  4. **Staff & Roles (Staff CRUD):** Create/invite `owner`, `cashier`, `kitchen` accounts, toggle active/suspended status.
  5. **Import/Export & Settings:** `CsvMenuImporter` + CSV export (menu & daily sales), storefront theme selector, tax/service rates, and package flags.

### B.6 `/agency` — Karobar Jadeed Super Admin
- **Current State:** `src/app/(super-admin)/agency/page.tsx` has a 3-column tenant card grid with inline color/currency/tax/theme/flag controls and a create/edit modal, but still shows a `"Demo Seed Fallback"` badge and lacks search/filter or owner account provisioning.
- **Proposed UX:**
  - Clean header with `Supabase Connected` health badge and Super Admin Sign Out.
  - Search bar (name, slug, city) + status filter (`All`, `Active`, `Suspended`) above the tenant grid.
  - 2-tab Onboarding Modal (`1. Brand, Theme & Currency`, `2. Initial Owner Account & Package Flags`).
  - Safe `Suspend / Reactivate` toggle and typed-slug confirmation dialog for permanent tenant deletion.

---

## C. Responsive Design & Touch Ergonomics

| Target Device | Breakpoint | Layout & Navigation Pattern |
| :--- | :--- | :--- |
| **Mobile** (`/m/[slug]`, `/login`) | `< 640px` | Single-column stack; bottom-sheet modals (`rounded-t-3xl`); sticky bottom cart/tracker bar with `pb-[env(safe-area-inset-bottom)]`; `no-scrollbar` category chips. |
| **Android Capacitor Tablets** (`/pos`, `/kitchen`) | `768px – 1024px` (`md`/`lg`) | POS: stacked or 12-col split in landscape (`1024px+`); KDS: 2–3 col ticket grid; `44×44px` minimum touch targets; zero hover-only controls. |
| **Desktop** (`/admin`, `/agency`, `/pos`, `/kitchen`) | `>= 1280px` (`xl`) | Full multi-column grids, sticky POS register (`lg:sticky lg:top-20`), `max-w-7xl` centered workspace. |

- **Responsive Navigation:** Public `/m/[slug]` uses top brand bar + category chips; Staff routes use a compact, role-filtered top bar (only showing modules the user's `role` and tenant `enable_pos_kds` allow) with connectivity status indicator (`Live` / `Reconnecting` / `Offline`).

---

## D. Exhaustive UI States

Every data-driven screen must implement all 7 states explicitly—**never** falling back to `INITIAL_MENU`, `INITIAL_ORDERS`, or hardcoded revenue:

| State | Visual & Behavioral Standard |
| :--- | :--- |
| **Loading** | Centered spinner (`border-brand-primary`) with concise context label (`Loading menu…`, `Verifying session…`). |
| **Skeleton** | `animate-pulse` `rounded-3xl` placeholders matching exact card/grid geometry (4 KPI skeletons, 6 dish skeletons, 3 KDS ticket skeletons) to prevent layout shift. |
| **Empty** | Dashed `border-slate-300 rounded-3xl` container with domain icon, clear heading (`No dishes yet`, `No active tickets`), and primary action CTA (`Add First Dish`, `Import CSV`). |
| **Error** | `bg-rose-50 border-rose-200 text-rose-800 rounded-2xl` banner/card with human-readable message and **Retry** button (`onClick={refetch}`). |
| **Success** | Non-blocking toast (`bg-emerald-600 text-white`) auto-dismissing in `3–4s`, plus inline confirmation checkmarks on settled bills / placed orders. |
| **Disabled** | `opacity-50 cursor-not-allowed` with explicit reason badge (`Sold Out`, `Storefront Paused`, or in-flight submit spinner). |
| **Permission Denied** | Clean `403` Daylight card (`ShieldAlert` icon, role-specific explanation) with a single **Return to Workspace** CTA pointing to the user's allowed home route. |
