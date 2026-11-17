import React, { useState, useEffect, useMemo } from 'react';
import {
  Utensils,
  ChefHat,
  CreditCard,
  BarChart3,
  QrCode,
  Search,
  Plus,
  Minus,
  ShoppingBag,
  Clock,
  Flame,
  CheckCircle2,
  Bell,
  Printer,
  MessageSquare,
  Sparkles,
  Building2,
  ChevronRight,
  X,
  Check,
  TrendingUp,
  Users,
  Receipt,
  ToggleLeft,
  ToggleRight,
  Download,
  Smartphone,
  Monitor,
  AlertCircle,
  ArrowRight,
  Percent,
  Wallet
} from 'lucide-react';

// ============================================================================
// WHITE-LABEL TENANT CONFIGURATIONS (Live Brand Switcher for Client Demos)
// ============================================================================
const TENANTS = [
  {
    id: 'kj-demo',
    name: 'Karobar Jadeed Bistro',
    tagline: 'Smart Digital Dining & POS Demo',
    city: 'Lahore, Pakistan',
    primary: '#0B2559', // Deep Navy
    accent: '#059669',  // Emerald Green
    surface: '#F4F8FB',
    currency: 'PKR',
    taxRate: 16,
    whatsapp: '923116343478',
    logoText: 'KJ',
  },
  {
    id: 'lahore-spice',
    name: 'Lahore Spice & Karahi',
    tagline: 'Authentic Heritage BBQ & Handi',
    city: 'MM Alam Road, Lahore',
    primary: '#991B1B', // Royal Crimson
    accent: '#D97706',  // Warm Saffron Gold
    surface: '#FFFBEB',
    currency: 'PKR',
    taxRate: 16,
    whatsapp: '923116343478',
    logoText: 'LS',
  },
  {
    id: 'dubai-saffron',
    name: 'Dubai Saffron Lounge',
    tagline: 'Modern Arabic & Fusion Cuisine',
    city: 'Downtown Dubai, UAE',
    primary: '#0F766E', // Royal Teal
    accent: '#059669',  // Emerald
    surface: '#F0FDFA',
    currency: 'AED',
    taxRate: 5,
    whatsapp: '923116343478',
    logoText: 'DS',
  },
];

// ============================================================================
// INITIAL MENU CATALOG (Curated High-Resolution Photography & Rich Metadata)
// ============================================================================
const INITIAL_MENU = [
  {
    id: 'm1',
    name: 'Signature Mutton Shinwari Karahi',
    category: 'Signature Karahi & BBQ',
    pricePKR: 2850,
    priceAED: 85,
    prepTime: '22 mins',
    spice: 'Medium Spicy',
    popular: true,
    available: true,
    description: 'Tender lamb cooked in traditional iron wok with fresh tomatoes, green chilies, and cracked black pepper.',
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm2',
    name: 'Charcoal Chicken Malai Boti Platter',
    category: 'Signature Karahi & BBQ',
    pricePKR: 1450,
    priceAED: 48,
    prepTime: '18 mins',
    spice: 'Mild & Creamy',
    popular: true,
    available: true,
    description: 'Succulent boneless chicken cubes marinated in cream cheese, cardamom, and white pepper grilled over live charcoal.',
    image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm3',
    name: 'Reshmi Seekh Kabab (6 Pcs)',
    category: 'Signature Karahi & BBQ',
    pricePKR: 1180,
    priceAED: 38,
    prepTime: '15 mins',
    spice: 'Spicy',
    popular: false,
    available: true,
    description: 'Hand-minced spiced beef & chicken skewers served with mint chutney and warm garlic naan.',
    image: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm4',
    name: 'Truffle Smash Double Beef Burger',
    category: 'Burgers & Fast Food',
    pricePKR: 1290,
    priceAED: 44,
    prepTime: '12 mins',
    spice: 'Mild',
    popular: true,
    available: true,
    description: 'Two crispy-edged prime beef patties, aged cheddar, caramelized onions, and house truffle aioli in brioche.',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm5',
    name: 'Crispy Zinger Crunch & Fries',
    category: 'Burgers & Fast Food',
    pricePKR: 890,
    priceAED: 32,
    prepTime: '10 mins',
    spice: 'Medium Spicy',
    popular: false,
    available: true,
    description: 'Golden buttermilk fried chicken thigh fillet with chipotle mayo, iceberg lettuce, and seasoned skin-on fries.',
    image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm6',
    name: 'Royal Zafrani Chicken Dum Biryani',
    category: 'Rice & Biryani',
    pricePKR: 950,
    priceAED: 36,
    prepTime: '14 mins',
    spice: 'Medium Spicy',
    popular: true,
    available: true,
    description: 'Aged basmati rice slow-steamed with saffron milk, aromatic whole spices, and spiced chicken leg piece.',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm7',
    name: 'Kabuli Uzbeki Lamb Pulao',
    category: 'Rice & Biryani',
    pricePKR: 1650,
    priceAED: 55,
    prepTime: '16 mins',
    spice: 'Mild',
    popular: false,
    available: true,
    description: 'Fragrant rice topped with slow-braised lamb shank, glazed julienne carrots, and sweet Afghan raisins.',
    image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm8',
    name: 'Fresh Mint & Lime Margarita',
    category: 'Beverages & Desserts',
    pricePKR: 380,
    priceAED: 16,
    prepTime: '4 mins',
    spice: 'Refreshing',
    popular: true,
    available: true,
    description: 'Crushed ice blended with garden-fresh mint leaves, zesty lime juice, and sparkling soda.',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm9',
    name: 'Pistachio Saffron Kunafa',
    category: 'Beverages & Desserts',
    pricePKR: 790,
    priceAED: 28,
    prepTime: '10 mins',
    spice: 'Sweet',
    popular: true,
    available: true,
    description: 'Crispy golden spun pastry layered with stretchy sweet cheese, orange blossom syrup, and crushed Iranian pistachios.',
    image: 'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'm10',
    name: 'Peshawari Special Kahwa Pot',
    category: 'Beverages & Desserts',
    pricePKR: 420,
    priceAED: 18,
    prepTime: '5 mins',
    spice: 'Herbal',
    popular: false,
    available: true,
    description: 'Traditional green tea infused with green cardamom pods, cinnamon bark, and lemon.',
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80',
  },
];

// ============================================================================
// INITIAL ACTIVE ORDERS (Pre-populated so KDS & POS feel live immediately)
// ============================================================================
const INITIAL_ORDERS = [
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

const CATEGORIES = [
  'All',
  'Signature Karahi & BBQ',
  'Burgers & Fast Food',
  'Rice & Biryani',
  'Beverages & Desserts',
];

const TABLES = [
  'Table 01', 'Table 02', 'Table 03', 'Table 04',
  'Table 05', 'Table 06', 'Table 07', 'Table 08',
  'Table 09', 'Table 10', 'Table 11', 'Table 12',
  'Takeaway'
];

export default function App() {
  // Active Module Navigation ('customer' | 'kitchen' | 'pos' | 'admin')
  const [activeTab, setActiveTab] = useState('customer');

  // White-Label Brand Switcher State
  const [tenantId, setTenantId] = useState('kj-demo');
  const tenant = useMemo(
    () => TENANTS.find((t) => t.id === tenantId) || TENANTS[0],
    [tenantId]
  );

  // Core Shared State (Menu, Orders, Cart, Toast)
  const [menu, setMenu] = useState(INITIAL_MENU);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [toast, setToast] = useState(null);

  // Customer QR Menu State
  const [selectedTable, setSelectedTable] = useState('Table 05');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([
    { id: 'm2', name: 'Charcoal Chicken Malai Boti Platter', qty: 1, pricePKR: 1450, priceAED: 48 },
    { id: 'm8', name: 'Fresh Mint & Lime Margarita', qty: 2, pricePKR: 380, priceAED: 16 },
  ]);
  const [customerName, setCustomerName] = useState('');
  const [kitchenNotes, setKitchenNotes] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Kitchen Display (KDS) State
  const [kdsFilter, setKdsFilter] = useState('all');

  // Counter POS State
  const [posSelectedTable, setPosSelectedTable] = useState('Table 03');
  const [posDiscountPercent, setPosDiscountPercent] = useState(0);
  const [posApplyTax, setPosApplyTax] = useState(true);
  const [posPaymentMethod, setPosPaymentMethod] = useState('Cash');
  const [receiptModalOrder, setReceiptModalOrder] = useState(null);

  // Owner Admin & QR Generator State
  const [qrTable, setQrTable] = useState('Table 05');

  // Reliable SVG Fallback Data URI for any network/image load issue
  const FALLBACK_DISH_IMAGE =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
        <rect width="600" height="360" fill="#F1F5F9"/>
        <circle cx="300" cy="165" r="56" fill="#E2E8F0"/>
        <path d="M275 165h50M300 140v50" stroke="#64748B" stroke-width="6" stroke-linecap="round"/>
        <text x="300" y="255" font-family="sans-serif" font-size="18" font-weight="bold" fill="#475569" text-anchor="middle">Freshly Prepared Dish</text>
      </svg>`
    );

  // Helper: Price Formatter based on active tenant currency
  const getItemPrice = (item) => (tenant.currency === 'AED' ? item.priceAED : item.pricePKR);
  const formatMoney = (amount) => {
    const val = Math.round(amount);
    return `${tenant.currency} ${val.toLocaleString()}`;
  };

  // Helper: Show non-blocking Toast notification
  const triggerToast = (title, subtitle, type = 'success') => {
    setToast({ title, subtitle, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Live Badge Counts for Top Navigation
  const activeKitchenCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length,
    [orders]
  );
  const openBillsCount = useMemo(
    () => orders.filter((o) => o.status !== 'completed').length,
    [orders]
  );

  // ==========================================================================
  // CART & ORDER PLACEMENT HANDLERS (Customer QR Menu)
  // ==========================================================================
  const addToCart = (item) => {
    if (!item.available) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { id: item.id, name: item.name, qty: 1, pricePKR: item.pricePKR, priceAED: item.priceAED }];
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartTotals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + getItemPrice(item) * item.qty, 0);
    const tax = Math.round((subtotal * tenant.taxRate) / 100);
    const total = subtotal + tax;
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    return { subtotal, tax, total, count };
  }, [cart, tenant]);

  const handlePlaceCustomerOrder = () => {
    if (cart.length === 0) return;
    const newOrderId = `ORD-${1040 + orders.length + 1}`;
    const newOrder = {
      id: newOrderId,
      table: selectedTable,
      orderType: selectedTable === 'Takeaway' ? 'Takeaway' : 'Dine-In',
      customerName: customerName.trim() || 'Walk-In Guest',
      status: 'pending',
      createdAtMinutesAgo: 0,
      notes: kitchenNotes.trim(),
      items: [...cart],
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setKitchenNotes('');
    setIsCartOpen(false);
    setPosSelectedTable(selectedTable);

    triggerToast(
      `Order ${newOrderId} Sent to Kitchen!`,
      `${selectedTable} • Live synced with Kitchen KDS & Counter POS.`
    );
  };

  // ==========================================================================
  // KITCHEN DISPLAY (KDS) STATUS PROGRESSION
  // ==========================================================================
  const advanceOrderStatus = (orderId, nextStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
    const statusLabels = {
      preparing: 'Started Cooking',
      ready: 'Marked Ready for Pickup',
      completed: 'Marked Served & Settled',
    };
    triggerToast(`${orderId} Updated`, statusLabels[nextStatus] || nextStatus);
  };

  // ==========================================================================
  // COUNTER POS & BILLING LOGIC
  // ==========================================================================
  const activePosOrder = useMemo(() => {
    return orders.find((o) => o.table === posSelectedTable && o.status !== 'completed') || null;
  }, [orders, posSelectedTable]);

  const posAddQuickItem = (item) => {
    if (!item.available) return;
    if (activePosOrder) {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== activePosOrder.id) return o;
          const existing = o.items.find((i) => i.id === item.id);
          const updatedItems = existing
            ? o.items.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i))
            : [...o.items, { id: item.id, name: item.name, qty: 1, pricePKR: item.pricePKR, priceAED: item.priceAED }];
          return { ...o, items: updatedItems };
        })
      );
      triggerToast(`Added to ${posSelectedTable}`, `${item.name} added to open bill.`);
    } else {
      const newOrderId = `ORD-${1040 + orders.length + 1}`;
      const newOrder = {
        id: newOrderId,
        table: posSelectedTable,
        orderType: posSelectedTable === 'Takeaway' ? 'Takeaway' : 'Dine-In',
        customerName: 'POS Counter Guest',
        status: 'preparing',
        createdAtMinutesAgo: 0,
        notes: 'Created from Counter POS',
        items: [{ id: item.id, name: item.name, qty: 1, pricePKR: item.pricePKR, priceAED: item.priceAED }],
      };
      setOrders((prev) => [newOrder, ...prev]);
      triggerToast(`New POS Order ${newOrderId}`, `Opened bill for ${posSelectedTable}.`);
    }
  };

  const posUpdateItemQty = (itemId, delta) => {
    if (!activePosOrder) return;
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== activePosOrder.id) return o;
        const updatedItems = o.items
          .map((i) => (i.id === itemId ? { ...i, qty: i.qty + delta } : i))
          .filter((i) => i.qty > 0);
        return { ...o, items: updatedItems };
      })
    );
  };

  const posBillSummary = useMemo(() => {
    if (!activePosOrder) return { subtotal: 0, discount: 0, tax: 0, grandTotal: 0 };
    const subtotal = activePosOrder.items.reduce((sum, i) => sum + getItemPrice(i) * i.qty, 0);
    const discount = Math.round((subtotal * posDiscountPercent) / 100);
    const taxable = Math.max(0, subtotal - discount);
    const tax = posApplyTax ? Math.round((taxable * tenant.taxRate) / 100) : 0;
    const grandTotal = taxable + tax;
    return { subtotal, discount, tax, grandTotal };
  }, [activePosOrder, posDiscountPercent, posApplyTax, tenant]);

  const handleSettlePosBill = () => {
    if (!activePosOrder) return;
    const settledSnapshot = {
      ...activePosOrder,
      ...posBillSummary,
      paymentMethod: posPaymentMethod,
      settledAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setOrders((prev) =>
      prev.map((o) => (o.id === activePosOrder.id ? { ...o, status: 'completed' } : o))
    );
    setReceiptModalOrder(settledSnapshot);
    setPosDiscountPercent(0);
    triggerToast(
      `Bill Settled (${formatMoney(settledSnapshot.grandTotal)})`,
      `${settledSnapshot.table} is now Available.`
    );
  };

  const getWhatsAppBillText = (orderObj, summaryObj) => {
    const lines = [
      `*${tenant.name.toUpperCase()}*`,
      `Receipt: ${orderObj.id} | ${orderObj.table}`,
      `----------------------------`,
      ...orderObj.items.map(
        (i) => `${i.qty}x ${i.name} — ${formatMoney(getItemPrice(i) * i.qty)}`
      ),
      `----------------------------`,
      `Subtotal: ${formatMoney(summaryObj.subtotal)}`,
      summaryObj.discount > 0 ? `Discount: -${formatMoney(summaryObj.discount)}` : null,
      summaryObj.tax > 0 ? `Tax (${tenant.taxRate}%): ${formatMoney(summaryObj.tax)}` : null,
      `*TOTAL PAID: ${formatMoney(summaryObj.grandTotal)}*`,
      ``,
      `Thank you for dining with us!`,
      `_Powered by Karobar Jadeed (www.karobar-jadeed.com)_`,
    ].filter(Boolean);
    return encodeURIComponent(lines.join('\n'));
  };

  // ==========================================================================
  // OWNER ANALYTICS & MENU TOGGLE
  // ==========================================================================
  const toggleMenuAvailability = (id) => {
    setMenu((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const nextState = !m.available;
        triggerToast(
          nextState ? 'Item Back in Stock' : 'Item Marked Sold Out',
          `${m.name} updated live on Customer QR Menu.`
        );
        return { ...m, available: nextState };
      })
    );
  };

  const analyticsData = useMemo(() => {
    const baseRevenue = tenant.currency === 'AED' ? 4280 : 148500;
    const liveOrdersValue = orders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0),
      0
    );
    const totalRevenue = baseRevenue + liveOrdersValue;
    const totalOrdersCount = 46 + orders.length;
    const avgOrderValue = Math.round(totalRevenue / totalOrdersCount);
    const activeTablesCount = new Set(
      orders.filter((o) => o.status !== 'completed' && o.table !== 'Takeaway').map((o) => o.table)
    ).size;

    return { totalRevenue, totalOrdersCount, avgOrderValue, activeTablesCount };
  }, [orders, tenant]);

  // Filtered Menu for Customer View
  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [menu, selectedCategory, searchQuery]);

  return (
    <div
      className="min-h-screen flex flex-col text-slate-800 transition-colors duration-300"
      style={{
        backgroundColor: tenant.surface,
        fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
      }}
    >
      {/* Google Fonts Import for Enterprise Typography */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Nastaliq+Urdu:wght@400;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');
        .font-urdu { font-family: 'Noto Nastaliq Urdu', serif; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* ==================================================================== */}
      {/* TOP AGENCY WHITE-LABEL & MODULE SWITCHER BAR                         */}
      {/* ==================================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
            {/* Left: Brand Identity + Live White-Label Switcher */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-base shadow-sm shrink-0 transition-colors"
                  style={{ backgroundColor: tenant.primary }}
                >
                  {tenant.logoText}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900">
                      {tenant.name}
                    </h1>
                    <span
                      className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: tenant.accent }}
                    >
                      <Sparkles className="w-3 h-3" /> Live SaaS
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">{tenant.tagline}</p>
                </div>
              </div>

              {/* White-Label Client Demo Switcher Dropdown */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <Building2 className="w-3.5 h-3.5 text-slate-500 ml-1.5 hidden sm:block" />
                <select
                  aria-label="Switch White-Label Brand Demo"
                  value={tenantId}
                  onChange={(e) => {
                    setTenantId(e.target.value);
                    const chosen = TENANTS.find((t) => t.id === e.target.value);
                    triggerToast(
                      `White-Label Switched: ${chosen.name}`,
                      `Theme colors & currency (${chosen.currency}) updated instantly.`
                    );
                  }}
                  className="bg-transparent text-xs font-semibold text-slate-700 pr-2 py-1 focus:outline-none cursor-pointer"
                >
                  {TENANTS.map((t) => (
                    <option key={t.id} value={t.id}>
                      Demo: {t.name} ({t.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right: 4 Connected App Modules Navigation Pills */}
            <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
              <button
                onClick={() => setActiveTab('customer')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'customer'
                    ? 'text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={activeTab === 'customer' ? { backgroundColor: tenant.primary } : {}}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>1. QR Menu</span>
                {cartTotals.count > 0 && (
                  <span
                    className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: tenant.accent }}
                  >
                    {cartTotals.count}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('kitchen')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'kitchen'
                    ? 'text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={activeTab === 'kitchen' ? { backgroundColor: tenant.primary } : {}}
              >
                <ChefHat className="w-3.5 h-3.5" />
                <span>2. Kitchen KDS</span>
                {activeKitchenCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                    {activeKitchenCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('pos')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'pos'
                    ? 'text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={activeTab === 'pos' ? { backgroundColor: tenant.primary } : {}}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>3. Counter POS</span>
                {openBillsCount > 0 && (
                  <span
                    className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: tenant.accent }}
                  >
                    {openBillsCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('admin')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'admin'
                    ? 'text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={activeTab === 'admin' ? { backgroundColor: tenant.primary } : {}}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>4. Owner & QR</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* LIVE TOAST NOTIFICATION BANNER                                       */}
      {/* ==================================================================== */}
      {toast && (
        <div className="fixed top-20 right-4 z-50 max-w-sm bg-white border border-slate-200 shadow-xl rounded-2xl p-3.5 flex items-start gap-3 animate-bounce">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 mt-0.5"
            style={{ backgroundColor: tenant.accent }}
          >
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-extrabold text-slate-900">{toast.title}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{toast.subtitle}</p>
          </div>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MAIN CONTENT AREA (4 INTERACTIVE VIEWS)                              */}
      {/* ==================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5">
        {/* ================================================================== */}
        {/* VIEW 1: CUSTOMER QR DIGITAL MENU (Mobile-First + Desktop Grid)     */}
        {/* ================================================================== */}
        {activeTab === 'customer' && (
          <div className="pb-32">
            {/* Hero Table & Search Banner */}
            <div
              className="rounded-3xl p-5 sm:p-6 text-white shadow-md mb-5 relative overflow-hidden"
              style={{ backgroundColor: tenant.primary }}
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative z-10">
                <div>
                  <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold mb-2">
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Instant Table Ordering • No App Download Required</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Welcome to {tenant.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/80 mt-1">
                    Select your dishes below and send your order straight to our live kitchen.
                  </p>
                </div>

                {/* Active Table Selector Pill */}
                <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3 self-start md:self-auto">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: tenant.accent }}
                  >
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-white/75 font-bold">
                      Ordering From
                    </label>
                    <select
                      value={selectedTable}
                      onChange={(e) => setSelectedTable(e.target.value)}
                      className="bg-transparent text-white font-extrabold text-sm focus:outline-none cursor-pointer"
                    >
                      {TABLES.map((tbl) => (
                        <option key={tbl} value={tbl} className="text-slate-900">
                          {tbl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Search Input & Category Filter Pills */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search karahi, biryani, burgers, drinks..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:border-transparent shadow-sm"
                  style={{ '--tw-ring-color': tenant.primary }}
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                        active
                          ? 'text-white border-transparent shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                      style={active ? { backgroundColor: tenant.primary } : {}}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Responsive Food Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMenu.map((item) => {
                const inCart = cart.find((c) => c.id === item.id);
                const price = getItemPrice(item);

                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col ${
                      !item.available ? 'opacity-65' : ''
                    }`}
                  >
                    {/* Food Image Header */}
                    <div className="relative h-44 bg-slate-100 overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_DISH_IMAGE;
                        }}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        {item.popular && (
                          <span
                            className="px-2.5 py-1 rounded-full text-[10px] font-extrabold text-white shadow-sm flex items-center gap-1"
                            style={{ backgroundColor: tenant.accent }}
                          >
                            <Flame className="w-3 h-3" /> Bestseller
                          </span>
                        )}
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/95 text-slate-700 shadow-sm flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-500" /> {item.prepTime}
                        </span>
                      </div>
                      {!item.available && (
                        <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                          <span className="bg-rose-600 text-white text-xs font-extrabold px-3.5 py-1.5 rounded-full uppercase tracking-wider">
                            Sold Out Today
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-semibold text-slate-400">
                            {item.category}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            {item.spice}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-base text-slate-900 leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Price
                          </span>
                          <span
                            className="text-base font-extrabold"
                            style={{ color: tenant.primary }}
                          >
                            {formatMoney(price)}
                          </span>
                        </div>

                        {item.available ? (
                          inCart ? (
                            <div
                              className="flex items-center gap-2 rounded-xl p-1 text-white shadow-sm"
                              style={{ backgroundColor: tenant.primary }}
                            >
                              <button
                                onClick={() => updateCartQty(item.id, -1)}
                                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-extrabold w-5 text-center">
                                {inCart.qty}
                              </span>
                              <button
                                onClick={() => updateCartQty(item.id, 1)}
                                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => addToCart(item)}
                              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm hover:opacity-95 active:scale-95 transition"
                              style={{ backgroundColor: tenant.accent }}
                            >
                              <Plus className="w-3.5 h-3.5" /> Add
                            </button>
                          )
                        ) : (
                          <button
                            disabled
                            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-400 cursor-not-allowed"
                          >
                            Unavailable
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sticky Bottom Floating Cart Bar */}
            {cartTotals.count > 0 && (
              <div className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-xl z-40">
                <button
                  onClick={() => setIsCartOpen(true)}
                  className="w-full rounded-2xl p-3.5 text-white shadow-2xl flex items-center justify-between transition hover:scale-[1.01]"
                  style={{ backgroundColor: tenant.primary }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm"
                      style={{ backgroundColor: tenant.accent }}
                    >
                      {cartTotals.count}
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-extrabold">
                        View Order Tray ({selectedTable})
                      </p>
                      <p className="text-[11px] text-white/75">
                        Includes {tenant.taxRate}% GST • Tap to review & send
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-extrabold">
                      {formatMoney(cartTotals.total)}
                    </span>
                    <ChevronRight className="w-5 h-5" />
                  </div>
                </button>
              </div>
            )}

            {/* Slide-Over Cart & Checkout Drawer */}
            {isCartOpen && (
              <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end">
                <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
                  <div
                    className="p-4 text-white flex items-center justify-between"
                    style={{ backgroundColor: tenant.primary }}
                  >
                    <div className="flex items-center gap-2.5">
                      <ShoppingBag className="w-5 h-5" />
                      <div>
                        <h3 className="font-extrabold text-sm">Your Order ({selectedTable})</h3>
                        <p className="text-[11px] text-white/75">{tenant.name}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsCartOpen(false)}
                      className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/70"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs font-semibold text-slate-500 mt-0.5">
                            {formatMoney(getItemPrice(item))} × {item.qty}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateCartQty(item.id, -1)}
                            className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold w-4 text-center">{item.qty}</span>
                          <button
                            onClick={() => updateCartQty(item.id, 1)}
                            className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* Guest Name & Kitchen Notes */}
                    <div className="pt-2 space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Your Name (Optional)
                        </label>
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g., Hamza Sheikh"
                          className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Special Kitchen Instructions
                        </label>
                        <textarea
                          rows={2}
                          value={kitchenNotes}
                          onChange={(e) => setKitchenNotes(e.target.value)}
                          placeholder="e.g., Less spicy, extra raita, serve drinks first..."
                          className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bill Breakdown & Place Order CTA */}
                  <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2.5">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-bold">{formatMoney(cartTotals.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>GST / Service Tax ({tenant.taxRate}%)</span>
                      <span className="font-bold">{formatMoney(cartTotals.tax)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Total Payable</span>
                      <span>{formatMoney(cartTotals.total)}</span>
                    </div>

                    <button
                      onClick={handlePlaceCustomerOrder}
                      className="w-full py-3.5 rounded-2xl text-white font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition hover:opacity-95"
                      style={{ backgroundColor: tenant.accent }}
                    >
                      <span>Place Order to Kitchen</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================== */}
        {/* VIEW 2: KITCHEN DISPLAY SYSTEM (KDS - Live Chef Order Board)       */}
        {/* ================================================================== */}
        {activeTab === 'kitchen' && (
          <div className="space-y-5">
            {/* KDS Header & Filter Controls */}
            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm"
                  style={{ backgroundColor: tenant.primary }}
                >
                  <ChefHat className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Live Kitchen Display (KDS)
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Bell className="w-3 h-3" /> Real-Time Sync On
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Tap order cards to progress tickets from Pending → Cooking → Ready.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl self-start sm:self-auto">
                {[
                  { id: 'all', label: 'All Tickets' },
                  { id: 'pending', label: 'New / Pending' },
                  { id: 'preparing', label: 'Cooking' },
                  { id: 'ready', label: 'Ready' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setKdsFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      kdsFilter === f.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Kitchen Tickets Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {orders
                .filter((o) => o.status !== 'completed')
                .filter((o) => (kdsFilter === 'all' ? true : o.status === kdsFilter))
                .map((order) => {
                  const statusStyles = {
                    pending: {
                      badge: 'bg-amber-100 text-amber-800 border-amber-300',
                      header: '#D97706',
                      label: 'NEW TICKET',
                    },
                    preparing: {
                      badge: 'bg-sky-100 text-sky-800 border-sky-300',
                      header: tenant.primary,
                      label: 'COOKING',
                    },
                    ready: {
                      badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                      header: tenant.accent,
                      label: 'READY TO SERVE',
                    },
                  }[order.status] || {
                    badge: 'bg-slate-100 text-slate-700',
                    header: tenant.primary,
                    label: order.status,
                  };

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {/* Ticket Top Bar */}
                        <div
                          className="px-4 py-3 text-white flex items-center justify-between"
                          style={{ backgroundColor: statusStyles.header }}
                        >
                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider opacity-85">
                              {order.id} • {order.orderType}
                            </span>
                            <h3 className="text-lg font-extrabold">{order.table}</h3>
                          </div>
                          <div className="text-right">
                            <span className="inline-flex items-center gap-1 bg-black/20 px-2.5 py-1 rounded-full text-xs font-bold">
                              <Clock className="w-3.5 h-3.5" />
                              {order.createdAtMinutesAgo === 0
                                ? 'Just now'
                                : `${order.createdAtMinutesAgo}m ago`}
                            </span>
                            <p className="text-[11px] mt-1 opacity-90">{order.customerName}</p>
                          </div>
                        </div>

                        {/* Items List */}
                        <div className="p-4 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${statusStyles.badge}`}
                            >
                              {statusStyles.label}
                            </span>
                            <span className="text-xs font-semibold text-slate-400">
                              {order.items.reduce((s, i) => s + i.qty, 0)} Items
                            </span>
                          </div>

                          <ul className="divide-y divide-slate-100">
                            {order.items.map((item) => (
                              <li key={item.id} className="py-2 flex items-start gap-2.5">
                                <span
                                  className="w-6 h-6 rounded-lg text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5"
                                  style={{ backgroundColor: tenant.primary }}
                                >
                                  {item.qty}
                                </span>
                                <span className="text-sm font-bold text-slate-800 leading-snug">
                                  {item.name}
                                </span>
                              </li>
                            ))}
                          </ul>

                          {order.notes && (
                            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                              <p className="text-xs font-semibold text-amber-900">
                                Note: {order.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 1-Tap Action Footer */}
                      <div className="p-3 bg-slate-50 border-t border-slate-100">
                        {order.status === 'pending' && (
                          <button
                            onClick={() => advanceOrderStatus(order.id, 'preparing')}
                            className="w-full py-2.5 rounded-xl text-white font-extrabold text-xs shadow-sm transition hover:opacity-95"
                            style={{ backgroundColor: tenant.primary }}
                          >
                            Start Cooking →
                          </button>
                        )}
                        {order.status === 'preparing' && (
                          <button
                            onClick={() => advanceOrderStatus(order.id, 'ready')}
                            className="w-full py-2.5 rounded-xl text-white font-extrabold text-xs shadow-sm transition hover:opacity-95"
                            style={{ backgroundColor: tenant.accent }}
                          >
                            Mark Order Ready ✓
                          </button>
                        )}
                        {order.status === 'ready' && (
                          <button
                            onClick={() => advanceOrderStatus(order.id, 'completed')}
                            className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-extrabold text-xs shadow-sm hover:bg-slate-900 transition"
                          >
                            Confirm Served to Table
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* VIEW 3: COUNTER POS & WHATSAPP BILLING TERMINAL                    */}
        {/* ================================================================== */}
        {activeTab === 'pos' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 7 Columns: Table Floor Map + Quick Add Menu */}
            <div className="lg:col-span-7 space-y-5">
              {/* Interactive Table Status Grid */}
              <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-3.5">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      1. Select Table / Walk-In Counter
                    </h2>
                    <p className="text-xs text-slate-500">
                      Green = Available • Highlighted = Active Running Bill
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                    Selected: {posSelectedTable}
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                  {TABLES.map((tbl) => {
                    const tableOrder = orders.find(
                      (o) => o.table === tbl && o.status !== 'completed'
                    );
                    const isSelected = posSelectedTable === tbl;
                    const tableTotal = tableOrder
                      ? tableOrder.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0)
                      : 0;

                    return (
                      <button
                        key={tbl}
                        onClick={() => setPosSelectedTable(tbl)}
                        className={`p-2.5 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? 'ring-2 shadow-sm bg-white'
                            : tableOrder
                            ? 'bg-amber-50/70 border-amber-300'
                            : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                        }`}
                        style={
                          isSelected
                            ? { borderColor: tenant.primary, '--tw-ring-color': tenant.primary }
                            : {}
                        }
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-900">{tbl}</span>
                          <span
                            className={`w-2 h-2 rounded-full ${
                              tableOrder ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          />
                        </div>
                        <p className="text-[11px] font-bold mt-1 text-slate-600">
                          {tableOrder ? formatMoney(tableTotal) : 'Available'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick POS Item Buttons */}
              <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900 mb-1">
                  2. Quick-Add Dishes to {posSelectedTable}
                </h3>
                <p className="text-xs text-slate-500 mb-3.5">
                  Tap any item to instantly add to the active table bill or open a new POS ticket.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {menu.map((item) => (
                    <button
                      key={item.id}
                      disabled={!item.available}
                      onClick={() => posAddQuickItem(item)}
                      className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2.5 transition ${
                        item.available
                          ? 'bg-slate-50/60 hover:bg-white border-slate-200 hover:shadow-xs'
                          : 'bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {item.name}
                        </p>
                        <p
                          className="text-xs font-bold mt-0.5"
                          style={{ color: tenant.accent }}
                        >
                          {formatMoney(getItemPrice(item))}
                        </p>
                      </div>
                      <div
                        className="w-7 h-7 rounded-xl text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: tenant.primary }}
                      >
                        <Plus className="w-4 h-4" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Live Register Receipt & WhatsApp Checkout */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden sticky top-20">
                <div
                  className="p-4 text-white flex items-center justify-between"
                  style={{ backgroundColor: tenant.primary }}
                >
                  <div>
                    <span className="text-[10px] uppercase tracking-wider opacity-80 font-bold">
                      Counter POS Terminal
                    </span>
                    <h3 className="text-base font-extrabold">
                      {posSelectedTable} {activePosOrder ? `• ${activePosOrder.id}` : ''}
                    </h3>
                  </div>
                  <Receipt className="w-5 h-5 opacity-85" />
                </div>

                {activePosOrder && activePosOrder.items.length > 0 ? (
                  <div className="p-4 space-y-4">
                    {/* Bill Items */}
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 pr-1">
                      {activePosOrder.items.map((item) => (
                        <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-slate-800 truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatMoney(getItemPrice(item))} each
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => posUpdateItemQty(item.id, -1)}
                              className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-extrabold w-5 text-center">
                              {item.qty}
                            </span>
                            <button
                              onClick={() => posUpdateItemQty(item.id, 1)}
                              className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-xs font-extrabold text-slate-900 w-20 text-right">
                            {formatMoney(getItemPrice(item) * item.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Discount & GST Controls */}
                    <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                      <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200/70">
                        <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 mb-1">
                          <Percent className="w-3 h-3" /> Discount %
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={posDiscountPercent}
                          onChange={(e) =>
                            setPosDiscountPercent(Math.min(100, Math.max(0, Number(e.target.value))))
                          }
                          className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-extrabold"
                        />
                      </div>

                      <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200/70 flex flex-col justify-between">
                        <span className="text-[11px] font-bold text-slate-600">
                          GST ({tenant.taxRate}%)
                        </span>
                        <button
                          onClick={() => setPosApplyTax(!posApplyTax)}
                          className={`mt-1 py-1 px-2.5 rounded-lg text-xs font-extrabold text-left flex items-center justify-between ${
                            posApplyTax
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          <span>{posApplyTax ? 'Applied' : 'Exempt'}</span>
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Payment Method Selector */}
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1.5">
                        Payment Mode
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {['Cash', 'Card', 'JazzCash / QR'].map((mode) => (
                          <button
                            key={mode}
                            onClick={() => setPosPaymentMethod(mode)}
                            className={`py-2 px-2 rounded-xl text-[11px] font-extrabold border transition ${
                              posPaymentMethod === mode
                                ? 'text-white border-transparent'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                            style={
                              posPaymentMethod === mode ? { backgroundColor: tenant.primary } : {}
                            }
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Totals Box */}
                    <div className="bg-slate-50 rounded-2xl p-3.5 space-y-1.5 border border-slate-200/80">
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>Subtotal</span>
                        <span className="font-bold">{formatMoney(posBillSummary.subtotal)}</span>
                      </div>
                      {posBillSummary.discount > 0 && (
                        <div className="flex justify-between text-xs text-emerald-600 font-bold">
                          <span>Discount ({posDiscountPercent}%)</span>
                          <span>-{formatMoney(posBillSummary.discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>Tax ({posApplyTax ? `${tenant.taxRate}%` : '0%'})</span>
                        <span className="font-bold">{formatMoney(posBillSummary.tax)}</span>
                      </div>
                      <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                        <span>Grand Total</span>
                        <span style={{ color: tenant.primary }}>
                          {formatMoney(posBillSummary.grandTotal)}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons: WhatsApp Receipt + Print & Settle */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <a
                        href={`https://wa.me/${tenant.whatsapp}?text=${getWhatsAppBillText(
                          activePosOrder,
                          posBillSummary
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-3 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>WhatsApp Bill</span>
                      </a>

                      <button
                        onClick={handleSettlePosBill}
                        className="py-3 px-3 rounded-2xl text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition hover:opacity-95"
                        style={{ backgroundColor: tenant.primary }}
                      >
                        <Printer className="w-4 h-4" />
                        <span>Settle & Print</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Wallet className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-extrabold text-slate-800">
                      {posSelectedTable} is Currently Empty
                    </p>
                    <p className="text-xs text-slate-500">
                      Tap any dish on the left panel to start a new bill for {posSelectedTable}.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* VIEW 4: OWNER ANALYTICS, MENU CONTROL & TABLE QR GENERATOR         */}
        {/* ================================================================== */}
        {activeTab === 'admin' && (
          <div className="space-y-6">
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Today&apos;s Revenue</span>
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: tenant.accent }}
                  >
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-3">
                  {formatMoney(analyticsData.totalRevenue)}
                </p>
                <span className="inline-block text-[11px] font-bold text-emerald-600 mt-1">
                  +18.4% vs yesterday
                </span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Total Orders</span>
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: tenant.primary }}
                  >
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-3">
                  {analyticsData.totalOrdersCount}
                </p>
                <span className="inline-block text-[11px] font-semibold text-slate-500 mt-1">
                  QR Dine-in + Counter POS
                </span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Avg. Order Value</span>
                  <div className="w-9 h-9 rounded-xl bg-sky-600 flex items-center justify-center text-white">
                    <Receipt className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-3">
                  {formatMoney(analyticsData.avgOrderValue)}
                </p>
                <span className="inline-block text-[11px] font-semibold text-slate-500 mt-1">
                  Per table ticket
                </span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Active Tables</span>
                  <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center text-white">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-3">
                  {analyticsData.activeTablesCount} / 12
                </p>
                <span className="inline-block text-[11px] font-semibold text-slate-500 mt-1">
                  Live floor occupancy
                </span>
              </div>
            </div>

            {/* Bottom 2-Column Split: Menu Stock Control + Branded Table QR Card Generator */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left 7 Cols: Live Menu Availability & Top Sellers */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Live Menu Stock & Availability Manager
                    </h3>
                    <p className="text-xs text-slate-500">
                      Toggle any dish off to instantly mark it &quot;Sold Out&quot; on Customer QR Menus.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {menu.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_DISH_IMAGE;
                          }}
                          className="w-11 h-11 rounded-xl object-cover shrink-0 bg-slate-100"
                        />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.category} •{' '}
                            <span className="font-bold text-slate-700">
                              {formatMoney(getItemPrice(item))}
                            </span>
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => toggleMenuAvailability(item.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition shrink-0 ${
                          item.available
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {item.available ? (
                          <>
                            <ToggleRight className="w-4 h-4" /> In Stock
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-4 h-4" /> Sold Out
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right 5 Cols: White-Label Table QR Tent Card Generator */}
              <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Table QR Standee Generator
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 mb-4">
                    Generate printable table QR cards for instant customer self-ordering.
                  </p>

                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Select Table Number
                  </label>
                  <select
                    value={qrTable}
                    onChange={(e) => setQrTable(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-extrabold text-slate-800 mb-5"
                  >
                    {TABLES.filter((t) => t !== 'Takeaway').map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  {/* Printable Branded Table Tent Preview */}
                  <div
                    className="rounded-3xl p-6 text-center text-white shadow-lg mx-auto max-w-xs"
                    style={{ backgroundColor: tenant.primary }}
                  >
                    <span
                      className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-2"
                      style={{ backgroundColor: tenant.accent }}
                    >
                      Scan to Order & Pay
                    </span>
                    <h4 className="text-lg font-extrabold">{tenant.name}</h4>
                    <p className="text-xs text-white/75 mb-4">{qrTable}</p>

                    {/* Crisp Vector QR Code Graphic */}
                    <div className="bg-white p-4 rounded-2xl inline-block shadow-inner">
                      <QrCode
                        className="w-36 h-36"
                        style={{ color: tenant.primary }}
                        strokeWidth={1.75}
                      />
                    </div>

                    <p className="text-[11px] text-white/80 mt-4 font-medium">
                      Point your phone camera at the QR code to view menu & place order
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedTable(qrTable);
                    setActiveTab('customer');
                    triggerToast(
                      `Simulated ${qrTable} QR Scan!`,
                      `Opened Customer Digital Menu pre-set for ${qrTable}.`
                    );
                  }}
                  className="mt-5 w-full py-3 rounded-2xl text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition hover:opacity-95"
                  style={{ backgroundColor: tenant.accent }}
                >
                  <Download className="w-4 h-4" />
                  <span>Test {qrTable} QR Scan Live</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ==================================================================== */}
      {/* THERMAL RECEIPT MODAL (After POS Bill Settlement)                    */}
      {/* ==================================================================== */}
      {receiptModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <div className="text-center border-b border-dashed border-slate-300 pb-4">
              <div
                className="w-10 h-10 rounded-xl text-white font-extrabold flex items-center justify-center mx-auto mb-2"
                style={{ backgroundColor: tenant.primary }}
              >
                {tenant.logoText}
              </div>
              <h3 className="font-extrabold text-base text-slate-900">{tenant.name}</h3>
              <p className="text-[11px] text-slate-500">{tenant.city}</p>
              <p className="text-[11px] font-bold text-slate-700 mt-1">
                Receipt: {receiptModalOrder.id} • {receiptModalOrder.table}
              </p>
              <p className="text-[10px] text-slate-400">
                Paid via {receiptModalOrder.paymentMethod} at {receiptModalOrder.settledAt}
              </p>
            </div>

            <div className="py-3 border-b border-dashed border-slate-300 space-y-1.5 text-xs">
              {receiptModalOrder.items.map((i) => (
                <div key={i.id} className="flex justify-between">
                  <span className="text-slate-700">
                    {i.qty}x {i.name}
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatMoney(getItemPrice(i) * i.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="py-3 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatMoney(receiptModalOrder.subtotal)}</span>
              </div>
              {receiptModalOrder.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Discount</span>
                  <span>-{formatMoney(receiptModalOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Tax</span>
                <span>{formatMoney(receiptModalOrder.tax)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
                <span>TOTAL PAID</span>
                <span>{formatMoney(receiptModalOrder.grandTotal)}</span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                onClick={() => setReceiptModalOrder(null)}
                className="flex-1 py-2.5 rounded-xl text-white font-extrabold text-xs"
                style={{ backgroundColor: tenant.primary }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* KAROBAR JADEED AGENCY FOOTER ATTRIBUTION                             */}
      {/* ==================================================================== */}
      <footer className="bg-white border-t border-slate-200/80 py-4 px-4 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div className="text-xs text-slate-500">
            Powered by{' '}
            <a
              href="https://www.karobar-jadeed.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-extrabold text-[#0B2559] hover:underline"
            >
              Karobar Jadeed
            </a>{' '}
            • www.karobar-jadeed.com •{' '}
            <a
              href="https://wa.me/923116343478"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#059669] hover:underline"
            >
              0311-6343478
            </a>
          </div>
          <div className="font-urdu text-xs text-[#0B2559] font-bold" dir="rtl">
            اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے
          </div>
        </div>
      </footer>
    </div>
  );
}