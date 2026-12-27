import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { createBrowserClient } from '@supabase/ssr';
import {
  CurrencyCode,
  FeatureFlags,
  MenuThemeId,
  SavedCustomer,
  TenantConfig,
} from '@/features/tenants/types';
import { MenuAddon, MenuItem, MenuPortion } from '@/features/menu/types';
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
  delivery_fee?: number | null;
  whatsapp_number: string;
  menu_theme?: MenuThemeId | null;
  enable_table_qr?: boolean | null;
  enable_pos_kds?: boolean | null;
  feature_flags: FeatureFlags & {
    menu_theme?: MenuThemeId;
    enable_table_qr?: boolean;
    enable_pos_kds?: boolean;
    city?: string;
    tagline?: string;
    delivery_fee?: number;
    waiters?: string[];
    saved_customers?: SavedCustomer[];
  };
  is_active: boolean;
  created_at: string;
}

export interface DbStaffUser {
  id: string;
  auth_user_id: string;
  restaurant_id: string;
  full_name: string;
  email?: string | null;
  role: 'super_admin' | 'owner' | 'cashier' | 'kitchen';
  is_active?: boolean;
  created_at: string;
}

export interface DbOrderPayment {
  id: string;
  restaurant_id: string;
  order_id: string;
  payment_method: 'Cash' | 'Card' | 'JazzCash / QR' | 'Other';
  amount: number;
  currency: CurrencyCode;
  split_label?: string | null;
  recorded_by?: string | null;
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
  categories?: { id?: string; name?: string | null } | null;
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
  badge?: string | null;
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
  delivery_address?: string | null;
  status: OrderStatus;
  notes: string | null;
  subtotal_amount?: number | null;
  discount_percent: number;
  discount_amount?: number | null;
  service_charge_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_method: string | null;
  payment_status?: 'unpaid' | 'paid' | null;
  amount_received?: number | null;
  change_due?: number | null;
  paid_at?: string | null;
  created_at: string;
  updated_at?: string | null;
  settled_at?: string | null;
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
  ? typeof window !== 'undefined'
    ? createBrowserClient(supabaseUrl, supabaseAnonKey)
    : createClient(supabaseUrl, supabaseAnonKey, {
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

export function sanitizeStorefrontTagline(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^smart digital dining & pos(\s+demo)?$/i.test(trimmed)) return '';
  return trimmed;
}

export function mapDbRestaurantToTenant(row: DbRestaurant): TenantConfig {
  const rawFlags = row.feature_flags || ({} as DbRestaurant['feature_flags']);
  const flags: FeatureFlags = {
    enable_portions: rawFlags.enable_portions ?? DEFAULT_FLAGS.enable_portions,
    enable_addons: rawFlags.enable_addons ?? DEFAULT_FLAGS.enable_addons,
    enable_delivery: rawFlags.enable_delivery ?? DEFAULT_FLAGS.enable_delivery,
    enable_split_bill: rawFlags.enable_split_bill ?? DEFAULT_FLAGS.enable_split_bill,
    dual_language_urdu: rawFlags.dual_language_urdu ?? DEFAULT_FLAGS.dual_language_urdu,
  };

  const validThemes: MenuThemeId[] = ['qsr', 'bbq_dark', 'desi_spotlight'];
  const rawTheme = row.menu_theme || rawFlags.menu_theme || 'qsr';
  const menuTheme: MenuThemeId = validThemes.includes(rawTheme as MenuThemeId)
    ? (rawTheme as MenuThemeId)
    : 'qsr';

  const enableTableQr =
    typeof row.enable_table_qr === 'boolean'
      ? row.enable_table_qr
      : typeof rawFlags.enable_table_qr === 'boolean'
      ? rawFlags.enable_table_qr
      : false;

  const enablePosKds =
    typeof row.enable_pos_kds === 'boolean'
      ? row.enable_pos_kds
      : typeof rawFlags.enable_pos_kds === 'boolean'
      ? rawFlags.enable_pos_kds
      : false;

  const rawFee = row.delivery_fee ?? rawFlags.delivery_fee;
  const deliveryFee =
    typeof rawFee === 'number' && Number.isFinite(rawFee) && rawFee > 0
      ? Math.round(rawFee)
      : 0;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: sanitizeStorefrontTagline(row.tagline) || sanitizeStorefrontTagline(rawFlags.tagline),
    city: (row.city || rawFlags.city || '').trim(),
    primary: row.primary_color || '#0B2559',
    accent: row.accent_color || '#059669',
    surface: row.surface_color || '#F4F8FB',
    currency: (row.currency as CurrencyCode) || 'PKR',
    taxRate: Number(row.tax_rate ?? 0),
    serviceChargeRate: Number(row.service_charge_rate ?? 0),
    deliveryFee,
    whatsapp: (row.whatsapp_number || '').trim(),
    logoText: row.logo_text || initialsFromName(row.name),
    logoUrl: row.logo_url || undefined,
    menuTheme,
    enableTableQr,
    enablePosKds,
    menu_theme: menuTheme,
    enable_table_qr: enableTableQr,
    enable_pos_kds: enablePosKds,
    waiters: Array.isArray(rawFlags.waiters)
      ? rawFlags.waiters.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
      : [],
    savedCustomers: Array.isArray(rawFlags.saved_customers)
      ? rawFlags.saved_customers.filter(
          (c): c is SavedCustomer => Boolean(c && typeof c.name === 'string' && c.name.trim().length > 0)
        )
      : [],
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
    row.categories?.name ||
    (row.category_id && categoryMap?.get(row.category_id)) ||
    'Uncategorized';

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
    prepTime: (row.prep_time || '').trim(),
    spice: (row.spice_level || '').trim(),
    popular: Boolean(row.is_popular),
    available: row.is_available !== false,
    badge: (row.badge || '').trim() || undefined,
    description: (row.description || '').trim(),
    image: (row.image_url || '').trim(),
    portions,
    addons,
  };
}

export function mapDbOrderToOrder(row: DbOrder, dbItems: DbOrderItem[]): Order {
  let createdMs = Date.now();
  if (row.created_at) {
    let normalized = row.created_at.trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/, '$1T$2');
    normalized = normalized.replace(/([+-]\d{2})$/, '$1:00');
    if (
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(normalized) &&
      !/(?:Z|z|[+-]\d{2}:?\d{2})$/.test(normalized)
    ) {
      normalized = `${normalized}Z`;
    }
    const parsed = Date.parse(normalized);
    if (!Number.isNaN(parsed)) createdMs = parsed;
  }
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
      price: unit,
      selectedPortion: it.selected_portion || undefined,
      selectedAddons: addonLabels.length > 0 ? addonLabels : undefined,
    };
  });

  const orderType: Order['orderType'] =
    row.order_type === 'Takeaway' || row.order_type === 'Delivery'
      ? row.order_type
      : 'Dine-In';

  let completedAt: number | undefined;
  if (row.status === 'completed' || row.status === 'ready') {
    const rawCompleted = row.settled_at || row.updated_at;
    if (rawCompleted) {
      let normDone = rawCompleted.trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/, '$1T$2');
      normDone = normDone.replace(/([+-]\d{2})$/, '$1:00');
      if (
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(normDone) &&
        !/(?:Z|z|[+-]\d{2}:?\d{2})$/.test(normDone)
      ) {
        normDone = `${normDone}Z`;
      }
      const parsedDone = Date.parse(normDone);
      if (!Number.isNaN(parsedDone)) completedAt = parsedDone;
    }
  }

  const rawPaymentStatus = row.payment_status;
  const paymentStatus: Order['paymentStatus'] =
    rawPaymentStatus === 'paid'
      ? 'paid'
      : rawPaymentStatus === 'unpaid'
      ? 'unpaid'
      : row.paid_at || row.settled_at
      ? 'paid'
      : 'unpaid';

  let paidAt: number | undefined;
  const rawPaidAt = row.paid_at || row.settled_at;
  if (rawPaidAt) {
    let normPaid = rawPaidAt.trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/, '$1T$2');
    normPaid = normPaid.replace(/([+-]\d{2})$/, '$1:00');
    if (
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(normPaid) &&
      !/(?:Z|z|[+-]\d{2}:?\d{2})$/.test(normPaid)
    ) {
      normPaid = `${normPaid}Z`;
    }
    const parsedPaid = Date.parse(normPaid);
    if (!Number.isNaN(parsedPaid)) paidAt = parsedPaid;
  }

  return {
    id: row.order_code || row.id,
    dbId: row.id,
    table: row.table_label || '',
    orderType,
    customerName: row.customer_name || 'Walk-In Guest',
    customerPhone: row.customer_phone || undefined,
    deliveryAddress: row.delivery_address || undefined,
    status: row.status || 'pending',
    paymentStatus,
    paymentMethod: row.payment_method || undefined,
    amountReceived:
      row.amount_received !== undefined && row.amount_received !== null
        ? Number(row.amount_received)
        : undefined,
    changeDue:
      row.change_due !== undefined && row.change_due !== null
        ? Number(row.change_due)
        : undefined,
    paidAt,
    subtotalAmount:
      row.subtotal_amount !== undefined && row.subtotal_amount !== null
        ? Number(row.subtotal_amount)
        : undefined,
    discountPercent:
      row.discount_percent !== undefined && row.discount_percent !== null
        ? Number(row.discount_percent)
        : undefined,
    discountAmount:
      row.discount_amount !== undefined && row.discount_amount !== null
        ? Number(row.discount_amount)
        : undefined,
    serviceChargeAmount:
      row.service_charge_amount !== undefined && row.service_charge_amount !== null
        ? Number(row.service_charge_amount)
        : undefined,
    taxAmount:
      row.tax_amount !== undefined && row.tax_amount !== null
        ? Number(row.tax_amount)
        : undefined,
    totalAmount:
      row.total_amount !== undefined && row.total_amount !== null
        ? Number(row.total_amount)
        : undefined,
    createdAtMinutesAgo: minutesAgo,
    createdAt: createdMs,
    completedAt,
    notes: row.notes || '',
    items,
  };
}
