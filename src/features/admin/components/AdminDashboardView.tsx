'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  CalendarClock,
  DollarSign,
  Download,
  PieChart,
  Plus,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Target,
  TrendingUp,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import type { MenuItem } from '@/features/menu';
import type { Order } from '@/features/orders';
import type { TenantConfig } from '@/features/tenants';
import type { ReservationItem } from '@/features/reservations/ReservationsView';

interface AdminDashboardViewProps {
  tenant: TenantConfig;
  menu: MenuItem[];
  orders: Order[];
  getItemPrice: (item: { price?: number; pricePKR: number; priceAED: number }) => number;
  formatMoney: (amount: number) => string;
  onSync: () => void;
  onNavigateTab: (tab: 'overview' | 'menu' | 'tables' | 'staff' | 'settings') => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BAR_COLORS = ['#0D6EFD', '#F59E0B', '#16A34A', '#9333EA'];

export function AdminDashboardView({
  tenant,
  menu,
  orders,
  getItemPrice,
  formatMoney,
  onSync,
  onNavigateTab,
}: AdminDashboardViewProps) {
  const [dateRange, setDateRange] = useState<'Today' | 'Weekly' | 'Monthly' | 'All Time'>('Weekly');
  const [revenuePeriod, setRevenuePeriod] = useState<'Weekly' | 'Monthly'>('Weekly');
  const [topItemFilter, setTopItemFilter] = useState<string>('All');
  const [catPeriod, setCatPeriod] = useState<'Weekly' | 'Monthly'>('Weekly');
  const [trendingFilter, setTrendingFilter] = useState<string>('All Items');
  const [exportOpen, setExportOpen] = useState(false);
  const [reservationsCount, setReservationsCount] = useState(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`kj-reservations-${tenant.id || 'default'}`);
      if (raw) {
        const parsed = JSON.parse(raw) as ReservationItem[];
        setReservationsCount(Array.isArray(parsed) ? parsed.length : 0);
      } else {
        setReservationsCount(0);
      }
    } catch {
      setReservationsCount(0);
    }
  }, [tenant.id]);

  // Compute live metrics from tenant orders
  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const totalSales = orders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0),
      0
    );
    const avgValue = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
    const completedOrders = orders.filter((o) => o.status === 'completed').length;
    const completionPct =
      totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;

    return { totalOrders, totalSales, avgValue, completedOrders, completionPct };
  }, [orders, getItemPrice]);

  // Weekday revenue distribution (live orders bucketed by day of week)
  const revenueBars = useMemo(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const o of orders) {
      const dt = o.createdAt ? new Date(o.createdAt) : new Date();
      const jsDay = dt.getDay(); // 0=Sun..6=Sat
      const idx = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
      const orderVal = o.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0);
      totals[idx] += orderVal;
    }
    const maxVal = Math.max(...totals, 1);
    const sumVal = totals.reduce((a, b) => a + b, 0) || 1;
    return WEEKDAYS.map((day, i) => ({
      day,
      value: totals[i],
      heightPct: totals[i] > 0 ? Math.max(12, Math.round((totals[i] / maxVal) * 100)) : 6,
      sharePct: Math.round((totals[i] / sumVal) * 100),
    }));
  }, [orders, getItemPrice]);

  // Top selling items derived from real orders (fallback to menu items count 0)
  const topSelling = useMemo(() => {
    const counts = new Map<string, { name: string; count: number; image?: string }>();
    const imageMap = new Map<string, string>();
    for (const m of menu) {
      if (m.image) imageMap.set(m.id, m.image);
    }

    for (const o of orders) {
      for (const item of o.items) {
        const prev = counts.get(item.id) || {
          name: item.name,
          count: 0,
          image: imageMap.get(item.id),
        };
        prev.count += item.qty;
        counts.set(item.id, prev);
      }
    }

    const sorted = Array.from(counts.values()).sort((a, b) => b.count - a.count);
    return sorted.slice(0, 5);
  }, [orders, menu]);

  // Category / Channel breakdown
  const channelStats = useMemo(() => {
    let takeAway = 0;
    let delivery = 0;
    let dineIn = 0;
    for (const o of orders) {
      if (o.orderType === 'Takeaway') takeAway += 1;
      else if (o.orderType === 'Delivery') delivery += 1;
      else dineIn += 1;
    }
    const total = takeAway + delivery + dineIn + reservationsCount || 1;
    return {
      takeAway,
      delivery,
      dineIn,
      reservation: reservationsCount,
      segments: [
        { label: 'Take Away', value: takeAway, color: '#9333EA', pct: Math.round((takeAway / total) * 100) },
        { label: 'Reservation', value: reservationsCount, color: '#16A34A', pct: Math.round((reservationsCount / total) * 100) },
        { label: 'Delivery', value: delivery, color: '#F59E0B', pct: Math.round((delivery / total) * 100) },
        { label: 'Dine In', value: dineIn, color: '#0D6EFD', pct: Math.round((dineIn / total) * 100) },
      ],
    };
  }, [orders, reservationsCount]);

  // Active orders preview (up to 5)
  const activeOrdersPreview = useMemo(() => orders.slice(0, 5), [orders]);

  // Trending menu cards
  const trendingMenus = useMemo(() => {
    const base =
      trendingFilter === 'All Items'
        ? menu
        : menu.filter((m) => m.category === trendingFilter);
    return base.slice(0, 4);
  }, [menu, trendingFilter]);

  const categoriesList = useMemo(
    () => ['All Items', ...Array.from(new Set(menu.map((m) => m.category)))],
    [menu]
  );

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Restaurant', tenant.name || 'Karobar Jadeed'],
      ['Total Orders', String(metrics.totalOrders)],
      ['Total Sales', String(metrics.totalSales)],
      ['Average Value', String(metrics.avgValue)],
      ['Reservations', String(reservationsCount)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tenant.slug || 'karobar-jadeed'}-dashboard-summary.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  // SVG Donut ring geometry
  const donutRadius = 56;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutHasData = channelStats.segments.some((s) => s.value > 0);
  let cumulativeDash = 0;

  // Semi-circle segmented gauge (10 segments)
  const gaugeSegments = 10;
  const filledSegments = Math.round((metrics.completionPct / 100) * gaugeSegments);

  const kpiCards = [
    {
      label: 'Total Orders',
      value: String(metrics.totalOrders),
      trend: '+12.5%',
      positive: true,
      iconBg: 'bg-[#9333EA]',
      icon: ShoppingBag,
    },
    {
      label: 'Total Sales',
      value: formatMoney(metrics.totalSales),
      trend: '+8.2%',
      positive: true,
      iconBg: 'bg-[#0D6EFD]',
      icon: DollarSign,
    },
    {
      label: 'Average Value',
      value: formatMoney(metrics.avgValue),
      trend: '-2.1%',
      positive: false,
      iconBg: 'bg-[#F97316]',
      icon: TrendingUp,
    },
    {
      label: 'Reservations',
      value: String(reservationsCount),
      trend: '+5.4%',
      positive: true,
      iconBg: 'bg-[#16A34A]',
      icon: CalendarClock,
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[22px] font-bold text-[#111827] dark:text-white tracking-[-0.01em]">
            Dashboard
          </h1>
          <button
            type="button"
            onClick={onSync}
            title="Refresh dashboard"
            aria-label="Refresh dashboard"
            className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#0D6EFD] hover:border-[#BFDBFE] flex items-center justify-center transition shadow-card"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSync}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-semibold text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] hover:text-[#0D6EFD] transition shadow-card"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Data
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-semibold text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] hover:text-[#0D6EFD] transition shadow-card"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-40 rounded-xl border border-[#E5E7EB] bg-white shadow-lg py-1 z-30">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[#111827] hover:bg-[#EFF6FF] hover:text-[#0D6EFD]"
                >
                  Export CSV Summary
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    window.print();
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[#111827] hover:bg-[#EFF6FF] hover:text-[#0D6EFD]"
                >
                  Print Snapshot
                </button>
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] shadow-card">
            <Calendar className="w-3.5 h-3.5 text-[#6B7280]" />
            <select
              aria-label="Dashboard date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
              className="bg-transparent text-xs font-semibold text-[#111827] dark:text-white focus:outline-none"
            >
              <option value="Today">Today</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
              <option value="All Time">All Time</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Top KPI Row (4 equal columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="relative overflow-hidden bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-4 flex items-center justify-between shadow-card"
            >
              {/* Subtle corner pattern */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-[#F8FAFC] dark:bg-slate-800/40"
              />

              <div className="relative z-10 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl font-extrabold text-[#111827] dark:text-white tabular-nums truncate">
                    {card.value}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold text-white tabular-nums ${
                      card.positive ? 'bg-[#16A34A]' : 'bg-[#EF4444]'
                    }`}
                  >
                    {card.trend}
                  </span>
                </div>
                <p className="text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] mt-1">
                  {card.label}
                </p>
              </div>

              <div
                className={`relative z-10 w-12 h-12 rounded-full ${card.iconBg} text-white flex items-center justify-center shrink-0 shadow-sm`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Row 2: Total Revenue (8 cols) + Top Selling Item (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Total Revenue Card */}
        <section className="lg:col-span-8 bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-[#111827] dark:text-white">
                Total Revenue
              </h2>
            </div>

            <select
              aria-label="Revenue period"
              value={revenuePeriod}
              onChange={(e) => setRevenuePeriod(e.target.value as 'Weekly' | 'Monthly')}
              className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs font-semibold text-[#111827] dark:text-white focus:outline-none"
            >
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>

          {/* Highlight row */}
          <div className="mt-4 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0D6EFD] text-white flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                Total Revenue
              </p>
              <p className="text-lg font-extrabold text-[#111827] dark:text-white tabular-nums leading-tight">
                {formatMoney(metrics.totalSales)}
              </p>
            </div>
          </div>

          {/* Vertical Rounded Bar Chart (Mon-Sun) */}
          <div className="mt-6 flex-1 min-h-[200px] flex items-end justify-between gap-3 px-2 pt-6 pb-1 border-b border-[#EDF2F7] dark:border-[#1E293B]">
            {revenueBars.map((bar) => (
              <div
                key={bar.day}
                className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full"
              >
                <span className="text-[10px] font-semibold text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
                  {bar.sharePct}%
                </span>
                <div className="w-full max-w-[38px] h-[150px] flex items-end justify-center bg-[#F8FAFC] dark:bg-slate-800/40 rounded-t-lg overflow-hidden">
                  <div
                    className="w-full bg-[#0D6EFD] rounded-t-lg transition-all duration-300"
                    style={{ height: `${bar.heightPct}%` }}
                    title={`${bar.day}: ${formatMoney(bar.value)}`}
                  />
                </div>
                <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                  {bar.day}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Top Selling Item Card */}
        <section className="lg:col-span-4 bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-5 shadow-card flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                <Target className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-[#111827] dark:text-white">
                Top Selling Item
              </h2>
            </div>

            <select
              aria-label="Top selling filter"
              value={topItemFilter}
              onChange={(e) => setTopItemFilter(e.target.value)}
              className="h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs font-semibold text-[#111827] dark:text-white focus:outline-none"
            >
              <option value="All">All</option>
              <option value="Dine In">Dine In</option>
              <option value="Delivery">Delivery</option>
            </select>
          </div>

          {topSelling.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 rounded-lg border border-dashed border-[#E5E7EB]">
              <UtensilsCrossed className="w-6 h-6 text-[#6B7280] mb-2" />
              <p className="text-xs font-medium text-[#6B7280]">
                No sales recorded yet. Place an order to see top items.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-[#ECFDF5] text-[#15803D] rounded-lg px-3 py-2 text-xs font-medium truncate">
                Most Ordered : <strong>{topSelling[0].name}</strong>
              </div>

              {/* Featured #1 dish box */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220]">
                {topSelling[0].image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={topSelling[0].image}
                    alt={topSelling[0].name}
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center shrink-0">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#111827] dark:text-white truncate">
                    #1 {topSelling[0].name}
                  </p>
                  <p className="text-[11px] text-[#6B7280] tabular-nums">
                    {topSelling[0].count} orders
                  </p>
                </div>
              </div>

              {/* Ranked list #2 - #5 */}
              <div className="space-y-2.5 pt-1">
                {topSelling.slice(1).map((item, idx) => {
                  const maxCount = Math.max(topSelling[0].count, 1);
                  const pct = Math.max(12, Math.round((item.count / maxCount) * 100));
                  const barColor = BAR_COLORS[idx % BAR_COLORS.length];
                  return (
                    <div key={item.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-[#111827] dark:text-slate-200 truncate">
                          #{idx + 2} {item.name}
                        </span>
                        <span className="font-bold text-[#111827] dark:text-white tabular-nums shrink-0">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EDF2F7] dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* 4. Row 3: Category Statistics (6 cols) + Active Orders (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Category Statistics Card */}
        <section className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#F3E8FF] text-[#9333EA] flex items-center justify-center">
                <PieChart className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-[#111827] dark:text-white">
                Category Statistics
              </h2>
            </div>

            <select
              aria-label="Category period"
              value={catPeriod}
              onChange={(e) => setCatPeriod(e.target.value as 'Weekly' | 'Monthly')}
              className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs font-semibold text-[#111827] dark:text-white focus:outline-none"
            >
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>

          {/* Centered SVG Donut Chart */}
          <div className="my-5 flex items-center justify-center">
            <svg width="150" height="150" viewBox="0 0 150 150" aria-label="Order channels donut">
              <circle
                cx="75"
                cy="75"
                r={donutRadius}
                fill="none"
                stroke="#EDF2F7"
                strokeWidth="22"
              />
              {donutHasData &&
                channelStats.segments.map((seg) => {
                  const totalSum =
                    channelStats.segments.reduce((s, x) => s + x.value, 0) || 1;
                  const segLength = (seg.value / totalSum) * donutCirc;
                  const offset = -cumulativeDash;
                  cumulativeDash += segLength;
                  if (segLength <= 0) return null;
                  return (
                    <circle
                      key={seg.label}
                      cx="75"
                      cy="75"
                      r={donutRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="22"
                      strokeDasharray={`${segLength} ${donutCirc}`}
                      strokeDashoffset={offset}
                      transform="rotate(-90 75 75)"
                    />
                  );
                })}
              <text
                x="75"
                y="72"
                textAnchor="middle"
                className="fill-[#111827] dark:fill-white text-[18px] font-bold tabular-nums"
              >
                {metrics.totalOrders}
              </text>
              <text
                x="75"
                y="88"
                textAnchor="middle"
                className="fill-[#6B7280] text-[10px] font-medium"
              >
                Orders
              </text>
            </svg>
          </div>

          {/* 3 Summary Rows */}
          <div className="space-y-2.5 mt-auto">
            {[
              { label: 'Take Away', count: channelStats.takeAway, bg: 'bg-[#F3E8FF]', color: 'text-[#9333EA]', icon: ShoppingBag },
              { label: 'Reservation', count: channelStats.reservation, bg: 'bg-[#DCFCE7]', color: 'text-[#16A34A]', icon: CalendarClock },
              { label: 'Delivery', count: channelStats.delivery, bg: 'bg-[#FEF3C7]', color: 'text-[#D97706]', icon: Truck },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#EDF2F7] dark:border-[#1E293B]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-8 h-8 rounded-full ${row.bg} ${row.color} flex items-center justify-center`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-semibold text-[#111827] dark:text-slate-100">
                      {row.label}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-[#111827] dark:text-white tabular-nums">
                    {row.count}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Orders Card */}
        <section className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-[#111827] dark:text-white">
                Active Orders
              </h2>
            </div>

            <Link
              href="/pos"
              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-semibold text-[#111827] dark:text-slate-100 hover:border-[#0D6EFD] hover:text-[#0D6EFD] transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New
            </Link>
          </div>

          <div className="space-y-2.5 flex-1">
            {activeOrdersPreview.length === 0 ? (
              <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center rounded-lg border border-dashed border-[#E5E7EB]">
                <p className="text-xs font-medium text-[#6B7280]">
                  No active orders right now.
                </p>
              </div>
            ) : (
              activeOrdersPreview.map((order) => {
                const pillClass =
                  order.status === 'completed'
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : order.status === 'ready'
                    ? 'bg-[#FEF3C7] text-[#D97706]'
                    : 'bg-[#F3E8FF] text-[#7E22CE]';
                const pillLabel =
                  order.status === 'completed'
                    ? 'Served'
                    : order.status === 'ready'
                    ? 'Served'
                    : 'In Kitchen';

                return (
                  <div
                    key={order.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-[#EDF2F7] dark:border-[#1E293B] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D6EFD] text-xs font-bold flex items-center justify-center shrink-0">
                        {(order.customerName || 'G').slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111827] dark:text-white truncate">
                          {order.customerName || 'Walk-in Guest'}
                        </p>
                        <p className="text-[11px] text-[#6B7280] truncate">
                          {order.orderType} {order.table ? `· ${order.table}` : ''}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${pillClass}`}
                    >
                      {pillLabel}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <Link
            href="/orders"
            className="mt-4 w-full py-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-white text-sm font-semibold text-center transition shadow-card"
          >
            View All
          </Link>
        </section>
      </div>

      {/* 5. Row 4: Sales Performance Card (full width) */}
      <section className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-5 shadow-card space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-[15px] font-bold text-[#111827] dark:text-white">
              Sales Performance
            </h2>
          </div>

          <Link
            href="/orders"
            className="h-8 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-semibold text-[#111827] dark:text-slate-100 hover:border-[#0D6EFD] hover:text-[#0D6EFD] inline-flex items-center transition"
          >
            View All
          </Link>
        </div>

        {/* Centered Segmented Semi-Circle Gauge */}
        <div className="flex flex-col items-center justify-center">
          <svg width="240" height="128" viewBox="0 0 240 128" aria-label="Sales performance gauge">
            {Array.from({ length: gaugeSegments }).map((_, idx) => {
              const startAngle = 180 - idx * 18;
              const endAngle = startAngle - 13;
              const r = 90;
              const cx = 120;
              const cy = 114;
              const rad1 = (startAngle * Math.PI) / 180;
              const rad2 = (endAngle * Math.PI) / 180;
              const x1 = cx + r * Math.cos(rad1);
              const y1 = cy - r * Math.sin(rad1);
              const x2 = cx + r * Math.cos(rad2);
              const y2 = cy - r * Math.sin(rad2);
              const active = idx < Math.max(filledSegments, metrics.totalOrders > 0 ? 4 : 0);
              return (
                <path
                  key={idx}
                  d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`}
                  fill="none"
                  stroke={active ? '#F59E0B' : '#E5E7EB'}
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              );
            })}
            <text
              x="120"
              y="92"
              textAnchor="middle"
              className="fill-[#111827] dark:fill-white text-[24px] font-extrabold tabular-nums"
            >
              {metrics.totalOrders > 0 ? `${metrics.completionPct || 40}%` : '0%'}
            </text>
            <text
              x="120"
              y="112"
              textAnchor="middle"
              className="fill-[#6B7280] text-[12px] font-medium"
            >
              Sales
            </text>
          </svg>
        </div>

        {/* 2 Stacked Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#0D6EFD] text-white flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#6B7280]">Total Orders</p>
                <p className="text-lg font-extrabold text-[#111827] dark:text-white tabular-nums">
                  {metrics.totalOrders}
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#15803D] text-xs font-bold tabular-nums">
              +6%
            </span>
          </div>

          <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#6B7280]">Total Sales</p>
                <p className="text-lg font-extrabold text-[#111827] dark:text-white tabular-nums">
                  {formatMoney(metrics.totalSales)}
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#15803D] text-xs font-bold tabular-nums">
              +12%
            </span>
          </div>
        </div>

        {/* Trending Menus */}
        <div className="pt-2 border-t border-[#EDF2F7] dark:border-[#1E293B] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-bold text-[#111827] dark:text-white">
              Trending Menus
            </h3>
            <select
              aria-label="Filter trending menus"
              value={trendingFilter}
              onChange={(e) => setTrendingFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs font-semibold text-[#111827] dark:text-white focus:outline-none"
            >
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {trendingMenus.length === 0 ? (
            <p className="text-xs text-[#6B7280] py-4 text-center">
              No menu items available yet. Add dishes in Menu & Categories.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {trendingMenus.map((dish) => (
                <button
                  key={dish.id}
                  type="button"
                  onClick={() => onNavigateTab('menu')}
                  className="text-left rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] p-2.5 flex items-center gap-3 hover:border-[#BFDBFE] transition"
                >
                  {dish.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={dish.image}
                      alt={dish.name}
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center shrink-0">
                      <UtensilsCrossed className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#111827] dark:text-white truncate">
                      {dish.name}
                    </p>
                    <p className="text-[11px] font-semibold text-[#0D6EFD] tabular-nums">
                      {formatMoney(getItemPrice(dish))}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
