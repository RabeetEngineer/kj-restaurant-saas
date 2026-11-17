import { MenuItem } from './types';

// ============================================================================
// INITIAL MENU CATALOG (Curated High-Resolution Photography & Rich Metadata)
// ============================================================================
export const INITIAL_MENU: MenuItem[] = [
  {
    id: 'm1',
    name: 'Signature Mutton Shinwari Karahi',
    nameUrdu: 'مٹن شنواری کڑاہی',
    category: 'Signature Karahi & BBQ',
    pricePKR: 2850,
    priceAED: 85,
    prepTime: '22 mins',
    spice: 'Medium Spicy',
    popular: true,
    available: true,
    description:
      'Tender lamb cooked in traditional iron wok with fresh tomatoes, green chilies, and cracked black pepper.',
    image:
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
    portions: [
      { label: 'Half', pricePKR: 1500, priceAED: 48 },
      { label: 'Full', pricePKR: 2850, priceAED: 85 },
    ],
    addons: [
      { label: 'Garlic Naan (2 Pcs)', pricePKR: 180, priceAED: 8 },
      { label: 'Fresh Mint Raita', pricePKR: 120, priceAED: 5 },
    ],
  },
  {
    id: 'm2',
    name: 'Charcoal Chicken Malai Boti Platter',
    nameUrdu: 'چکن ملائی بوٹی پلیٹر',
    category: 'Signature Karahi & BBQ',
    pricePKR: 1450,
    priceAED: 48,
    prepTime: '18 mins',
    spice: 'Mild & Creamy',
    popular: true,
    available: true,
    description:
      'Succulent boneless chicken cubes marinated in cream cheese, cardamom, and white pepper grilled over live charcoal.',
    image:
      'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=600&q=80',
    portions: [
      { label: 'Half (6 Pcs)', pricePKR: 850, priceAED: 28 },
      { label: 'Full (12 Pcs)', pricePKR: 1450, priceAED: 48 },
    ],
    addons: [
      { label: 'Extra Cheese Dip', pricePKR: 150, priceAED: 6 },
      { label: 'Puri Paratha', pricePKR: 140, priceAED: 6 },
    ],
  },
  {
    id: 'm3',
    name: 'Reshmi Seekh Kabab (6 Pcs)',
    nameUrdu: 'ریشمی سیخ کباب',
    category: 'Signature Karahi & BBQ',
    pricePKR: 1180,
    priceAED: 38,
    prepTime: '15 mins',
    spice: 'Spicy',
    popular: false,
    available: true,
    description:
      'Hand-minced spiced beef & chicken skewers served with mint chutney and warm garlic naan.',
    image:
      'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm4',
    name: 'Truffle Smash Double Beef Burger',
    nameUrdu: 'ٹرفل ڈبل بیف برگر',
    category: 'Burgers & Fast Food',
    pricePKR: 1290,
    priceAED: 44,
    prepTime: '12 mins',
    spice: 'Mild',
    popular: true,
    available: true,
    description:
      'Two crispy-edged prime beef patties, aged cheddar, caramelized onions, and house truffle aioli in brioche.',
    image:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
    addons: [
      { label: 'Extra Cheddar Slice', pricePKR: 150, priceAED: 6 },
      { label: 'Loaded Truffle Fries', pricePKR: 320, priceAED: 12 },
    ],
  },
  {
    id: 'm5',
    name: 'Crispy Zinger Crunch & Fries',
    nameUrdu: 'کرسپی زنگر برگر',
    category: 'Burgers & Fast Food',
    pricePKR: 890,
    priceAED: 32,
    prepTime: '10 mins',
    spice: 'Medium Spicy',
    popular: false,
    available: true,
    description:
      'Golden buttermilk fried chicken thigh fillet with chipotle mayo, iceberg lettuce, and seasoned skin-on fries.',
    image:
      'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm6',
    name: 'Royal Zafrani Chicken Dum Biryani',
    nameUrdu: 'شاہی زعفرانی چکن بریانی',
    category: 'Rice & Biryani',
    pricePKR: 950,
    priceAED: 36,
    prepTime: '14 mins',
    spice: 'Medium Spicy',
    popular: true,
    available: true,
    description:
      'Aged basmati rice slow-steamed with saffron milk, aromatic whole spices, and spiced chicken leg piece.',
    image:
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    portions: [
      { label: 'Single Serving', pricePKR: 950, priceAED: 36 },
      { label: 'Family Platter', pricePKR: 1750, priceAED: 64 },
    ],
  },
  {
    id: 'm7',
    name: 'Kabuli Uzbeki Lamb Pulao',
    nameUrdu: 'قابلی ازبکی پلاؤ',
    category: 'Rice & Biryani',
    pricePKR: 1650,
    priceAED: 55,
    prepTime: '16 mins',
    spice: 'Mild',
    popular: false,
    available: true,
    description:
      'Fragrant rice topped with slow-braised lamb shank, glazed julienne carrots, and sweet Afghan raisins.',
    image:
      'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm8',
    name: 'Fresh Mint & Lime Margarita',
    nameUrdu: 'منٹ لائم مارگریٹا',
    category: 'Beverages & Desserts',
    pricePKR: 380,
    priceAED: 16,
    prepTime: '4 mins',
    spice: 'Refreshing',
    popular: true,
    available: true,
    description:
      'Crushed ice blended with garden-fresh mint leaves, zesty lime juice, and sparkling soda.',
    image:
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm9',
    name: 'Pistachio Saffron Kunafa',
    nameUrdu: 'پستہ زعفران کنافہ',
    category: 'Beverages & Desserts',
    pricePKR: 790,
    priceAED: 28,
    prepTime: '10 mins',
    spice: 'Sweet',
    popular: true,
    available: true,
    description:
      'Crispy golden spun pastry layered with stretchy sweet cheese, orange blossom syrup, and crushed Iranian pistachios.',
    image:
      'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm10',
    name: 'Peshawari Special Kahwa Pot',
    nameUrdu: 'پشاوری اسپیشل قہوہ',
    category: 'Beverages & Desserts',
    pricePKR: 420,
    priceAED: 18,
    prepTime: '5 mins',
    spice: 'Herbal',
    popular: false,
    available: true,
    description:
      'Traditional green tea infused with green cardamom pods, cinnamon bark, and lemon.',
    image:
      'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80',
  },
];

export const CATEGORIES: string[] = [
  'All',
  'Signature Karahi & BBQ',
  'Burgers & Fast Food',
  'Rice & Biryani',
  'Beverages & Desserts',
];

export const TABLES: string[] = [
  'Table 01',
  'Table 02',
  'Table 03',
  'Table 04',
  'Table 05',
  'Table 06',
  'Table 07',
  'Table 08',
  'Table 09',
  'Table 10',
  'Table 11',
  'Table 12',
  'Takeaway',
];

// Reliable SVG Fallback Data URI for any network/image load issue
export const FALLBACK_DISH_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
      <rect width="600" height="360" fill="#F1F5F9"/>
      <circle cx="300" cy="165" r="56" fill="#E2E8F0"/>
      <path d="M275 165h50M300 140v50" stroke="#64748B" stroke-width="6" stroke-linecap="round"/>
      <text x="300" y="255" font-family="sans-serif" font-size="18" font-weight="bold" fill="#475569" text-anchor="middle">Freshly Prepared Dish</text>
    </svg>`
  );
