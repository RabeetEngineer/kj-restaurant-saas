import { TenantConfig } from './types';

// ============================================================================
// WHITE-LABEL TENANT CONFIGURATIONS (Live Brand Switcher for Client Demos)
// ============================================================================
export const TENANTS: TenantConfig[] = [
  {
    id: 'kj-demo',
    slug: 'kj-demo',
    name: 'Karobar Jadeed Bistro',
    tagline: 'Smart Digital Dining & POS Demo',
    city: 'Lahore, Pakistan',
    primary: '#0B2559', // Deep Navy
    accent: '#059669',  // Emerald Green
    surface: '#F4F8FB', // Soft Sky Ivory
    currency: 'PKR',
    taxRate: 16,
    serviceChargeRate: 0,
    whatsapp: '923116343478',
    logoText: 'KJ',
    featureFlags: {
      enable_portions: true,
      enable_addons: true,
      enable_delivery: true,
      enable_split_bill: true,
      dual_language_urdu: true,
    },
    isActive: true,
  },
  {
    id: 'lahore-spice',
    slug: 'lahore-spice',
    name: 'Lahore Spice & Karahi',
    tagline: 'Authentic Heritage BBQ & Handi',
    city: 'MM Alam Road, Lahore',
    primary: '#991B1B', // Royal Crimson
    accent: '#D97706',  // Warm Saffron Gold
    surface: '#FFFBEB',
    currency: 'PKR',
    taxRate: 16,
    serviceChargeRate: 5,
    whatsapp: '923116343478',
    logoText: 'LS',
    featureFlags: {
      enable_portions: true,
      enable_addons: true,
      enable_delivery: false,
      enable_split_bill: true,
      dual_language_urdu: true,
    },
    isActive: true,
  },
  {
    id: 'dubai-saffron',
    slug: 'dubai-saffron',
    name: 'Dubai Saffron Lounge',
    tagline: 'Modern Arabic & Fusion Cuisine',
    city: 'Downtown Dubai, UAE',
    primary: '#0F766E', // Royal Teal
    accent: '#059669',  // Emerald
    surface: '#F0FDFA',
    currency: 'AED',
    taxRate: 5,
    serviceChargeRate: 10,
    whatsapp: '923116343478',
    logoText: 'DS',
    featureFlags: {
      enable_portions: true,
      enable_addons: true,
      enable_delivery: true,
      enable_split_bill: true,
      dual_language_urdu: false,
    },
    isActive: true,
  },
];
