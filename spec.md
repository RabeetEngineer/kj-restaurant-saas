```md
# Master Engineering Specification: White-Label Restaurant QR Menu, KDS & POS SaaS (Web + Android)
**Product Owner:** Karobar Jadeed (`https://www.karobar-jadeed.com/` | WhatsApp: `0311-6343478`)
**Urdu Signature:** اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے

---

## 1. Objective & Architecture
Build an enterprise-grade, multi-tenant **White-Label Restaurant QR Menu, Kitchen Display System (KDS), Counter POS & Owner Analytics** platform from a **single codebase** that runs on:
1. **Web (Browser / Desktop POS / Mobile QR Web)** via **Next.js (App Router) + TypeScript + Tailwind CSS**
2. **Android Native App (`.apk` / `.aab`)** via **Capacitor (`@capacitor/android`)**

---

## 2. Tech Stack & Folder Structure
Use strict TypeScript and a feature-based modular architecture:

```text
kj-restaurant-saas/
├── src/
│   ├── app/
│   │   ├── (public)/m/[slug]/         # Customer QR Digital Menu (No login required)
│   │   ├── (dashboard)/kitchen/       # Live Kitchen Display System (KDS)
│   │   ├── (dashboard)/pos/           # Counter POS & WhatsApp Billing Terminal
│   │   ├── (dashboard)/admin/         # Restaurant Owner Admin (Menu CSV, Branding, QR, Reports)
│   │   └── (super-admin)/agency/      # Karobar Jadeed Super Admin (Tenant Onboarding & Feature Flags)
│   ├── features/
│   │   ├── tenants/                   # Multi-tenant White-Label branding (Logo, Colors, Currency, Tax, Feature Flags)
│   │   ├── menu/                      # Categories, Dishes, Portions (Half/Full), Add-ons, CSV Bulk Importer
│   │   ├── orders/                    # Cart state, Supabase Realtime order sync, KDS status machine
│   │   └── pos-billing/               # Table status grid, Discounts, GST, Thermal Receipt, WhatsApp Bill
│   ├── shared/
│   │   ├── components/ui/             # Reusable enterprise SaaS UI primitives
│   │   └── lib/supabase.ts            # Supabase client & typed helpers
├── supabase/
│   └── migrations/001_init_schema.sql # Multi-tenant PostgreSQL schema + RLS policies
├── capacitor.config.ts                # Android native build configuration
└── package.json
```

---

## 3. Design System & White-Label Brand Rules
- **Theme Aesthetic:** Clean international SaaS daylight UI (`#FFFFFF` Pure White cards, `#F4F8FB` Soft Sky Ivory background).
- **Default Brand Palette (Karobar Jadeed):** Primary `#0B2559` (Deep Navy), Accent `#059669` (Emerald Green).
- **Dynamic White-Label Support:** Load `primary_color`, `accent_color`, `currency` (`PKR`, `AED`, `GBP`, `USD`), `tax_rate`, `service_charge_rate`, `whatsapp_number`, and `feature_flags` dynamically per tenant slug.
- **Typography & Icons:** `Plus Jakarta Sans` for headings, `Inter` for tabular pricing/receipts, `Noto Nastaliq Urdu` for Urdu tagline support, and `lucide-react` for all icons.

---

## 4. Supabase PostgreSQL Database Schema (`001_init_schema.sql`)
Create the following tables with Row-Level Security (RLS) scoped by `restaurant_id`:
1. `restaurants` (`id`, `name`, `slug`, `logo_url`, `primary_color`, `accent_color`, `currency`, `tax_rate`, `service_charge_rate`, `whatsapp_number`, `feature_flags` [JSONB: `enable_portions`, `enable_addons`, `enable_delivery`, `enable_split_bill`, `dual_language_urdu`], `is_active`, `created_at`)
2. `staff_users` (`id`, `auth_user_id`, `restaurant_id`, `full_name`, `role` [`super_admin`, `owner`, `cashier`, `kitchen`], `created_at`)
3. `categories` (`id`, `restaurant_id`, `name`, `name_urdu`, `sort_order`)
4. `menu_items` (`id`, `restaurant_id`, `category_id`, `name`, `name_urdu`, `description`, `price`, `portions` [JSONB e.g. `[{"label":"Half","price":1500},{"label":"Full","price":2850}]`], `addons` [JSONB e.g. `[{"label":"Extra Cheese","price":150}]`], `prep_time`, `spice_level`, `image_url`, `is_popular`, `is_available`)
5. `restaurant_tables` (`id`, `restaurant_id`, `table_label`, `is_active`)
6. `orders` (`id`, `restaurant_id`, `order_code`, `table_label`, `order_type`, `customer_name`, `customer_phone`, `status` [`pending`, `preparing`, `ready`, `completed`], `notes`, `discount_percent`, `service_charge_amount`, `tax_amount`, `total_amount`, `payment_method`, `created_at`)
7. `order_items` (`id`, `order_id`, `menu_item_id`, `item_name`, `selected_portion`, `selected_addons` [JSONB], `quantity`, `unit_price`)

Enable **Supabase Realtime** on `orders` and `menu_items` so:
- Customer QR orders appear immediately on Kitchen KDS and Counter POS without page refresh.
- Owner "Sold Out" toggles immediately disable items on active Customer QR menus.

---

## 5. Admin Panel Architecture (2-Level Role Access)
1. **Level 1 — Karobar Jadeed Super Admin (`/agency`):**
   - Only accessible by Karobar Jadeed agency admins.
   - Create new restaurant tenants, set subscription status (`Active`/`Suspended`), configure custom brand colors/logos, and toggle per-client `feature_flags` (Portions, Add-ons, Delivery, Service Charge, Urdu Dual-Language).
2. **Level 2 — Restaurant Owner Admin (`/admin`):**
   - Protected by Supabase Auth + RLS (each owner only sees their own restaurant).
   - **Menu Manager:** Add/edit dishes, upload food photos to Supabase Storage, configure Half/Full portions & add-ons, toggle "In Stock / Sold Out", and **Bulk Import Menu via CSV/Excel** (`Category, Name, Price, Description, PrepTime, SpiceLevel`) + downloadable sample CSV template.
   - **Table & QR Studio:** Add/remove tables and export print-ready branded QR tent cards.
   - **Staff & Sales Reports:** Create Cashier/Kitchen logins and view daily revenue, payment mode split, and top-selling items.

---

## 6. Step-by-Step Execution Prompts for Google Antigravity
Run these 4 prompts sequentially inside your local `kj-restaurant-saas` folder in Google Antigravity:

1. **Sprint 1 (Init & Design System):**
   > "Read `SPEC.md`. Initialize a Next.js 14+ App Router project with TypeScript and Tailwind CSS. Create the modular folder structure (`features/tenants`, `features/menu`, `features/orders`, `features/pos-billing`), configure Plus Jakarta Sans & Inter fonts, install `lucide-react`, and build the dynamic White-Label Tenant Theme & Feature-Flags Provider."
2. **Sprint 2 (Customer QR Menu, Portions & Cart):**
   > "Implement the Customer QR Digital Menu route `/m/[slug]` with table selector (`?table=Table+05`), category pills, live search, food cards with Half/Full portion & add-on selectors (controlled by `feature_flags`), and slide-over Cart drawer with kitchen instructions and tax/service-charge calculation."
3. **Sprint 3 (Kitchen KDS & Counter POS):**
   > "Implement `/kitchen` (live KDS order cards with status progression `pending -> preparing -> ready -> completed`) and `/pos` (2-column floor table grid + quick item add + live bill register with discount %, GST toggle, Thermal print modal, and 1-click WhatsApp formatted receipt link)."
4. **Sprint 4 (Admin Panels, CSV Menu Importer, Supabase & Android APK):**
   > "Generate `supabase/migrations/001_init_schema.sql` with RLS and seed data, implement `/admin` (Menu CRUD, CSV Bulk Menu Importer, QR generator, Sales KPIs) and `/agency` (Karobar Jadeed Super Admin tenant & feature-flag manager), connect Supabase Realtime subscriptions, and configure `@capacitor/core` + `@capacitor/android` in `capacitor.config.ts` so `npm run build && npx cap sync android` produces a ready-to-compile Android Studio project."```