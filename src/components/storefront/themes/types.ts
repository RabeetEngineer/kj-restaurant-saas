import { FeatureFlags, TenantConfig } from '@/features/tenants/types';
import { MenuItem } from '@/features/menu/types';
import { CartTotals, OrderItem } from '@/features/orders/types';

export interface StorefrontThemeProps {
  tenant: TenantConfig;
  featureFlags: FeatureFlags;
  menu: MenuItem[];
  filteredMenu: MenuItem[];
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  /**
   * True ONLY when tenant.enableTableQr is true AND a table parameter (?table=...)
   * or simulated scan is active. When false, all table badges/selectors are hidden
   * and the storefront operates purely in Online Delivery & Pickup Mode.
   */
  isTableQrMode: boolean;
  selectedTable: string;
  tables: string[];
  onSelectTable: (tbl: string) => void;
  onlineOrderMode: 'Delivery' | 'Takeaway';
  onSelectOnlineOrderMode: (mode: 'Delivery' | 'Takeaway') => void;
  cart: OrderItem[];
  cartTotals: CartTotals;
  onOpenCart: () => void;
  onAddItem: (item: MenuItem) => void;
  onCustomizeItem: (item: MenuItem) => void;
  onUpdateItemQty: (lineKey: string, delta: number) => void;
  hasOptions: (item: MenuItem) => boolean;
  getItemPrice: (item: { pricePKR: number; priceAED: number; price?: number }) => number;
  formatDisplayPrice: (amount: number) => string;
  standalone?: boolean;
}
