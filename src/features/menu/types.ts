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
  portions?: MenuPortion[];
  addons?: MenuAddon[];
}
