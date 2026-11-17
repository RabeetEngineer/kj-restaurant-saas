import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CurrencyCode, FeatureFlags, TenantConfig } from '@/features/tenants/types';
import { MenuAddon, MenuItem, MenuPortion } from '@/features/menu/types';
import { FALLBACK_DISH_IMAGE } from '@/features/menu/constants';
import { Order, OrderItem, OrderStatus } from '@/features/orders/types';

export interface DbRestaurant {
  id: string;
  name: string;
  slug: string;
  tagline?: string | null;
  city?: string | null;
  logo_text?: string | null;
  logo_url: string | null;
  primary_color: string;
  accent_color: string;
  surface_color?: string | null;
  currency: CurrencyCode;
  tax_rate: number;
  service_charge_rate: number;
  whatsapp_number: string;
  feature_flags: FeatureFlags;
  is_active: boolean;
  created_at: string;
}

export interface DbStaffUser {
  id: string;
  auth_user_id: string;
  restaurant_id: string;
  full_name: string;
  role: 'super_admin' | 'owner' | 'cashier' | 'kitchen';
  created_at: string;
}

export interface DbCategory {
  id: string;
  restaurant_id: string;
  name: string;
  name_urdu: string | null;
  sort_order: number;
}

export interface DbPortionJson {
  label: string;
  price?: number;
  pricePKR?: number;
  priceAED?: number;
}

export interface DbAddonJson {
  label: string;
  price?: number;
  pricePKR?: number;
  priceAED?: number;
}

export interface DbMenuItem {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  category_name?: string | null;
  name: string;
  name_urdu: string | null;
  description: string | null;
  price: number;
  portions: DbPortionJson[] | null;
  addons: DbAddonJson[] | null;
  prep_time: string | null;
  spice_level: string | null;
  image_url: string | null;
  is_popular: boolean;
  is_available: boolean;
}

export interface DbRestaurantTable {
  id: string;
  restaurant_id: string;
  table_label: string;
  is_active: boolean;
}

export interface DbOrder {
  id: string;
  restaurant_id: string;
  order_code: string;
  table_label: string;
  order_type: string;
  customer_name: string;
  customer_phone: string | null;
  status: OrderStatus;
  notes: string | null;
  discount_percent: number;
  service_charge_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_method: string | null;
  created_at: string;
}

export interface DbOrderItem {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  item_name: string;
  selected_portion: string | null;
  selected_addons: Array<{ label: string; price?: number } | string> | null;
  quantity: number;
  unit_price: number;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

const DEFAULT_FLAGS: FeatureFlags = {
  enable_portions: true,
  enable_addons: true,
  enable_delivery: true,
  enable_split_bill: true,
  dual_language_urdu: true,
};

function initialsFromName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'KJ';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function mapDbRestaurantToTenant(row: DbRestaurant): TenantConfig {
  const flags: FeatureFlags = {
    ...DEFAULT_FLAGS,
    ...(row.feature_flags || {}),
  };
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline || 'Smart Digital Dining & POS',
    city: row.city || 'Lahore, Pakistan',
    primary: row.primary_color || '#0B2559',
    accent: row.accent_color || '#059669',
    surface: row.surface_color || '#F4F8FB',
    currency: (row.currency as CurrencyCode) || 'PKR',
    taxRate: Number(row.tax_rate ?? 16),
    serviceChargeRate: Number(row.service_charge_rate ?? 0),
    whatsapp: row.whatsapp_number || '923116343478',
    logoText: row.logo_text || initialsFromName(row.name),
    logoUrl: row.logo_url || undefined,
    featureFlags: flags,
    isActive: row.is_active !== false,
  };
}

const PKR_PER_AED = 33.5;

function toDualPrices(
  rawPrice: number,
  pkr?: number,
  aed?: number
): { pricePKR: number; priceAED: number } {
  const base = Number(rawPrice) || 0;
  const pricePKR = pkr !== undefined ? Number(pkr) : Math.round(base);
  const priceAED =
    aed !== undefined ? Number(aed) : Math.max(1, Math.round(pricePKR / PKR_PER_AED));
  return { pricePKR, priceAED };
}

export function mapDbMenuItemToMenuItem(
  row: DbMenuItem,
  categoryMap?: Map<string, string>
): MenuItem {
  const category =
    row.category_name ||
    (row.category_id && categoryMap?.get(row.category_id)) ||
    'Signature Karahi & BBQ';

  const { pricePKR, priceAED } = toDualPrices(Number(row.price));

  const portions: MenuPortion[] | undefined = Array.isArray(row.portions) && row.portions.length > 0
    ? row.portions.map((p) => {
        const dual = toDualPrices(p.price ?? p.pricePKR ?? 0, p.pricePKR, p.priceAED);
        return {
          label: p.label,
          pricePKR: dual.pricePKR,
          priceAED: dual.priceAED,
        };
      })
    : undefined;

  const addons: MenuAddon[] | undefined = Array.isArray(row.addons) && row.addons.length > 0
    ? row.addons.map((a) => {
        const dual = toDualPrices(a.price ?? a.pricePKR ?? 0, a.pricePKR, a.priceAED);
        return {
          label: a.label,
          pricePKR: dual.pricePKR,
          priceAED: dual.priceAED,
        };
      })
    : undefined;

  return {
    id: row.id,
    name: row.name,
    nameUrdu: row.name_urdu || undefined,
    category,
    pricePKR,
    priceAED,
    prepTime: row.prep_time || '15 mins',
    spice: row.spice_level || 'Medium',
    popular: Boolean(row.is_popular),
    available: row.is_available !== false,
    description: row.description || 'Freshly prepared in our kitchen.',
    image: row.image_url || FALLBACK_DISH_IMAGE,
    portions,
    addons,
  };
}

export function mapDbOrderToOrder(row: DbOrder, dbItems: DbOrderItem[]): Order {
  const createdMs = row.created_at ? new Date(row.created_at).getTime() : Date.now();
  const minutesAgo = Math.max(0, Math.floor((Date.now() - createdMs) / 60000));

  const items: OrderItem[] = dbItems.map((it) => {
    const unit = Number(it.unit_price) || 0;
    const { pricePKR, priceAED } = toDualPrices(unit);
    const addonLabels = Array.isArray(it.selected_addons)
      ? it.selected_addons.map((a) => (typeof a === 'string' ? a : a.label)).filter(Boolean)
      : [];
    const lineKey = [
      it.menu_item_id || it.id,
      it.selected_portion || '',
      [...addonLabels].sort().join('+'),
    ].join('|');
    return {
      id: it.menu_item_id || it.id,
      lineKey,
      name: it.item_name,
      qty: Number(it.quantity) || 1,
      pricePKR,
      priceAED,
      selectedPortion: it.selected_portion || undefined,
      selectedAddons: addonLabels.length > 0 ? addonLabels : undefined,
    };
  });

  const orderType: Order['orderType'] =
    row.order_type === 'Takeaway' || row.order_type === 'Delivery'
      ? row.order_type
      : 'Dine-In';

  return {
    id: row.order_code || row.id,
    table: row.table_label || 'Table 01',
    orderType,
    customerName: row.customer_name || 'Walk-In Guest',
    customerPhone: row.customer_phone || undefined,
    status: row.status || 'pending',
    createdAtMinutesAgo: minutesAgo,
    createdAt: createdMs,
    notes: row.notes || '',
    items,
  };
}
