'use client';

import React, { useMemo, useState } from 'react';
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  ShoppingBag,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import {
  formatCleanOrderTypeLabel,
  formatOrderCode,
  getRealTableLabel,
  type Order,
} from '@/features/orders';
import { formatPktTime, formatPrepTimerStatus } from '../utils';

export type RecentOrderFilter = 'All' | 'Dine In' | 'Take Away' | 'Delivery' | 'Table';

interface PosRecentOrdersStripProps {
  orders: Order[];
  onSelectOrder?: (order: Order) => void;
  onCollectPayment?: (order: Order) => void;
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
  if (order.createdAt !== undefined) {
    return formatPktTime(order.createdAt);
  }
  return `${order.createdAtMinutesAgo ?? 0}m ago`;
}

export function PosRecentOrdersStrip({
  orders,
  onSelectOrder,
  onCollectPayment,
}: PosRecentOrdersStripProps) {
  const [filter, setFilter] = useState<RecentOrderFilter>('All');
  const [page, setPage] = useState(0);

  const filteredOrders = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled');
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
    <section aria-label="Recent Orders" className="space-y-2">
      {/* Top Row: Heading + Pill Filters + Prev/Next */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h2 className="text-[15px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] tracking-[-0.01em] shrink-0">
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
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
                    active
                      ? 'bg-[#0F6B4E] text-white border-[#0F6B4E] shadow-card'
                      : 'bg-white dark:bg-[#14201B] text-[#42524A] dark:text-[#9AA89F] border-[#CFDAD2] dark:border-[#25372E] hover:border-[#0F6B4E]/50 hover:text-[#0F6B4E]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            aria-label="Previous orders"
            className="w-7 h-7 rounded-full border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#0E1F18] dark:text-[#F2F5F0] flex items-center justify-center hover:border-[#0F6B4E] hover:text-[#0F6B4E] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={safePage >= maxPage}
            onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
            aria-label="Next orders"
            className="w-7 h-7 rounded-full border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#0E1F18] dark:text-[#F2F5F0] flex items-center justify-center hover:border-[#0F6B4E] hover:text-[#0F6B4E] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sleek Single-Line Empty Strip (~36px) vs 3-Column Order Cards */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] px-3 py-2 flex items-center gap-2 text-xs text-[#42524A] dark:text-[#9AA89F]">
          <LayoutGrid className="w-3.5 h-3.5 text-[#0F6B4E] shrink-0" />
          <span className="font-medium truncate">
            No active orders{filter !== 'All' ? ` for ${filter}` : ''} right now — tap any dish below to start billing.
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {visible.map((order) => {
            const typeLabel = normalizeType(order);
            const elapsedMins = Math.max(
              0,
              order.createdAt !== undefined
                ? Math.floor((Date.now() - order.createdAt) / 60000)
                : order.createdAtMinutesAgo ?? 0
            );
            const timer = formatPrepTimerStatus(elapsedMins, TARGET_PREP_MINS);

            const badgeClass = timer.isDelayed
              ? 'bg-[#C45454] text-white'
              : timer.isWarning
              ? 'bg-[#C48A32] text-white'
              : 'bg-[#26845B] text-white';

            const barColorClass = timer.isDelayed
              ? 'bg-[#C45454]'
              : timer.isWarning
              ? 'bg-[#C48A32]'
              : 'bg-[#26845B]';

            const isPaid = order.paymentStatus === 'paid';
            const kitchenLabel =
              order.status === 'preparing'
                ? 'In Kitchen'
                : order.status === 'ready'
                ? 'Ready'
                : order.status === 'completed'
                ? 'Completed'
                : 'Pending';

            return (
              <div
                key={order.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectOrder?.(order)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectOrder?.(order);
                  }
                }}
                className="cursor-pointer text-left rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] p-3 shadow-card hover:border-[#C5DDD1] transition space-y-2 focus:outline-none focus:ring-2 focus:ring-[#176B52]/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    title={`#${order.id}`}
                    className="text-xs font-extrabold text-[#202C26] dark:text-[#F2F5F0] tabular-nums whitespace-nowrap shrink-0"
                  >
                    #{formatOrderCode(order.id)}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] text-[10.5px] font-semibold text-[#202C26] dark:text-[#F2F5F0] whitespace-nowrap shrink-0">
                    <TypeBadgeIcon type={typeLabel} />
                    {order.orderType === 'Delivery'
                      ? 'Online Delivery'
                      : order.orderType === 'Takeaway'
                      ? 'Pickup'
                      : 'Dine In'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                      {order.customerName || 'Walk-in Guest'}
                      {order.customerPhone && (
                        <span className="font-medium text-[11px] text-[#68736C] dark:text-[#9AA89F] tabular-nums">
                          {' '}· {order.customerPhone}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#68736C] dark:text-[#9AA89F] truncate tabular-nums">
                      {formatOrderTime(order)}
                      {getRealTableLabel(order.table, order.orderType)
                        ? ` · ${formatCleanOrderTypeLabel(order, { compact: true })}`
                        : ''}
                    </p>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums shrink-0 ${badgeClass}`}
                  >
                    {timer.label}
                  </span>
                </div>

                {/* Independent Kitchen & Payment Badges */}
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F1EB] text-[#0F6B4E] dark:bg-[#172A23] dark:text-[#6EE7B7]">
                      {kitchenLabel}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isPaid
                          ? 'bg-[#E7F3EC] text-[#26845B] dark:bg-[#173025] dark:text-[#6EE7B7]'
                          : 'bg-[#FAF1E2] text-[#A87122] dark:bg-[#2E2312] dark:text-[#F0C878]'
                      }`}
                    >
                      {isPaid ? 'Paid' : 'Unpaid'}
                    </span>
                  </div>

                  {!isPaid && onCollectPayment && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCollectPayment(order);
                      }}
                      className="h-6 px-2 rounded-full bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-[10px] font-bold inline-flex items-center gap-1 transition shrink-0"
                    >
                      <Banknote className="w-3 h-3" />
                      Collect
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex-1 h-1 rounded-full bg-[#EDF1EA] dark:bg-[#1B2A23] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColorClass}`}
                      style={{ width: `${timer.isDelayed ? 100 : Math.max(8, timer.progressPct)}%` }}
                    />
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10.5px] text-[#68736C] dark:text-[#9AA89F] tabular-nums shrink-0">
                    <Clock className="w-3 h-3" />
                    {TARGET_PREP_MINS}:00
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
