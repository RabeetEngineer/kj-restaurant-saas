import { FeatureFlags, TenantConfig } from '@/features/tenants/types';
import { CategoryRecord } from '@/features/menu/MenuContext';
import { MenuItem } from '@/features/menu/types';
import { CartTotals, OrderItem } from '@/features/orders/types';

export type StorefrontMode = 'Dine-In' | 'Delivery' | 'Takeaway';

export interface StorefrontThemeProps {
  tenant: TenantConfig;
  featureFlags: FeatureFlags;
  menu: MenuItem[];
  filteredMenu: MenuItem[];
  categories: string[];
  categoryRecords?: CategoryRecord[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  /** True only when Table QR is enabled and an active dining table is selected. */
  isTableQrMode: boolean;
  orderMode: StorefrontMode;
  availableModes: StorefrontMode[];
  onSelectOrderMode: (mode: StorefrontMode) => void;
  diningTables: string[];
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
