export type CurrencyCode = 'PKR' | 'AED' | 'GBP' | 'USD';

export type MenuThemeId = 'qsr' | 'bbq_dark' | 'desi_spotlight';

export interface FeatureFlags {
  enable_portions: boolean;
  enable_addons: boolean;
  enable_delivery: boolean;
  enable_split_bill: boolean;
  dual_language_urdu: boolean;
}

export interface SavedCustomer {
  name: string;
  phone?: string;
  address?: string;
}

export interface TenantPromo {
  tag: string;
  title: string;
  badge: string;
  bgFrom?: string;
  bgTo?: string;
}

export interface TenantConfig {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  city: string;
  primary: string;
  accent: string;
  surface: string;
  currency: CurrencyCode;
  taxRate: number;
  serviceChargeRate: number;
  deliveryFee?: number;
  whatsapp: string;
  logoText: string;
  logoUrl?: string;
  /** Optional tenant-configured storefront promos (no hardcoded fallback). */
  promos?: TenantPromo[];
  /** Active storefront visual theme ('qsr' | 'bbq_dark' | 'desi_spotlight'). Default: 'qsr'. */
  menuTheme: MenuThemeId;
  /** Enable Dine-In Table QR badges & table selector. Default: false. */
  enableTableQr: boolean;
  /** Enable Kitchen KDS & Counter POS modules. Default: false. */
  enablePosKds: boolean;
  /** Database column snake_case mirrors for direct compatibility */
  menu_theme?: MenuThemeId;
  enable_table_qr?: boolean;
  enable_pos_kds?: boolean;
  /** Name-only service staff / waiters persisted in feature_flags JSONB. */
  waiters?: string[];
  /** Saved POS customers persisted in feature_flags JSONB (tenant-scoped). */
  savedCustomers?: SavedCustomer[];
  featureFlags: FeatureFlags;
  isActive: boolean;
}

export interface ToastMessage {
  title: string;
  subtitle: string;
  type?: 'success' | 'info' | 'warning' | 'error';
}
