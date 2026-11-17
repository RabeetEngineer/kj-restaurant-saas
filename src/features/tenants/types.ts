export type CurrencyCode = 'PKR' | 'AED' | 'GBP' | 'USD';

export interface FeatureFlags {
  enable_portions: boolean;
  enable_addons: boolean;
  enable_delivery: boolean;
  enable_split_bill: boolean;
  dual_language_urdu: boolean;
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
  whatsapp: string;
  logoText: string;
  logoUrl?: string;
  featureFlags: FeatureFlags;
  isActive: boolean;
}

export interface ToastMessage {
  title: string;
  subtitle: string;
  type?: 'success' | 'info' | 'warning' | 'error';
}
