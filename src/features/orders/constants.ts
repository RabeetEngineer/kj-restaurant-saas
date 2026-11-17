import { Order, OrderItem } from './types';

// ============================================================================
// INITIAL ACTIVE ORDERS (Pre-populated so KDS & POS feel live immediately)
// ============================================================================
export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ORD-1041',
    table: 'Table 03',
    orderType: 'Dine-In',
    customerName: 'Usman Tariq',
    status: 'preparing', // pending | preparing | ready | completed
    createdAtMinutesAgo: 11,
    notes: 'Extra green chilies & less oil in Karahi please.',
    items: [
      { id: 'm1', name: 'Signature Mutton Shinwari Karahi', qty: 1, pricePKR: 2850, priceAED: 85 },
      { id: 'm8', name: 'Fresh Mint & Lime Margarita', qty: 2, pricePKR: 380, priceAED: 16 },
    ],
  },
  {
    id: 'ORD-1042',
    table: 'Table 07',
    orderType: 'Dine-In',
    customerName: 'Ayesha Khan',
    status: 'pending',
    createdAtMinutesAgo: 3,
    notes: 'Serve Kunafa 10 mins after main course.',
    items: [
      { id: 'm4', name: 'Truffle Smash Double Beef Burger', qty: 2, pricePKR: 1290, priceAED: 44 },
      { id: 'm2', name: 'Charcoal Chicken Malai Boti Platter', qty: 1, pricePKR: 1450, priceAED: 48 },
      { id: 'm9', name: 'Pistachio Saffron Kunafa', qty: 1, pricePKR: 790, priceAED: 28 },
    ],
  },
  {
    id: 'ORD-1043',
    table: 'Table 01',
    orderType: 'Dine-In',
    customerName: 'Bilal Ahmed',
    status: 'ready',
    createdAtMinutesAgo: 17,
    notes: '',
    items: [
      { id: 'm6', name: 'Royal Zafrani Chicken Dum Biryani', qty: 3, pricePKR: 950, priceAED: 36 },
      { id: 'm10', name: 'Peshawari Special Kahwa Pot', qty: 1, pricePKR: 420, priceAED: 18 },
    ],
  },
];

export const INITIAL_CART: OrderItem[] = [];
