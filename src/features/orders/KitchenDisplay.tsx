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
import { useMenu } from '@/features/menu';
import { useOrders } from './OrdersContext';
import type { Order } from './types';
import {
  formatCleanOrderTypeLabel,
  formatCompletedDurationCopy,
  formatOrderCode,
  getKitchenDoneNextStatus,
  getOrderAgeMinutes,
} from './utils';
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
    headerBg: 'bg-[#103A2D]',
    iconColor: 'text-[#103A2D]',
    badgeBg: 'bg-[#103A2D]',
    icon: Sparkles,
  },
  in_kitchen: {
    label: 'In Kitchen',
    headerBg: 'bg-[#C48A32]',
    iconColor: 'text-[#C48A32]',
    badgeBg: 'bg-[#C48A32]',
    icon: ChefHat,
  },
  delayed: {
    label: 'Delayed',
    headerBg: 'bg-[#C45454]',
    iconColor: 'text-[#C45454]',
    badgeBg: 'bg-[#C45454]',
    icon: AlertTriangle,
  },
  completed: {
    label: 'Completed',
    headerBg: 'bg-[#26845B]',
    iconColor: 'text-[#26845B]',
    badgeBg: 'bg-[#26845B]',
    icon: CheckCircle2,
  },
};

function formatDelayCopy(delayedMins: number): string {
  const safe = Math.max(1, Math.floor(delayedMins));
  if (safe < 60) return `Delayed by ${safe}m`;
  if (safe < 1440) {
    const h = Math.floor(safe / 60);
    const m = safe % 60;
    return m > 0 ? `Delayed by ${h}h ${m}m` : `Delayed by ${h}h`;
  }
  const d = Math.floor(safe / 1440);
  const h = Math.floor((safe % 1440) / 60);
  return h > 0 ? `Delayed by ${d}d ${h}h` : `Delayed by ${d}d`;
}

function classifyBucket(order: Order, nowMs: number): Exclude<KdsBucket, 'all'> {
  if (
    order.status === 'completed' ||
    order.status === 'ready' ||
    order.status === 'out_for_delivery'
  ) {
    return 'completed';
  }
  const age = getOrderAgeMinutes(order, nowMs);
  if (age > DELAYED_AFTER_MINS) return 'delayed';
  if (order.status === 'preparing') return 'in_kitchen';
  return 'new';
}

function getCompletedStatusBadge(order: Order): { label: string; cls: string } {
  if (order.status === 'out_for_delivery') {
    return {
      label: 'Dispatched',
      cls: 'bg-[#EAF2F4] text-[#1E5B6B] border-[#C9DDE2]',
    };
  }
  if (order.status === 'ready') {
    if (order.orderType === 'Delivery') {
      return {
        label: 'Ready for Dispatch',
        cls: 'bg-[#FAF1E2] text-[#9A6619] border-[#EAD3AC]',
      };
    }
    if (order.orderType === 'Takeaway') {
      return {
        label: 'Ready for Pickup',
        cls: 'bg-[#FAF1E2] text-[#9A6619] border-[#EAD3AC]',
      };
    }
    return {
      label: 'Ready',
      cls: 'bg-[#E7F3EC] text-[#1B6B46] border-[#BBDDC8]',
    };
  }
  if (order.orderType === 'Delivery') {
    return {
      label: 'Delivered',
      cls: 'bg-[#E7F3EC] text-[#1B6B46] border-[#BBDDC8]',
    };
  }
  if (order.orderType === 'Takeaway') {
    return {
      label: 'Picked Up',
      cls: 'bg-[#E7F3EC] text-[#1B6B46] border-[#BBDDC8]',
    };
  }
  return {
    label: 'Served',
    cls: 'bg-[#E7F3EC] text-[#1B6B46] border-[#BBDDC8]',
  };
}

function deriveTokenNo(order: Order, idx: number): string {
  const digits = order.id.replace(/\D/g, '');
  if (digits.length >= 2) return digits.slice(-2);
  return String(idx + 1).padStart(2, '0');
}

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const KDS_PKT_DATE_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Karachi',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

function formatTimestamp(order: Order): string {
  if (order.createdAt !== undefined) {
    return KDS_PKT_DATE_TIME.format(new Date(order.createdAt));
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
  const { menu } = useMenu();
  const { orders, isLoading, error, refetch, advanceOrderStatus } = useOrders();

  const urduMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of menu) {
      if (m.nameUrdu) map[m.id] = m.nameUrdu;
    }
    return map;
  }, [menu]);

  const imageMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of menu) {
      if (m.image) map[m.id] = m.image;
    }
    return map;
  }, [menu]);

  // Exclude cancelled orders from KDS completely so they never appear as Delayed tickets
  const activeKdsOrders = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled'),
    [orders]
  );

  const [filter, setFilter] = useState<KdsBucket>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [runningTimers, setRunningTimers] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState<Record<string, number>>({});

  const announcedIdsRef = useRef<Set<string>>(new Set());
  const initialSyncedTenant = useRef<string>('');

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

  const counts = useMemo(() => {
    const map = { new: 0, in_kitchen: 0, delayed: 0, completed: 0 };
    for (const order of activeKdsOrders) {
      const b = classifyBucket(order, nowMs);
      map[b] += 1;
    }
    return map;
  }, [activeKdsOrders, nowMs]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeKdsOrders.filter((order, idx) => {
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
  }, [activeKdsOrders, filter, searchQuery, nowMs]);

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
    const nextStatus = getKitchenDoneNextStatus(order.orderType);
    advanceOrderStatus(order.id, nextStatus);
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
      {/* 1. Compact Header & Toolbar Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[22px] font-bold text-[#14231C] dark:text-[#F2F5F0] tracking-[-0.01em]">
            Kitchen
          </h1>
          <button
            type="button"
            onClick={() => refetch()}
            title="Refresh kitchen tickets"
            aria-label="Refresh kitchen tickets"
            className="w-8 h-8 rounded-full border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#64736B] hover:text-[#0F6B4E] hover:border-[#9EC4B3] flex items-center justify-center transition shadow-card"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order, token, dish..."
              aria-label="Search kitchen tickets"
              className="w-full h-9 bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] rounded-full pl-8 pr-3 text-xs font-medium text-[#14231C] dark:text-[#F2F5F0] placeholder:text-[#9AA59E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E]"
            />
          </div>
          {filter !== 'all' && (
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="h-9 px-3 rounded-full bg-[#E6F1EB] border border-[#C5DDD1] text-xs font-semibold text-[#0F6B4E] hover:bg-[#0F6B4E] hover:text-white transition"
            >
              Show All
            </button>
          )}
        </div>
      </div>

      {/* 2. Compact Single-Row Status Strip matching /orders */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {counterPills.map((pill) => {
          const meta = BUCKET_META[pill.id];
          const Icon = meta.icon;
          const active = filter === pill.id;
          const total = activeKdsOrders.length;
          const pct = total > 0 ? Math.round((pill.count / total) * 100) : 0;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter((prev) => (prev === pill.id ? 'all' : pill.id))}
              className={`bg-white dark:bg-[#14201B] rounded-[13px] border px-3 py-2.5 flex items-center gap-2.5 text-left transition shadow-[0_2px_8px_-4px_rgba(16,58,45,0.08)] ${
                active
                  ? 'border-[#0F6B4E] ring-1 ring-[#0F6B4E]/20'
                  : 'border-[#DCE5DE] dark:border-[#25372E] hover:border-[#A9C6B7]'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-[10px] ${meta.badgeBg} text-white flex items-center justify-center shrink-0 shadow-sm`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-[#64736B] dark:text-[#9AA89F] truncate leading-tight">
                  {meta.label}
                </p>
                <div className="flex items-baseline justify-between gap-1 mt-0.5">
                  <span className="text-[18px] font-extrabold text-[#14231C] dark:text-[#F2F5F0] tabular-nums leading-tight">
                    {String(pill.count).padStart(2, '0')}
                  </span>
                  <span className={`text-[10.5px] font-bold tabular-nums ${meta.iconColor}`}>
                    {pct}%
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. 3-Column High-Contrast Kitchen Ticket Grid */}
      {filteredTickets.length === 0 ? (
        <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-dashed border-[#D2DAD0] dark:border-[#25372E] p-12 flex flex-col items-center justify-center text-center shadow-card">
          <div className="w-12 h-12 rounded-[12px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center mb-3">
            <ChefHat className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">
            No kitchen tickets found
          </h2>
          <p className="text-xs text-[#68736C] dark:text-[#9AA89F] mt-1 max-w-sm">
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
            const progressPct = isCompleted
              ? 100
              : Math.min(100, Math.max(8, Math.round((ageMins / TARGET_PREP_MINS) * 100)));
            const timerSecs = elapsedSeconds[order.id] ?? 0;
            const isTimerRunning = Boolean(runningTimers[order.id]);

            return (
              <article
                key={order.id}
                className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#DCE5DE] dark:border-[#25372E] overflow-hidden flex flex-col shadow-[0_2px_10px_-4px_rgba(16,58,45,0.1)] hover:border-[#A9C6B7] hover:shadow-[0_10px_24px_-12px_rgba(15,107,78,0.2)] transition-all"
              >
                {/* Top 3px Status Accent Bar */}
                <div className={`h-[3px] w-full ${meta.headerBg}`} />

                {/* Clean 2-Row Ticket Header (never clips order code or order type) */}
                <div className="px-4 py-3 border-b border-[#EDF1EC] dark:border-[#25372E] flex items-start gap-2.5 bg-gradient-to-b from-[#F7FAF8] to-white dark:from-[#1A2922] dark:to-[#14201B]">
                  <div
                    className={`w-9 h-9 rounded-[10px] ${meta.headerBg} text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5`}
                  >
                    <ChefHat className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    {/* Row 1: Customer Name + compact Order Code pill */}
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <p className="text-[13.5px] font-bold text-[#14231C] dark:text-[#F2F5F0] truncate leading-tight">
                        {order.customerName || 'Walk-in Guest'}
                      </p>
                      <span
                        title={`#${order.id}`}
                        className="bg-[#EDF3EF] dark:bg-[#1B2A23] border border-[#D4E0D8] dark:border-[#25372E] text-[#14231C] dark:text-[#F2F5F0] text-[11px] font-extrabold px-2 py-0.5 rounded-[7px] tabular-nums whitespace-nowrap shrink-0"
                      >
                        #{formatOrderCode(order.id)}
                      </span>
                    </div>
                    {/* Row 2: Full untruncated Order Type (+ Table X only when real table assigned) */}
                    <p className="text-[11.5px] font-semibold text-[#42524A] dark:text-[#9AA89F] leading-tight whitespace-nowrap">
                      {formatCleanOrderTypeLabel(order, { compact: false })}
                      {order.customerPhone ? (
                        <span className="font-normal text-[#64736B] dark:text-[#9AA89F] tabular-nums">
                          {' '}· {order.customerPhone}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>

                {/* Token & Timestamp Row */}
                <div className="px-4 py-2.5 border-b border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-between text-xs">
                  <span className="text-[#68736C] dark:text-[#9AA89F]">
                    Token No :{' '}
                    <strong className="font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                      {token}
                    </strong>
                  </span>
                  <span className="text-[#68736C] dark:text-[#9AA89F] tabular-nums">
                    {formatTimestamp(order)}
                  </span>
                </div>

                {/* Items List with Circular Thumbnails */}
                <div className="px-4 py-3 space-y-2.5 flex-1">
                  {order.items.map((item, itemIdx) => {
                    const urduName = urduMap[item.id];
                    const thumb = imageMap[item.id];
                    return (
                      <div key={`${item.lineKey ?? item.id}-${itemIdx}`}>
                        <div className="flex items-center justify-between gap-2.5 text-[13px]">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt={item.name}
                              className="w-8 h-8 rounded-full object-cover border border-[#DCE5DE] dark:border-[#25372E] shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#E6F1EB] dark:bg-[#1B2A23] text-[#0F6B4E] flex items-center justify-center shrink-0">
                              <ChefHat className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <span className="font-semibold text-[#14231C] dark:text-[#F2F5F0] block truncate">
                              {item.name}
                            </span>
                            {urduName && (
                              <span
                                dir="rtl"
                                className="font-urdu text-[15px] leading-[1.55] text-[#1E3028] dark:text-[#DCE6DF] block break-words overflow-visible text-right"
                              >
                                {urduName}
                              </span>
                            )}
                          </div>
                          <span className="font-bold text-[#14231C] dark:text-[#F2F5F0] bg-[#EDF1EA] dark:bg-[#1B2A23] px-2 py-0.5 rounded-md tabular-nums shrink-0">
                            ×{item.qty}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {order.notes && order.notes.trim() !== '' && (
                    <div className="bg-[#F2F7F4] dark:bg-[#0D1512] border border-[#DCE9E2] dark:border-[#25372E] rounded-[9px] px-2.5 py-1.5 text-[11px] text-[#55665E] dark:text-[#9AA89F] flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 text-[#0F6B4E] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#14231C] dark:text-[#F2F5F0]">Notes:</strong>{' '}
                        {order.notes}
                      </span>
                    </div>
                  )}
                </div>

                {isDelayed && (
                  <p className="px-4 pb-2 text-center text-xs font-bold text-[#C45454] flex items-center justify-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDelayCopy(delayedBy)}
                  </p>
                )}

                {isCompleted && (() => {
                  const statusBadge = getCompletedStatusBadge(order);
                  return (
                    <div className="px-4 pb-2 flex items-center justify-center gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                      <span className="text-xs font-semibold text-[#26845B] tabular-nums">
                        {formatCompletedDurationCopy(
                          order.createdAt,
                          order.completedAt,
                          order.orderType
                        )}
                      </span>
                    </div>
                  );
                })()}

                {/* Progress Bar Row */}
                <div className="px-4 pb-3 flex items-center gap-3">
                  <div className="h-1.5 flex-1 bg-[#EDF1EA] dark:bg-[#1B2A23] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isDelayed ? 'bg-[#C45454]' : 'bg-[#26845B]'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#68736C] dark:text-[#9AA89F] tabular-nums shrink-0">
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
                      className="w-full h-10 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#176B52] hover:text-[#176B52] inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Order</span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleTimer(order)}
                        className={`h-10 rounded-[10px] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 tabular-nums transition ${
                          isTimerRunning
                            ? 'border-[#EAD3AC] bg-[#FAF1E2] text-[#C48A32]'
                            : 'border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#202C26] dark:text-[#F2F5F0] hover:border-[#176B52] hover:text-[#176B52]'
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
                        className="h-10 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-card"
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
