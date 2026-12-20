'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  Info,
  Pause,
  Play,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders } from './OrdersContext';
import type { Order } from './types';
import { getOrderAgeMinutes } from './utils';
import { playNewTicketChime } from './alerts';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';
import { getPrintAdapter } from '@/shared/lib/print';

type KdsBucket = 'all' | 'new' | 'in_kitchen' | 'delayed' | 'completed';

const TARGET_PREP_MINS = 20;
const DELAYED_AFTER_MINS = 20;

const BUCKET_META: Record<
  Exclude<KdsBucket, 'all'>,
  {
    label: string;
    headerBg: string;
    iconColor: string;
    badgeBg: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  new: {
    label: 'New Order',
    headerBg: 'bg-[#3B4A62]',
    iconColor: 'text-[#3B4A62]',
    badgeBg: 'bg-[#3B4A62]',
    icon: Sparkles,
  },
  in_kitchen: {
    label: 'In Kitchen',
    headerBg: 'bg-[#F59E0B]',
    iconColor: 'text-[#F59E0B]',
    badgeBg: 'bg-[#F59E0B]',
    icon: ChefHat,
  },
  delayed: {
    label: 'Delayed',
    headerBg: 'bg-[#EF4444]',
    iconColor: 'text-[#EF4444]',
    badgeBg: 'bg-[#EF4444]',
    icon: AlertTriangle,
  },
  completed: {
    label: 'Completed',
    headerBg: 'bg-[#16A34A]',
    iconColor: 'text-[#16A34A]',
    badgeBg: 'bg-[#16A34A]',
    icon: CheckCircle2,
  },
};

function classifyBucket(order: Order, nowMs: number): Exclude<KdsBucket, 'all'> {
  if (order.status === 'completed' || order.status === 'ready') return 'completed';
  const age = getOrderAgeMinutes(order, nowMs);
  if (age > DELAYED_AFTER_MINS) return 'delayed';
  if (order.status === 'preparing') return 'in_kitchen';
  return 'new';
}

function deriveTokenNo(order: Order, idx: number): string {
  const digits = order.id.replace(/\D/g, '');
  if (digits.length >= 2) return digits.slice(-2);
  return String(idx + 1).padStart(2, '0');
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

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatTimestamp(order: Order): string {
  if (order.createdAt) {
    return new Date(order.createdAt).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }
  return `${order.createdAtMinutesAgo ?? 0} mins ago`;
}

function formatOrderType(order: Order): string {
  if (order.orderType === 'Takeaway') return 'Take Away';
  if (order.orderType === 'Delivery') return 'Delivery';
  return 'Dine In';
}

function buildKitchenTicketHtml(tenantName: string, order: Order, token: string): string {
  const itemsHtml = order.items
    .map(
      (i) =>
        `<div style="display:flex;justify-content:space-between;margin:4px 0;font-size:13px;">
          <span>${i.name}${i.selectedPortion ? ` (${i.selectedPortion})` : ''}</span>
          <strong>x${i.qty}</strong>
        </div>`
    )
    .join('');

  return `<!DOCTYPE html>
<html>
  <head><meta charset="utf-8" /><title>KOT #${order.id}</title></head>
  <body style="font-family:monospace;max-width:280px;margin:0 auto;padding:12px;">
    <h2 style="text-align:center;margin:0 0 4px;">${tenantName}</h2>
    <p style="text-align:center;margin:0 0 8px;font-size:12px;">KITCHEN ORDER TICKET</p>
    <hr />
    <p style="margin:4px 0;font-size:12px;"><strong>Order:</strong> #${order.id} &nbsp; <strong>Token:</strong> ${token}</p>
    <p style="margin:4px 0;font-size:12px;"><strong>Type:</strong> ${formatOrderType(order)} ${order.table ? `(${order.table})` : ''}</p>
    <p style="margin:4px 0;font-size:12px;"><strong>Guest:</strong> ${order.customerName || 'Walk-in Guest'}</p>
    <hr />
    ${itemsHtml}
    ${order.notes ? `<hr /><p style="font-size:12px;"><strong>Notes:</strong> ${order.notes}</p>` : ''}
    <hr />
    <p style="text-align:center;font-size:11px;">Powered by Karobar Jadeed</p>
  </body>
</html>`;
}

export function KitchenDisplay() {
  const { tenant, triggerToast } = useTenant();
  const { orders, isLoading, error, refetch, advanceOrderStatus } = useOrders();

  const [filter, setFilter] = useState<KdsBucket>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [runningTimers, setRunningTimers] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState<Record<string, number>>({});

  const announcedIdsRef = useRef<Set<string>>(new Set());
  const initialSyncedTenant = useRef<string>('');

  // Sync per-tenant chime tracking
  useEffect(() => {
    if (initialSyncedTenant.current !== tenant.id) {
      initialSyncedTenant.current = tenant.id;
      announcedIdsRef.current = new Set(orders.map((o) => o.id));
    }
  }, [tenant.id, orders]);

  useEffect(() => {
    if (isLoading) return;
    const fresh = orders.filter((o) => !announcedIdsRef.current.has(o.id));
    if (fresh.length === 0) return;
    fresh.forEach((o) => announcedIdsRef.current.add(o.id));
    if (fresh.some((o) => o.status === 'pending')) {
      playNewTicketChime();
    }
  }, [orders, isLoading]);

  // 1-second tick for active kitchen timers + minute drift
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      setElapsedSeconds((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [orderId, isRunning] of Object.entries(runningTimers)) {
          if (isRunning) {
            next[orderId] = (next[orderId] || 0) + 1;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [runningTimers]);

  // Count tickets per bucket
  const counts = useMemo(() => {
    const map = { new: 0, in_kitchen: 0, delayed: 0, completed: 0 };
    for (const order of orders) {
      const b = classifyBucket(order, nowMs);
      map[b] += 1;
    }
    return map;
  }, [orders, nowMs]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order, idx) => {
      const bucket = classifyBucket(order, nowMs);
      if (filter !== 'all' && bucket !== filter) return false;
      if (!q) return true;
      const token = deriveTokenNo(order, idx);
      return (
        order.id.toLowerCase().includes(q) ||
        token.toLowerCase().includes(q) ||
        (order.customerName || '').toLowerCase().includes(q) ||
        (order.table || '').toLowerCase().includes(q) ||
        order.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [orders, filter, searchQuery, nowMs]);

  const handleToggleTimer = (order: Order) => {
    const bucket = classifyBucket(order, nowMs);
    const currentlyRunning = Boolean(runningTimers[order.id]);

    if (!currentlyRunning && bucket === 'new') {
      advanceOrderStatus(order.id, 'preparing');
    }

    setRunningTimers((prev) => ({
      ...prev,
      [order.id]: !currentlyRunning,
    }));
  };

  const handleMarkDone = (order: Order) => {
    setRunningTimers((prev) => ({ ...prev, [order.id]: false }));
    advanceOrderStatus(order.id, 'completed');
    triggerToast(`Order #${order.id} Completed`, 'Ticket marked as done.');
  };

  const handlePrintOrder = async (order: Order, token: string) => {
    const html = buildKitchenTicketHtml(tenant?.name || 'Karobar Jadeed', order, token);
    try {
      await getPrintAdapter().printHtml(html, `KOT-${order.id}`);
    } catch {
      window.print();
    }
  };

  if (isLoading) {
    return <SkeletonState variant="cards" count={6} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  const counterPills: Array<{ id: Exclude<KdsBucket, 'all'>; count: number }> = [
    { id: 'new', count: counts.new },
    { id: 'in_kitchen', count: counts.in_kitchen },
    { id: 'delayed', count: counts.delayed },
    { id: 'completed', count: counts.completed },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[22px] font-bold text-[#111827] dark:text-white tracking-[-0.01em]">
            Kitchen
          </h1>
          <button
            type="button"
            onClick={() => refetch()}
            title="Refresh kitchen tickets"
            aria-label="Refresh kitchen tickets"
            className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#0D6EFD] hover:border-[#BFDBFE] flex items-center justify-center transition shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Rounded Pill Status Counter Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {counterPills.map((pill) => {
            const meta = BUCKET_META[pill.id];
            const Icon = meta.icon;
            const active = filter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilter((prev) => (prev === pill.id ? 'all' : pill.id))}
                className={`rounded-full border bg-white dark:bg-[#111A2E] px-2.5 py-1.5 flex items-center gap-2.5 shadow-sm transition ${
                  active
                    ? 'border-[#0D6EFD] ring-1 ring-[#0D6EFD]/25'
                    : 'border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#0D6EFD]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full ${meta.badgeBg} text-white flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] whitespace-nowrap">
                  {meta.label}
                </span>
                <span className="text-sm font-bold text-[#111827] dark:text-white tabular-nums pr-1">
                  {String(pill.count).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Search Bar Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full max-w-[260px]">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order, token, dish..."
            aria-label="Search kitchen tickets"
            className="w-full bg-white dark:bg-[#111A2E] border border-[#E5E7EB] dark:border-[#1E293B] rounded-lg pl-3 pr-9 py-2 text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 focus:border-[#0D6EFD]"
          />
          <Search className="w-4 h-4 text-[#6B7280] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {filter !== 'all' && (
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="text-xs font-semibold text-[#0D6EFD] hover:text-[#0A58CA] hover:underline"
          >
            Show All Tickets
          </button>
        )}
      </div>

      {/* 3. 3-Column Kitchen Ticket Grid */}
      {filteredTickets.length === 0 ? (
        <div className="bg-white dark:bg-[#111A2E] rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] p-12 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center mb-3">
            <ChefHat className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-[#111827] dark:text-white">
            No kitchen tickets found
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1 max-w-sm">
            {filter !== 'all' || searchQuery
              ? 'No tickets match your current filter or search query.'
              : 'New orders from POS or QR menus will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTickets.map((order, idx) => {
            const bucket = classifyBucket(order, nowMs);
            const meta = BUCKET_META[bucket];
            const token = deriveTokenNo(order, idx);
            const ageMins = Math.max(0, getOrderAgeMinutes(order, nowMs));
            const isDelayed = bucket === 'delayed';
            const isCompleted = bucket === 'completed';
            const delayedBy = Math.max(1, ageMins - DELAYED_AFTER_MINS);
            const servedBefore = Math.max(0, TARGET_PREP_MINS - ageMins);
            const progressPct = isCompleted
              ? 100
              : Math.min(100, Math.max(8, Math.round((ageMins / TARGET_PREP_MINS) * 100)));
            const timerSecs = elapsedSeconds[order.id] ?? 0;
            const isTimerRunning = Boolean(runningTimers[order.id]);

            return (
              <article
                key={order.id}
                className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] overflow-hidden flex flex-col shadow-card"
              >
                {/* Solid Colored Ticket Header */}
                <div
                  className={`${meta.headerBg} px-4 py-3 flex items-center justify-between gap-2 text-white`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full bg-white ${meta.iconColor} flex items-center justify-center shrink-0`}
                    >
                      <ChefHat className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold truncate leading-tight">
                        {order.customerName || 'Walk-in Guest'}
                      </p>
                      <p className="text-[11px] text-white/85 truncate leading-tight mt-0.5">
                        {formatOrderType(order)}
                        {order.table ? ` • ${order.table}` : ''}
                      </p>
                    </div>
                  </div>

                  <span className="bg-white text-[#111827] text-xs font-bold px-2.5 py-1 rounded-md tabular-nums shrink-0">
                    #{order.id}
                  </span>
                </div>

                {/* Token & Timestamp Row */}
                <div className="px-4 py-2.5 border-b border-[#F3F4F6] dark:border-[#1E293B] flex items-center justify-between text-xs">
                  <span className="text-[#6B7280] dark:text-[#94A3B8]">
                    Token No :{' '}
                    <strong className="font-bold text-[#111827] dark:text-white tabular-nums">
                      {token}
                    </strong>
                  </span>
                  <span className="text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
                    {formatTimestamp(order)}
                  </span>
                </div>

                {/* Items List */}
                <div className="px-4 py-3 space-y-2.5 flex-1">
                  {order.items.map((item, itemIdx) => {
                    const isVeg = inferVeg(item.name);
                    const dotColor = isVeg ? '#16A34A' : '#EF4444';
                    return (
                      <div key={`${item.lineKey ?? item.id}-${itemIdx}`}>
                        <div className="flex items-center justify-between gap-2 text-[13px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-[3px] border flex items-center justify-center shrink-0"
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
                          </div>
                          <span className="font-bold text-[#111827] dark:text-white tabular-nums shrink-0">
                            ×{item.qty}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {order.notes && order.notes.trim() !== '' && (
                    <div className="bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#EDF2F7] dark:border-[#1E293B] rounded-md px-2.5 py-1.5 text-xs text-[#4B5563] dark:text-slate-300 flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 text-[#6B7280] shrink-0 mt-0.5" />
                      <span>
                        <strong>Notes :</strong> {order.notes}
                      </span>
                    </div>
                  )}
                </div>

                {/* Status / Delay Line */}
                {isDelayed && (
                  <p className="px-4 pb-2 text-center text-xs font-semibold text-[#EF4444] flex items-center justify-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    Delayed By {delayedBy} {delayedBy === 1 ? 'Min' : 'Mins'}
                  </p>
                )}

                {isCompleted && (
                  <p className="px-4 pb-2 text-center text-xs font-medium text-[#16A34A] tabular-nums">
                    {formatTimer(timerSecs || ageMins * 60)} Mins - Served Before {servedBefore}{' '}
                    {servedBefore === 1 ? 'Min' : 'Mins'}
                  </p>
                )}

                {/* Progress Bar Row */}
                <div className="px-4 pb-3 flex items-center gap-3">
                  <div className="h-1.5 flex-1 bg-[#E5E7EB] dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isDelayed ? 'bg-[#EF4444]' : 'bg-[#16A34A]'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8] tabular-nums shrink-0">
                    <Clock className="w-3 h-3" />
                    {TARGET_PREP_MINS}:00
                  </span>
                </div>

                {/* Card Footer */}
                <div className="px-4 pb-4">
                  {isCompleted ? (
                    <button
                      type="button"
                      onClick={() => void handlePrintOrder(order, token)}
                      className="w-full h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-semibold text-[#111827] dark:text-slate-100 hover:border-[#0D6EFD] hover:text-[#0D6EFD] inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Order</span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleTimer(order)}
                        className={`h-9 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 tabular-nums transition ${
                          isTimerRunning
                            ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#B45309]'
                            : 'border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#111827] dark:text-slate-100 hover:border-[#0D6EFD] hover:text-[#0D6EFD]'
                        }`}
                      >
                        {isTimerRunning ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isTimerRunning ? 'Pause' : 'Play'} {formatTimer(timerSecs)}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleMarkDone(order)}
                        className="h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-semibold text-[#111827] dark:text-slate-100 hover:border-[#16A34A] hover:text-[#16A34A] inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Done</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
