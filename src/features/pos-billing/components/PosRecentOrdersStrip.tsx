'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  ShoppingBag,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import type { Order } from '@/features/orders';

export type RecentOrderFilter = 'All' | 'Dine In' | 'Take Away' | 'Delivery' | 'Table';

interface PosRecentOrdersStripProps {
  orders: Order[];
  onSelectOrder?: (order: Order) => void;
}

const FILTER_OPTIONS: Array<{ id: RecentOrderFilter; label: string }> = [
  { id: 'All', label: 'All Orders' },
  { id: 'Dine In', label: 'Dine In' },
  { id: 'Take Away', label: 'Take Away' },
  { id: 'Delivery', label: 'Delivery' },
  { id: 'Table', label: 'Table' },
];

const TARGET_PREP_MINS = 20;

function normalizeType(order: Order): 'Dine In' | 'Take Away' | 'Delivery' {
  const raw = (order.orderType || '').toLowerCase();
  if (raw.includes('take')) return 'Take Away';
  if (raw.includes('deliv')) return 'Delivery';
  return 'Dine In';
}

function TypeBadgeIcon({ type }: { type: 'Dine In' | 'Take Away' | 'Delivery' }) {
  if (type === 'Delivery') return <Truck className="w-3 h-3 shrink-0" />;
  if (type === 'Take Away') return <ShoppingBag className="w-3 h-3 shrink-0" />;
  return <UtensilsCrossed className="w-3 h-3 shrink-0" />;
}

function formatOrderTime(order: Order): string {
  if (order.createdAt) {
    return new Date(order.createdAt).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  return `${order.createdAtMinutesAgo ?? 0}m ago`;
}

export function PosRecentOrdersStrip({ orders, onSelectOrder }: PosRecentOrdersStripProps) {
  const [filter, setFilter] = useState<RecentOrderFilter>('All');
  const [page, setPage] = useState(0);

  const filteredOrders = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'completed');
    if (filter === 'All') return active;
    if (filter === 'Table') {
      return active.filter(
        (o) =>
          o.table &&
          !o.table.toLowerCase().includes('takeaway') &&
          !o.table.toLowerCase().includes('delivery')
      );
    }
    return active.filter((o) => normalizeType(o) === filter);
  }, [orders, filter]);

  const pageSize = 3;
  const maxPage = Math.max(0, Math.ceil(filteredOrders.length / pageSize) - 1);
  const safePage = Math.min(page, maxPage);
  const visible = filteredOrders.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <section aria-label="Recent Orders" className="space-y-3">
      {/* Top Row: Heading + Pill Filters + Prev/Next */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h2 className="text-[18px] font-bold text-[#111827] dark:text-white tracking-[-0.01em] shrink-0">
            Recent Orders
          </h2>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFilter(opt.id);
                    setPage(0);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 ${
                    active
                      ? 'bg-[#0D6EFD] text-white border-[#0D6EFD] shadow-card'
                      : 'bg-white dark:bg-[#111A2E] text-[#6B7280] dark:text-[#94A3B8] border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE] hover:text-[#0D6EFD]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            aria-label="Previous orders"
            className="w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#111827] dark:text-slate-200 flex items-center justify-center hover:border-[#0D6EFD] hover:text-[#0D6EFD] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={safePage >= maxPage}
            onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
            aria-label="Next orders"
            className="w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#111827] dark:text-slate-200 flex items-center justify-center hover:border-[#0D6EFD] hover:text-[#0D6EFD] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3-Column Horizontal Strip */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] px-4 py-5 flex items-center justify-center gap-2.5 text-center">
          <LayoutGrid className="w-4 h-4 text-[#6B7280]" />
          <p className="text-xs font-medium text-[#6B7280] dark:text-[#94A3B8]">
            No active orders{filter !== 'All' ? ` for ${filter}` : ''} yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {visible.map((order) => {
            const typeLabel = normalizeType(order);
            const elapsedMins = Math.max(
              0,
              order.createdAt
                ? Math.floor((Date.now() - order.createdAt) / 60000)
                : order.createdAtMinutesAgo ?? 0
            );
            const remainingMins = TARGET_PREP_MINS - elapsedMins;
            const isDelayed = remainingMins < 0;
            const isWarning = remainingMins >= 0 && remainingMins <= 5;
            const progressPct = Math.min(100, Math.round((elapsedMins / TARGET_PREP_MINS) * 100));

            const badgeClass = isDelayed
              ? 'bg-[#EF4444] text-white'
              : isWarning
              ? 'bg-[#F59E0B] text-white'
              : 'bg-[#16A34A] text-white';

            const barColorClass = isDelayed
              ? 'bg-[#EF4444]'
              : isWarning
              ? 'bg-[#F59E0B]'
              : 'bg-[#16A34A]';

            return (
              <button
                key={order.id}
                type="button"
                onClick={() => onSelectOrder?.(order)}
                className="text-left rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] p-3.5 shadow-card hover:border-[#BFDBFE] transition space-y-2.5 focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
              >
                {/* Line 1: #orderId + bordered type pill */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] tabular-nums truncate">
                    #{order.id}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-[11px] font-medium text-[#111827] dark:text-slate-200 shrink-0">
                    <TypeBadgeIcon type={typeLabel} />
                    {typeLabel}
                  </span>
                </div>

                {/* Line 2: bold customer name + time/table + countdown pill */}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#111827] dark:text-white truncate">
                      {order.customerName || 'Walk-in Guest'}
                    </p>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] truncate tabular-nums">
                      {formatOrderTime(order)}
                      {order.table ? `  ${order.table}` : ''}
                    </p>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${badgeClass}`}
                  >
                    {remainingMins} Mins
                  </span>
                </div>

                {/* Line 3: thin 4px progress bar + target time */}
                <div className="flex items-center gap-2.5">
                  <div className="flex-1 h-1 rounded-full bg-[#EDF2F7] dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColorClass}`}
                      style={{ width: `${Math.max(8, progressPct)}%` }}
                    />
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] dark:text-[#94A3B8] tabular-nums shrink-0">
                    <Clock className="w-3 h-3" />
                    {TARGET_PREP_MINS}:00
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
