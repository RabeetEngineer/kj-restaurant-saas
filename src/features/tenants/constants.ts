import { MenuThemeId, TenantConfig } from './types';

export interface StorefrontThemeOption {
  id: MenuThemeId;
  name: string;
  subtitle: string;
  badge: string;
  bgPreview: string;
  accentPreview: string;
  secondaryPreview: string;
  textPreview: string;
}

export const STOREFRONT_THEMES: StorefrontThemeOption[] = [
  {
    id: 'qsr',
    name: 'Jade Heritage Signature',
    subtitle: 'Warm Ivory & Deep Jade Green • Bilingual Cards • Clean Tactile Steppers',
    badge: 'Default • Modern Hospitality',
    bgPreview: '#F6F7F3',
    accentPreview: '#176B52',
    secondaryPreview: '#103A2D',
    textPreview: '#202C26',
  },
  {
    id: 'bbq_dark',
    name: 'Obsidian Live BBQ & Grill',
    subtitle: 'Deep Obsidian Black & Warm Amber Gold • Glowing Story Categories • Glass Rows',
    badge: 'Image 2 • Steakhouses & BBQ',
    bgPreview: '#09090B',
    accentPreview: '#F59E0B',
    secondaryPreview: '#18181B',
    textPreview: '#FFFFFF',
  },
  {
    id: 'desi_spotlight',
    name: 'Desi Spotlight & Family Hall',
    subtitle: 'Sunlight White, Royal Coral Red & Deep Indigo • 4.9★ Dish Spotlight • Add-ons Dock',
    badge: 'Image 3 • Karahi & Fine Desi',
    bgPreview: '#FFFFFF',
    accentPreview: '#E11D48',
    secondaryPreview: '#1E1B4B',
    textPreview: '#1E1B4B',
  },
];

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
    primary: '#176B52', // Jade Heritage
    accent: '#176B52',  // Primary Jade
    surface: '#F6F7F3', // Warm Ivory Canvas
    currency: 'PKR',
    taxRate: 16,
    serviceChargeRate: 0,
    whatsapp: '923116343478',
    logoText: 'KJ',
    menuTheme: 'qsr',
    enableTableQr: true,
    enablePosKds: true,
    menu_theme: 'qsr',
    enable_table_qr: true,
    enable_pos_kds: true,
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
    menuTheme: 'bbq_dark',
    enableTableQr: true,
    enablePosKds: true,
    menu_theme: 'bbq_dark',
    enable_table_qr: true,
    enable_pos_kds: true,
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
    menuTheme: 'desi_spotlight',
    enableTableQr: false,
    enablePosKds: false,
    menu_theme: 'desi_spotlight',
    enable_table_qr: false,
    enable_pos_kds: false,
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
