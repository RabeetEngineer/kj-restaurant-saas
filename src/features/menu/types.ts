export interface MenuPortion {
  label: string;
  pricePKR: number;
  priceAED: number;
}

export interface MenuAddon {
  label: string;
  pricePKR: number;
  priceAED: number;
}

export interface MenuItem {
  id: string;
  name: string;
  nameUrdu?: string;
  category: string;
  pricePKR: number;
  priceAED: number;
  prepTime: string;
  spice: string;
  popular: boolean;
  available: boolean;
  description: string;
  image: string;
  /** Optional highlight badge configured in Admin ('Trending' | 'Hot' | 'Chef Special' | 'Best Seller' | 'New'). */
  badge?: string;
  portions?: MenuPortion[];
  addons?: MenuAddon[];
}

export const DISH_BADGE_OPTIONS = [
  'Trending',
  'Hot',
  'Chef Special',
  'Best Seller',
  'New',
] as const;
