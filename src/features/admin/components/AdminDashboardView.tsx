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
const BAR_COLORS = ['#176B52', '#C48A32', '#26845B', '#B38A4A'];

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

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalOrders = activeOrders.length;
    const totalSales = activeOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0),
      0
    );
    const avgValue = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
    const completedOrders = activeOrders.filter((o) => o.status === 'completed').length;
    const completionPct =
      totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;

    return { totalOrders, totalSales, avgValue, completedOrders, completionPct };
  }, [orders, getItemPrice]);

  const revenueBars = useMemo(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      const dt = o.createdAt ? new Date(o.createdAt) : new Date();
      const jsDay = dt.getDay();
      const idx = jsDay === 0 ? 6 : jsDay - 1;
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
        { label: 'Take Away', value: takeAway, color: '#103A2D', pct: Math.round((takeAway / total) * 100) },
        { label: 'Reservation', value: reservationsCount, color: '#26845B', pct: Math.round((reservationsCount / total) * 100) },
        { label: 'Delivery', value: delivery, color: '#C48A32', pct: Math.round((delivery / total) * 100) },
        { label: 'Dine In', value: dineIn, color: '#176B52', pct: Math.round((dineIn / total) * 100) },
      ],
    };
  }, [orders, reservationsCount]);

  const activeOrdersPreview = useMemo(() => orders.slice(0, 5), [orders]);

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

  const donutRadius = 56;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutHasData = channelStats.segments.some((s) => s.value > 0);
  let cumulativeDash = 0;

  const gaugeSegments = 10;
  const filledSegments = Math.round((metrics.completionPct / 100) * gaugeSegments);

  const kpiCards = [
    {
      label: 'Total Orders',
      value: String(metrics.totalOrders),
      sub: `${metrics.completedOrders} completed`,
      iconBg: 'bg-[#103A2D]',
      icon: ShoppingBag,
    },
    {
      label: 'Total Sales',
      value: formatMoney(metrics.totalSales),
      sub: tenant.currency,
      iconBg: 'bg-[#176B52]',
      icon: DollarSign,
    },
    {
      label: 'Average Value',
      value: formatMoney(metrics.avgValue),
      sub: 'Per order',
      iconBg: 'bg-[#B38A4A]',
      icon: TrendingUp,
    },
    {
      label: 'Reservations',
      value: String(reservationsCount),
      sub: 'Tracked bookings',
      iconBg: 'bg-[#26845B]',
      icon: CalendarClock,
    },
  ];

  return (
    <div className="space-y-3.5">
      {/* 1. Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[22px] font-bold text-[#202C26] dark:text-[#F2F5F0] tracking-[-0.01em]">
            Dashboard
          </h1>
          <button
            type="button"
            onClick={onSync}
            title="Refresh dashboard"
            aria-label="Refresh dashboard"
            className="w-9 h-9 rounded-full border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#176B52] hover:border-[#C5DDD1] flex items-center justify-center transition shadow-card"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSync}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] transition shadow-card"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Data
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] transition shadow-card"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1 z-30">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                >
                  Export CSV Summary
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    window.print();
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                >
                  Print Snapshot
                </button>
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-card">
            <Calendar className="w-3.5 h-3.5 text-[#68736C]" />
            <select
              aria-label="Dashboard date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
              className="bg-transparent text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] focus:outline-none"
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
              className="relative overflow-hidden bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-4 flex items-center justify-between shadow-card"
            >
              <div className="relative z-10 min-w-0">
                <p className="text-xs font-medium text-[#68736C] dark:text-[#9AA89F]">
                  {card.label}
                </p>
                <p className="text-xl font-extrabold text-[#202C26] dark:text-[#F2F5F0] tabular-nums truncate mt-1">
                  {card.value}
                </p>
                <p className="text-[11px] font-medium text-[#A1AAA2] mt-0.5 tabular-nums">
                  {card.sub}
                </p>
              </div>

              <div
                className={`relative z-10 w-12 h-12 rounded-[12px] ${card.iconBg} text-white flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Row 2: Total Revenue (8 cols) + Top Selling Item (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-8 bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-[8px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-[#202C26] dark:text-[#F2F5F0]">
                Total Revenue
              </h2>
            </div>

            <select
              aria-label="Revenue period"
              value={revenuePeriod}
              onChange={(e) => setRevenuePeriod(e.target.value as 'Weekly' | 'Monthly')}
              className="h-8 px-2.5 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] focus:outline-none"
            >
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[9px] bg-[#176B52] text-white flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#68736C] dark:text-[#9AA89F]">
                Total Revenue
              </p>
              <p className="text-lg font-extrabold text-[#202C26] dark:text-[#F2F5F0] tabular-nums leading-tight">
                {formatMoney(metrics.totalSales)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex-1 min-h-[200px] flex items-end justify-between gap-3 px-2 pt-6 pb-1 border-b border-[#E3E8DF] dark:border-[#25372E]">
            {revenueBars.map((bar) => (
              <div
                key={bar.day}
                className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full"
              >
                <span className="text-[10px] font-semibold text-[#68736C] dark:text-[#9AA89F] tabular-nums">
                  {bar.sharePct}%
                </span>
                <div className="w-full max-w-[38px] h-[150px] flex items-end justify-center bg-[#EDF1EA] dark:bg-[#1B2A23] rounded-t-[8px] overflow-hidden">
                  <div
                    className="w-full bg-[#176B52] rounded-t-[8px] transition-all duration-300"
                    style={{ height: `${bar.heightPct}%` }}
                    title={`${bar.day}: ${formatMoney(bar.value)}`}
                  />
                </div>
                <span className="text-[11px] font-medium text-[#68736C] dark:text-[#9AA89F]">
                  {bar.day}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-5 shadow-card flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-[8px] bg-[#F5EFE4] text-[#B38A4A] flex items-center justify-center">
                <Target className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-[#202C26] dark:text-[#F2F5F0]">
                Top Selling Item
              </h2>
            </div>

            <select
              aria-label="Top selling filter"
              value={topItemFilter}
              onChange={(e) => setTopItemFilter(e.target.value)}
              className="h-8 px-2 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] focus:outline-none"
            >
              <option value="All">All</option>
              <option value="Dine In">Dine In</option>
              <option value="Delivery">Delivery</option>
            </select>
          </div>

          {topSelling.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 rounded-[12px] border border-dashed border-[#D2DAD0]">
              <UtensilsCrossed className="w-6 h-6 text-[#A1AAA2] mb-2" />
              <p className="text-xs font-medium text-[#68736C]">
                No sales recorded yet. Place an order to see top items.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-[#E7F3EC] text-[#26845B] rounded-[9px] px-3 py-2 text-xs font-medium truncate">
                Most Ordered : <strong>{topSelling[0].name}</strong>
              </div>

              <div className="flex items-center gap-3 p-2.5 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512]">
                {topSelling[0].image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={topSelling[0].image}
                    alt={topSelling[0].name}
                    className="w-12 h-12 rounded-[9px] object-cover shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-[9px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center shrink-0">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                    #1 {topSelling[0].name}
                  </p>
                  <p className="text-[11px] text-[#68736C] tabular-nums">
                    {topSelling[0].count} orders
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                {topSelling.slice(1).map((item, idx) => {
                  const maxCount = Math.max(topSelling[0].count, 1);
                  const pct = Math.max(12, Math.round((item.count / maxCount) * 100));
                  const barColor = BAR_COLORS[idx % BAR_COLORS.length];
                  return (
                    <div key={item.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-[#202C26] dark:text-[#F2F5F0] truncate">
                          #{idx + 2} {item.name}
                        </span>
                        <span className="font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums shrink-0">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EDF1EA] dark:bg-[#1B2A23] overflow-hidden">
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
        <section className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-[8px] bg-[#EDF1EA] text-[#103A2D] flex items-center justify-center">
                <PieChart className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-[#202C26] dark:text-[#F2F5F0]">
                Category Statistics
              </h2>
            </div>

            <select
              aria-label="Category period"
              value={catPeriod}
              onChange={(e) => setCatPeriod(e.target.value as 'Weekly' | 'Monthly')}
              className="h-8 px-2.5 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] focus:outline-none"
            >
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>

          <div className="my-5 flex items-center justify-center">
            <svg width="150" height="150" viewBox="0 0 150 150" aria-label="Order channels donut">
              <circle
                cx="75"
                cy="75"
                r={donutRadius}
                fill="none"
                stroke="#EDF1EA"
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
                className="fill-[#202C26] dark:fill-[#F2F5F0] text-[18px] font-bold tabular-nums"
              >
                {metrics.totalOrders}
              </text>
              <text
                x="75"
                y="88"
                textAnchor="middle"
                className="fill-[#68736C] text-[10px] font-medium"
              >
                Orders
              </text>
            </svg>
          </div>

          <div className="space-y-2.5 mt-auto">
            {[
              { label: 'Take Away', count: channelStats.takeAway, bg: 'bg-[#EDF1EA]', color: 'text-[#103A2D]', icon: ShoppingBag },
              { label: 'Reservation', count: channelStats.reservation, bg: 'bg-[#E7F3EC]', color: 'text-[#26845B]', icon: CalendarClock },
              { label: 'Delivery', count: channelStats.delivery, bg: 'bg-[#FAF1E2]', color: 'text-[#C48A32]', icon: Truck },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#E3E8DF] dark:border-[#25372E]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-8 h-8 rounded-full ${row.bg} ${row.color} flex items-center justify-center`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0]">
                      {row.label}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                    {row.count}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-[8px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-[#202C26] dark:text-[#F2F5F0]">
                Active Orders
              </h2>
            </div>

            <Link
              href="/pos"
              className="inline-flex items-center gap-1 h-8 px-3 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New
            </Link>
          </div>

          <div className="space-y-2.5 flex-1">
            {activeOrdersPreview.length === 0 ? (
              <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center rounded-[12px] border border-dashed border-[#D2DAD0]">
                <p className="text-xs font-medium text-[#68736C]">
                  No active orders right now.
                </p>
              </div>
            ) : (
              activeOrdersPreview.map((order) => {
                const pillClass =
                  order.status === 'completed'
                    ? 'bg-[#E7F3EC] text-[#26845B]'
                    : order.status === 'ready'
                    ? 'bg-[#FAF1E2] text-[#C48A32]'
                    : 'bg-[#E6F1EB] text-[#176B52]';
                const pillLabel =
                  order.status === 'completed'
                    ? 'Completed'
                    : order.status === 'ready'
                    ? 'Ready'
                    : 'In Kitchen';

                return (
                  <div
                    key={order.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-[10px] border border-[#E3E8DF] dark:border-[#25372E] hover:bg-[#F6F7F3] dark:hover:bg-[#1B2A23]/40 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#E6F1EB] border border-[#C5DDD1] text-[#176B52] text-xs font-bold flex items-center justify-center shrink-0">
                        {(order.customerName || 'G').slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                          {order.customerName || 'Walk-in Guest'}
                        </p>
                        <p className="text-[11px] text-[#68736C] truncate">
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
            className="mt-4 w-full py-2.5 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-sm font-semibold text-center transition shadow-card"
          >
            View All
          </Link>
        </section>
      </div>

      {/* 5. Row 4: Sales Performance Card */}
      <section className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-5 shadow-card space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-[8px] bg-[#F5EFE4] text-[#B38A4A] flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-[15px] font-bold text-[#202C26] dark:text-[#F2F5F0]">
              Sales Performance
            </h2>
          </div>

          <Link
            href="/orders"
            className="h-8 px-3 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] inline-flex items-center transition"
          >
            View All
          </Link>
        </div>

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
              const active = idx < filledSegments;
              return (
                <path
                  key={idx}
                  d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`}
                  fill="none"
                  stroke={active ? '#176B52' : '#E3E8DF'}
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              );
            })}
            <text
              x="120"
              y="92"
              textAnchor="middle"
              className="fill-[#202C26] dark:fill-[#F2F5F0] text-[24px] font-extrabold tabular-nums"
            >
              {metrics.completionPct}%
            </text>
            <text
              x="120"
              y="112"
              textAnchor="middle"
              className="fill-[#68736C] text-[12px] font-medium"
            >
              Completed
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-4 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[10px] bg-[#103A2D] text-white flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#68736C]">Total Orders</p>
                <p className="text-lg font-extrabold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                  {metrics.totalOrders}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E7F3EC] text-[#26845B] text-xs font-bold tabular-nums">
              {metrics.completedOrders} Done
            </span>
          </div>

          <div className="p-4 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[10px] bg-[#176B52] text-white flex items-center justify-center shrink-0">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#68736C]">Total Sales</p>
                <p className="text-lg font-extrabold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                  {formatMoney(metrics.totalSales)}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F5EFE4] text-[#B38A4A] text-xs font-bold tabular-nums">
              {tenant.currency}
            </span>
          </div>
        </div>

        {/* Trending Menus */}
        <div className="pt-2 border-t border-[#E3E8DF] dark:border-[#25372E] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-bold text-[#202C26] dark:text-[#F2F5F0]">
              Trending Menus
            </h3>
            <select
              aria-label="Filter trending menus"
              value={trendingFilter}
              onChange={(e) => setTrendingFilter(e.target.value)}
              className="h-8 px-2.5 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] focus:outline-none"
            >
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {trendingMenus.length === 0 ? (
            <p className="text-xs text-[#68736C] py-4 text-center">
              No menu items available yet. Add dishes in Menu &amp; Categories.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {trendingMenus.map((dish) => (
                <button
                  key={dish.id}
                  type="button"
                  onClick={() => onNavigateTab('menu')}
                  className="text-left rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] p-2.5 flex items-center gap-3 hover:border-[#C5DDD1] transition"
                >
                  {dish.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={dish.image}
                      alt={dish.name}
                      className="w-12 h-12 rounded-[9px] object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-[9px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center shrink-0">
                      <UtensilsCrossed className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                      {dish.name}
                    </p>
                    <p className="text-[11px] font-semibold text-[#176B52] tabular-nums">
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
