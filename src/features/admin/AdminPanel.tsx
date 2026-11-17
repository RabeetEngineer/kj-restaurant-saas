'use client';

import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Receipt,
  Users,
  ToggleLeft,
  ToggleRight,
  Search,
  Trophy,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useMenu, FALLBACK_DISH_IMAGE } from '@/features/menu';
import { useOrders } from '@/features/orders';
import { CsvMenuImporter } from './CsvMenuImporter';
import { QrStandeeGenerator } from './QrStandeeGenerator';

interface AdminPanelProps {
  /** Opens the customer menu pre-set to a table (simulated QR scan). */
  onTestScan: (table: string) => void;
}

type StockFilter = 'all' | 'in' | 'out';

export function AdminPanel({ onTestScan }: AdminPanelProps) {
  const { tenant, getItemPrice, formatMoney } = useTenant();
  const { menu, categories, tables, toggleMenuAvailability, setAllAvailability } = useMenu();
  const { orders } = useOrders();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [stock, setStock] = useState<StockFilter>('all');

  const analytics = useMemo(() => {
    const baseRevenue = tenant.currency === 'PKR' ? 148500 : tenant.currency === 'AED' ? 4280 : 1180;
    const liveValue = orders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0),
      0
    );
    const totalRevenue = baseRevenue + liveValue;
    const totalOrders = 46 + orders.length;
    const diningTables = tables.filter((t) => t !== 'Takeaway');
    const activeTables = new Set(
      orders.filter((o) => o.status !== 'completed' && o.table !== 'Takeaway').map((o) => o.table)
    ).size;
    return {
      totalRevenue,
      totalOrders,
      avgOrder: Math.round(totalRevenue / totalOrders),
      activeTables,
      tableCount: diningTables.length,
    };
  }, [orders, tenant.currency, getItemPrice, tables]);

  const topSellers = useMemo(() => {
    const byName = new Map<string, number>();
    orders.forEach((o) => o.items.forEach((i) => byName.set(i.name, (byName.get(i.name) ?? 0) + i.qty)));
    return Array.from(byName.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [orders]);
  const topMax = topSellers[0]?.[1] ?? 1;

  const inStockCount = menu.filter((m) => m.available).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.filter(
      (m) =>
        (category === 'All' || m.category === category) &&
        (stock === 'all' || (stock === 'in' ? m.available : !m.available)) &&
        (q === '' || m.name.toLowerCase().includes(q))
    );
  }, [menu, query, category, stock]);

  const kpis = [
    {
      label: "Today's Revenue",
      value: formatMoney(analytics.totalRevenue),
      sub: '+18.4% vs yesterday',
      subClass: 'text-emerald-600',
      icon: <TrendingUp className="w-4 h-4" />,
      bg: tenant.accent,
    },
    {
      label: 'Total Orders',
      value: String(analytics.totalOrders),
      sub: 'QR Dine-in + Counter POS',
      subClass: 'text-slate-500',
      icon: <ShoppingBag className="w-4 h-4" />,
      bg: tenant.primary,
    },
    {
      label: 'Avg. Order Value',
      value: formatMoney(analytics.avgOrder),
      sub: 'Per table ticket',
      subClass: 'text-slate-500',
      icon: <Receipt className="w-4 h-4" />,
      bg: '#0284C7',
    },
    {
      label: 'Active Tables',
      value: `${analytics.activeTables} / ${analytics.tableCount}`,
      sub: 'Live floor occupancy',
      subClass: 'text-slate-500',
      icon: <Users className="w-4 h-4" />,
      bg: '#F59E0B',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{k.label}</span>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: k.bg }}>
                {k.icon}
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 mt-3">{k.value}</p>
            <span className={`inline-block text-[11px] font-semibold mt-1 ${k.subClass}`}>{k.sub}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Stock manager */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Live Menu Stock &amp; Availability</h3>
                <p className="text-xs text-slate-500">
                  {inStockCount} in stock • {menu.length - inStockCount} sold out. Changes reach customer QR menus and
                  the POS instantly.
                </p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button
                  onClick={() => setAllAvailability(true)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                >
                  All in stock
                </button>
                <button
                  onClick={() => setAllAvailability(false)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                >
                  All sold out
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dishes..."
                  aria-label="Search dishes"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by category"
                className="px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All categories' : c}
                  </option>
                ))}
              </select>
              <select
                value={stock}
                onChange={(e) => setStock(e.target.value as StockFilter)}
                aria-label="Filter by stock status"
                className="px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
              >
                <option value="all">All stock</option>
                <option value="in">In stock</option>
                <option value="out">Sold out</option>
              </select>
            </div>

            <div className="divide-y divide-slate-100 max-h-[28rem] overflow-y-auto pr-1">
              {filtered.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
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
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.category} •{' '}
                        <span className="font-bold text-slate-700">{formatMoney(getItemPrice(item))}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleMenuAvailability(item.id)}
                    aria-pressed={item.available}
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
              {filtered.length === 0 && (
                <p className="text-center text-xs text-slate-400 py-8">No dishes match these filters.</p>
              )}
            </div>
          </div>

          {/* Top sellers */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 mb-3">
              <Trophy className="w-4 h-4" style={{ color: tenant.accent }} /> Top Sellers (live tickets)
            </h3>
            {topSellers.length === 0 ? (
              <p className="text-xs text-slate-400">No orders yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {topSellers.map(([name, qty]) => (
                  <li key={name}>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                      <span className="truncate pr-2">{name}</span>
                      <span>{qty} sold</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${(qty / topMax) * 100}%`, backgroundColor: tenant.accent }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* QR standees */}
        <div className="lg:col-span-5">
          <QrStandeeGenerator onTestScan={onTestScan} />
        </div>
      </div>

      <CsvMenuImporter />
    </div>
  );
}
