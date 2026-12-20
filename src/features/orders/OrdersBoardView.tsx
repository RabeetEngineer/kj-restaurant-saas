'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bike,
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  LayoutGrid,
  List,
  Loader2,
  MoreVertical,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  UserX,
} from 'lucide-react';
import { useOrders } from './OrdersContext';
import type { Order, OrderStatus } from './types';
import { useTenant } from '@/features/tenants';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';

type FilterTab = 'all' | 'pending' | 'in_progress' | 'completed' | 'cancelled';
type DisplayStatus = 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
type DateRangePreset = 'Today' | 'Last 7 Days' | 'Last 30 Days' | 'All Time';

function mapOrderToDisplayStatus(
  status: OrderStatus,
  cancelledIds: Set<string>,
  orderId: string
): DisplayStatus {
  if (cancelledIds.has(orderId)) return 'Cancelled';
  if (status === 'pending') return 'Pending';
  if (status === 'preparing' || status === 'ready') return 'In Progress';
  return 'Completed';
}

function inferVeg(name: string): boolean {
  const hay = name.toLowerCase();
  const nonVegTerms = [
    'chicken',
    'beef',
    'mutton',
    'fish',
    'prawn',
    'tikka',
    'karahi',
    'kebab',
    'bbq',
    'biryani',
    'burger',
    'steak',
    'seekh',
    'boti',
  ];
  return !nonVegTerms.some((t) => hay.includes(t));
}

function formatOrderTime(order: Order): string {
  if (order.createdAt) {
    return new Date(order.createdAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return `${order.createdAtMinutesAgo ?? 0}m ago`;
}

function deriveTokenNo(order: Order, fallbackIdx: number): string {
  const digits = order.id.replace(/\D/g, '');
  if (digits.length >= 2) return digits.slice(-2);
  return String(fallbackIdx + 1).padStart(2, '0');
}

function formatOrderSubline(order: Order): string {
  const typeLabel =
    order.orderType === 'Takeaway'
      ? 'Take Away'
      : order.orderType === 'Delivery'
      ? 'Delivery'
      : 'Dine In';
  const tbl = order.table?.trim();
  if (!tbl || tbl.toLowerCase() === 'takeaway' || tbl.toLowerCase() === 'delivery') {
    return `${typeLabel} | ${order.customerName || 'Guest'}`;
  }
  const cleanTbl = tbl.replace(/^table\s*/i, '');
  return `${typeLabel} | Table No : ${cleanTbl}`;
}

export function OrdersBoardView() {
  const router = useRouter();
  const { orders, isLoading, error, refetch, advanceOrderStatus } = useOrders();
  const { tenant, getItemPrice, formatMoney, triggerToast } = useTenant();

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangePreset>('All Time');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [cancelledIds, setCancelledIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);

  const pageSize = 6;

  // Date range filter
  const dateFilteredOrders = useMemo(() => {
    if (dateRange === 'All Time') return orders;
    const now = Date.now();
    const msMap: Record<Exclude<DateRangePreset, 'All Time'>, number> = {
      Today: 24 * 60 * 60 * 1000,
      'Last 7 Days': 7 * 24 * 60 * 60 * 1000,
      'Last 30 Days': 30 * 24 * 60 * 60 * 1000,
    };
    const cutoff = now - msMap[dateRange];
    return orders.filter((o) => !o.createdAt || o.createdAt >= cutoff);
  }, [orders, dateRange]);

  // Live counts for KPI strip & filter pills
  const counts = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    let cancelled = 0;
    let outForDelivery = 0;
    let confirmed = 0;

    for (const o of dateFilteredOrders) {
      const ds = mapOrderToDisplayStatus(o.status, cancelledIds, o.id);
      if (ds === 'Cancelled') {
        cancelled += 1;
      } else if (ds === 'Pending') {
        pending += 1;
        confirmed += 1;
      } else if (ds === 'In Progress') {
        inProgress += 1;
        if (o.orderType === 'Delivery') outForDelivery += 1;
      } else {
        completed += 1;
      }
    }

    return {
      all: dateFilteredOrders.length,
      confirmed,
      pending,
      inProgress,
      outForDelivery,
      completed,
      cancelled,
    };
  }, [dateFilteredOrders, cancelledIds]);

  // Tab + search filtered list
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dateFilteredOrders.filter((o) => {
      const ds = mapOrderToDisplayStatus(o.status, cancelledIds, o.id);
      if (filterTab === 'pending' && ds !== 'Pending') return false;
      if (filterTab === 'in_progress' && ds !== 'In Progress') return false;
      if (filterTab === 'completed' && ds !== 'Completed') return false;
      if (filterTab === 'cancelled' && ds !== 'Cancelled') return false;

      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.table || '').toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [dateFilteredOrders, filterTab, searchQuery, cancelledIds]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleStatusChange = (order: Order, next: DisplayStatus) => {
    if (next === 'Cancelled') {
      setCancelledIds((prev) => {
        const copy = new Set(prev);
        copy.add(order.id);
        return copy;
      });
      triggerToast(`Order #${order.id} Cancelled`, 'Marked as cancelled in view.', 'warning');
      return;
    }

    setCancelledIds((prev) => {
      if (!prev.has(order.id)) return prev;
      const copy = new Set(prev);
      copy.delete(order.id);
      return copy;
    });

    const mapped: OrderStatus =
      next === 'Pending'
        ? 'pending'
        : next === 'In Progress'
        ? 'preparing'
        : 'completed';
    advanceOrderStatus(order.id, mapped);
  };

  const kpiCards = [
    {
      label: 'Confirmed',
      value: counts.confirmed,
      bg: 'bg-[#FEF3C7]',
      color: 'text-[#D97706]',
      icon: Bookmark,
    },
    {
      label: 'Pending',
      value: counts.pending,
      bg: 'bg-[#EFF6FF]',
      color: 'text-[#0D6EFD]',
      icon: Clock,
    },
    {
      label: 'Processing',
      value: counts.inProgress,
      bg: 'bg-[#FFEDD5]',
      color: 'text-[#EA580C]',
      icon: Loader2,
    },
    {
      label: 'Out For Delivery',
      value: counts.outForDelivery,
      bg: 'bg-[#F3E8FF]',
      color: 'text-[#8B5CF6]',
      icon: Bike,
    },
    {
      label: 'Delivered',
      value: counts.completed,
      bg: 'bg-[#DCFCE7]',
      color: 'text-[#16A34A]',
      icon: CheckCircle2,
    },
    {
      label: 'Cancelled',
      value: counts.cancelled,
      bg: 'bg-[#FEE2E2]',
      color: 'text-[#EF4444]',
      icon: UserX,
    },
  ];

  const filterPills: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All Orders', count: counts.all },
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'in_progress', label: 'In Progress', count: counts.inProgress },
    { id: 'completed', label: 'Completed', count: counts.completed },
    { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ];

  if (isLoading) {
    return <SkeletonState variant="cards" count={6} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  return (
    <div className="space-y-5">
      {/* 1. Page Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[22px] font-bold text-[#111827] dark:text-white tracking-[-0.01em]">
            Orders
          </h1>
          <button
            type="button"
            onClick={() => refetch()}
            title="Refresh orders"
            aria-label="Refresh orders"
            className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#0D6EFD] hover:border-[#BFDBFE] flex items-center justify-center transition shadow-card"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Date-range picker button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDateMenuOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-sm font-medium text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] transition shadow-card"
            >
              <Calendar className="w-4 h-4 text-[#6B7280]" />
              <span>{dateRange}</span>
            </button>
            {dateMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-40 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] shadow-lg py-1 z-30">
                {(['Today', 'Last 7 Days', 'Last 30 Days', 'All Time'] as DateRangePreset[]).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDateRange(preset);
                        setDateMenuOpen(false);
                        setPage(1);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs font-medium transition ${
                        dateRange === preset
                          ? 'bg-[#EFF6FF] text-[#0D6EFD] font-semibold'
                          : 'text-[#111827] dark:text-slate-200 hover:bg-[#F3F4F6] dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset}
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          {/* + Add New button */}
          <Link
            href="/pos"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-sm font-medium transition shadow-card"
          >
            <Plus className="w-4 h-4" />
            <span>Add New</span>
          </Link>
        </div>
      </div>

      {/* 2. 2x3 KPI Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-4 flex items-center justify-between shadow-card"
            >
              <div>
                <p className="text-xs font-medium text-[#6B7280] dark:text-[#94A3B8]">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-[#111827] dark:text-white tabular-nums mt-1">
                  {card.value}
                </p>
              </div>
              <div
                className={`w-11 h-11 rounded-full ${card.bg} ${card.color} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Filter Bar Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {filterPills.map((pill) => {
            const active = filterTab === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setFilterTab(pill.id);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap transition tabular-nums ${
                  active
                    ? 'bg-[#0D6EFD] text-white border-[#0D6EFD] shadow-card'
                    : 'bg-white dark:bg-[#111A2E] text-[#6B7280] dark:text-[#94A3B8] border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE] hover:text-[#0D6EFD]'
                }`}
              >
                {pill.label} ({pill.count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {/* Grid / List View Switcher */}
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              title="Grid view"
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition ${
                viewMode === 'grid'
                  ? 'bg-[#0D6EFD] text-white border-[#0D6EFD]'
                  : 'bg-white dark:bg-[#111A2E] text-[#6B7280] border-[#E5E7EB] dark:border-[#1E293B] hover:text-[#0D6EFD]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              title="List view"
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition ${
                viewMode === 'list'
                  ? 'bg-[#0D6EFD] text-white border-[#0D6EFD]'
                  : 'bg-white dark:bg-[#111A2E] text-[#6B7280] border-[#E5E7EB] dark:border-[#1E293B] hover:text-[#0D6EFD]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search"
              aria-label="Search orders"
              className="w-44 sm:w-56 h-9 pl-9 pr-3 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 focus:border-[#0D6EFD]"
            />
          </div>
        </div>
      </div>

      {/* 4. Orders Content (Grid or List Table) */}
      {paginatedOrders.length === 0 ? (
        <div className="bg-white dark:bg-[#111A2E] rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] p-12 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center mb-3">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-[#111827] dark:text-white">
            No orders found for {tenant?.name || 'Karobar Jadeed'}
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1 max-w-sm">
            {searchQuery || filterTab !== 'all'
              ? 'Try clearing your search or switching status filters.'
              : 'Create a new order from the POS terminal to see it appear here live.'}
          </p>
          <Link
            href="/pos"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            New Order in POS
          </Link>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {paginatedOrders.map((order, idx) => {
            const displayStatus = mapOrderToDisplayStatus(order.status, cancelledIds, order.id);
            const isExpanded = Boolean(expandedCards[order.id]);
            const visibleItems = isExpanded ? order.items : order.items.slice(0, 5);
            const hiddenCount = Math.max(0, order.items.length - 5);
            const isPaid = displayStatus === 'Completed';
            const menuOpen = openMenuId === order.id;

            return (
              <article
                key={order.id}
                className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-4 flex flex-col shadow-card"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#0D6EFD] text-white flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-bold text-[#111827] dark:text-white tabular-nums truncate">
                        #{order.id}
                      </h3>
                      <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] truncate">
                        {formatOrderSubline(order)}
                      </p>
                    </div>
                  </div>

                  {/* Action Menu */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(menuOpen ? null : order.id)}
                      aria-label="Order actions"
                      className="w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] flex items-center justify-center transition"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {menuOpen && (
                      <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] shadow-lg py-1 z-20">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            router.push('/pos');
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#F3F4F6] dark:hover:bg-slate-800"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleStatusChange(order, 'In Progress');
                            router.push('/kitchen');
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#F3F4F6] dark:hover:bg-slate-800"
                        >
                          Send to Kitchen
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            window.print();
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#F3F4F6] dark:hover:bg-slate-800"
                        >
                          Print Receipt
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleStatusChange(order, 'Cancelled');
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#EF4444] hover:bg-[#FEE2E2]/60"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Token & Time Row */}
                <div className="mt-3 pt-3 border-t border-[#F3F4F6] dark:border-[#1E293B] flex items-center justify-between text-xs">
                  <span className="text-[#6B7280] dark:text-[#94A3B8]">
                    Token No :{' '}
                    <strong className="font-bold text-[#111827] dark:text-white tabular-nums">
                      {deriveTokenNo(order, idx)}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {formatOrderTime(order)}
                  </span>
                </div>

                {/* Item Rows with Dotted Leaders */}
                <div className="mt-3 space-y-2 flex-1">
                  {visibleItems.map((item, itemIdx) => {
                    const isVeg = inferVeg(item.name);
                    const dotColor = isVeg ? '#16A34A' : '#EF4444';
                    return (
                      <div key={`${item.lineKey ?? item.id}-${itemIdx}`}>
                        <div className="flex items-center text-[13px]">
                          <span
                            className="w-3 h-3 rounded-[3px] border flex items-center justify-center shrink-0 mr-2"
                            style={{ borderColor: dotColor }}
                            aria-hidden="true"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: dotColor }}
                            />
                          </span>
                          <span className="font-medium text-[#111827] dark:text-slate-100 truncate">
                            {item.name}
                          </span>
                          <span className="border-b border-dotted border-[#D1D5DB] dark:border-slate-700 flex-1 mx-2" />
                          <span className="font-bold text-[#111827] dark:text-white tabular-nums shrink-0">
                            ×{item.qty}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Order note callout strip */}
                  {order.notes && order.notes.trim() !== '' && (
                    <div className="bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#EDF2F7] dark:border-[#1E293B] rounded-md px-3 py-1.5 text-xs text-[#4B5563] dark:text-slate-300 flex items-start gap-1.5 mt-2">
                      <Info className="w-3.5 h-3.5 text-[#6B7280] shrink-0 mt-0.5" />
                      <span>
                        <strong>Notes :</strong> {order.notes}
                      </span>
                    </div>
                  )}

                  {/* +N More Items inline toggle */}
                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCards((prev) => ({ ...prev, [order.id]: !isExpanded }))
                      }
                      className="text-xs font-semibold text-[#0D6EFD] hover:text-[#0A58CA] hover:underline pt-1"
                    >
                      {isExpanded ? 'Show Less' : `+${hiddenCount} More Items`}
                    </button>
                  )}
                </div>

                {/* Card Footer */}
                <div className="mt-4 pt-3 border-t border-[#F3F4F6] dark:border-[#1E293B] flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                      isPaid
                        ? 'bg-[#F3E8FF] text-[#7E22CE]'
                        : 'bg-[#DCFCE7] text-[#15803D]'
                    }`}
                  >
                    {isPaid ? 'Paid' : 'Billed'}
                  </span>

                  <select
                    aria-label={`Update status for order ${order.id}`}
                    value={displayStatus}
                    onChange={(e) =>
                      handleStatusChange(order, e.target.value as DisplayStatus)
                    }
                    className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs font-semibold text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* List Table View */
        <div className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EDF2F7] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer / Table</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Billing</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1E293B] text-sm">
                {paginatedOrders.map((order) => {
                  const displayStatus = mapOrderToDisplayStatus(order.status, cancelledIds, order.id);
                  const isPaid = displayStatus === 'Completed';
                  const orderTotal = order.items.reduce(
                    (s, i) => s + getItemPrice(i) * i.qty,
                    0
                  );
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="px-4 py-3 font-bold text-[#111827] dark:text-white tabular-nums">
                        #{order.id}
                        <p className="text-[11px] font-normal text-[#6B7280]">
                          {formatOrderTime(order)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-[#111827] dark:text-white">
                          {order.customerName || 'Walk-in Guest'}
                        </p>
                        <p className="text-[#6B7280]">{formatOrderSubline(order)}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6B7280] tabular-nums">
                        {order.items.reduce((s, i) => s + i.qty, 0)} items
                      </td>
                      <td className="px-4 py-3 font-bold text-[#111827] dark:text-white tabular-nums">
                        {formatMoney(orderTotal)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isPaid
                              ? 'bg-[#F3E8FF] text-[#7E22CE]'
                              : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          {isPaid ? 'Paid' : 'Billed'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Update status for order ${order.id}`}
                          value={displayStatus}
                          onChange={(e) =>
                            handleStatusChange(order, e.target.value as DisplayStatus)
                          }
                          className="h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs font-semibold text-[#111827] dark:text-white"
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Pagination Row (centered at bottom) */}
      {filteredOrders.length > 0 && (
        <div className="flex items-center justify-center gap-1.5 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-medium text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] hover:text-[#0D6EFD] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => {
            const active = pNum === safePage;
            return (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={`w-9 h-9 rounded-lg text-xs font-semibold tabular-nums border transition ${
                  active
                    ? 'bg-[#0D6EFD] text-white border-[#0D6EFD] shadow-card'
                    : 'bg-white dark:bg-[#111A2E] text-[#111827] dark:text-slate-200 border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE] hover:text-[#0D6EFD]'
                }`}
              >
                {pNum}
              </button>
            );
          })}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3 h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-medium text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] hover:text-[#0D6EFD] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
