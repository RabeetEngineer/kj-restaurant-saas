# Karobar Jadeed Restaurant SaaS — Workspace Engineering Rules

## 1. Phased Execution Gate (Mandatory)
- **NO implementation coding** (`src/`, `supabase/`, `android/`, `next.config.mjs`) is permitted until:
  1. Complete Architecture & PRD (Step 3) is reviewed and approved by the user.
  2. Complete UI/UX Design System (Step 4) is reviewed and approved by the user.
- Every phase requires explicit user approval before moving to the next phase.

## 2. Brand & Design Standards
- **Product Owner:** Karobar Jadeed (`https://www.karobar-jadeed.com/`).
- **Daylight SaaS Palette:**
  - Surface / Cards: `#FFFFFF` (Pure White)
  - App Background: `#F4F8FB` (Soft Sky Ivory)
  - Default Brand Primary: `#0B2559` (Deep Navy)
  - Default Brand Accent: `#059669` (Emerald Green)
  - Tenant storefronts override `--tenant-primary`, `--tenant-accent`, and `--tenant-surface` dynamically per restaurant slug.
- **Typography:** `Plus Jakarta Sans` (headings), `Inter` (tabular numbers/pricing/receipts), `Noto Nastaliq Urdu` (`.font-urdu` for Urdu dish names & taglines).
- **Multi-Currency:** First-class support for `PKR`, `AED`, `GBP`, and `USD` with accurate per-tenant currency storage and formatting.

## 3. Multi-Tenant Security & Data Integrity
- **Strict `restaurant_id` Isolation:** Every database query, mutation, Realtime subscription, and Storage path must be scoped by `restaurant_id` and enforced by PostgreSQL Row-Level Security (RLS).
- **Zero Hardcoded Demo Fallbacks:** Never fall back to `INITIAL_MENU`, `INITIAL_ORDERS`, or mock revenue baselines when a real tenant has empty data. Render explicit loading, empty, and error states.
- **No Exposed Secrets:** Never place `sb_secret_`, `service_role`, or private API keys under `NEXT_PUBLIC_*` environment variables.
- **Role-Based Access Control (RBAC):** Enforce `super_admin`, `owner`, `cashier`, and `kitchen` roles via Supabase Auth + `staff_users`. Public unauthenticated access is restricted to `/m/[slug]` storefront browsing and customer order placement.
