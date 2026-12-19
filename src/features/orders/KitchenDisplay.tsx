'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChefHat,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  Clock,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  X,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders } from './OrdersContext';
import { Order, OrderStatus } from './types';
import { getOrderAgeMinutes } from './utils';
import { playLateWarning, playNewTicketChime, unlockAlertAudio } from './alerts';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';

const LATE_AFTER_MINUTES = 15;
const FLASH_MS = 12000;
const BANNER_MS = 9000;
const UNDO_MS = 5000;

type KdsFilter = 'all' | 'pending' | 'preparing' | 'ready';

interface UndoAction {
  orderId: string;
  previousStatus: OrderStatus;
  nextStatus: OrderStatus;
}

export function KitchenDisplay() {
  const { tenant } = useTenant();
  const { orders, isLoading, error, refetch, advanceOrderStatus } = useOrders();

  const [filter, setFilter] = useState<KdsFilter>('all');
  const [now, setNow] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(false);
  const [soundBlocked, setSoundBlocked] = useState<boolean>(false);
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const [banner, setBanner] = useState<string | null>(null);
  const [showServed, setShowServed] = useState<boolean>(false);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);

  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;
  const timers = useRef<number[]>([]);
  const undoTimer = useRef<number | null>(null);
  const announcedIdsRef = useRef<Set<string>>(new Set());
  const lateAnnounced = useRef<Set<string>>(new Set());
  const initialSyncedTenant = useRef<string>('');

  // Reset per-tenant KDS tracking when restaurant switches
  useEffect(() => {
    if (initialSyncedTenant.current !== tenant.id) {
      initialSyncedTenant.current = tenant.id;
      announcedIdsRef.current = new Set(orders.map((o) => o.id));
      lateAnnounced.current = new Set();
    }
  }, [tenant.id, orders]);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      if (undoTimer.current) window.clearTimeout(undoTimer.current);
    },
    []
  );

  const chime = useCallback((fn: () => boolean) => {
    if (!soundOnRef.current) return;
    setSoundBlocked(!fn());
  }, []);

  // Visual + sound alert whenever a brand-new ticket lands on the board.
  useEffect(() => {
    if (isLoading) return;
    const fresh = orders.filter((o) => !announcedIdsRef.current.has(o.id));
    if (fresh.length === 0) return;
    fresh.forEach((o) => announcedIdsRef.current.add(o.id));

    const pending = fresh.filter((o) => o.status === 'pending');
    if (pending.length === 0) return;

    const ids = pending.map((o) => o.id);
    setFlashIds((prev) => new Set([...Array.from(prev), ...ids]));
    setBanner(
      pending.length === 1
        ? `New ticket ${pending[0].id} • ${pending[0].table}`
        : `${pending.length} new tickets: ${pending.map((o) => o.table).join(', ')}`
    );
    chime(playNewTicketChime);

    timers.current.push(
      window.setTimeout(() => {
        setFlashIds((prev) => {
          const next = new Set(prev);
          ids.forEach((id) => next.delete(id));
          return next;
        });
      }, FLASH_MS),
      window.setTimeout(() => setBanner(null), BANNER_MS)
    );
  }, [orders, isLoading, chime]);

  useEffect(() => {
    if (now === null) return;
    const newlyLate = orders.filter(
      (o) =>
        (o.status === 'pending' || o.status === 'preparing') &&
        getOrderAgeMinutes(o, now) >= LATE_AFTER_MINUTES &&
        !lateAnnounced.current.has(o.id)
    );
    if (newlyLate.length === 0) return;
    newlyLate.forEach((o) => lateAnnounced.current.add(o.id));
    chime(playLateWarning);
  }, [now, orders, chime]);

  const handleAdvanceWithUndo = (order: Order, nextStatus: OrderStatus) => {
    advanceOrderStatus(order.id, nextStatus);
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
    setUndoAction({
      orderId: order.id,
      previousStatus: order.status,
      nextStatus,
    });
    undoTimer.current = window.setTimeout(() => {
      setUndoAction(null);
    }, UNDO_MS);
  };

  const handleUndo = () => {
    if (!undoAction) return;
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
    advanceOrderStatus(undoAction.orderId, undoAction.previousStatus);
    setUndoAction(null);
  };

  const toggleSound = () => {
    if (soundOn) {
      setSoundOn(false);
      setSoundBlocked(false);
      return;
    }
    const ok = unlockAlertAudio();
    setSoundOn(true);
    setSoundBlocked(!ok);
    if (ok) playNewTicketChime();
  };

  const isLate = (o: Order) =>
    (o.status === 'pending' || o.status === 'preparing') &&
    getOrderAgeMinutes(o, now) >= LATE_AFTER_MINUTES;

  const active = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'completed')
        .sort((a, b) => {
          const ra = a.status === 'ready' ? 1 : 0;
          const rb = b.status === 'ready' ? 1 : 0;
          if (ra !== rb) return ra - rb;
          return (a.createdAt ?? 0) - (b.createdAt ?? 0);
        }),
    [orders]
  );

  const counts = useMemo(
    () => ({
      all: active.length,
      pending: active.filter((o) => o.status === 'pending').length,
      preparing: active.filter((o) => o.status === 'preparing').length,
      ready: active.filter((o) => o.status === 'ready').length,
      late: active.filter(isLate).length,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active, now]
  );

  const served = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'completed')
        .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
        .slice(0, 6),
    [orders]
  );

  const visible = active.filter((o) => filter === 'all' || o.status === filter);

  const styleFor = (status: OrderStatus) => {
    switch (status) {
      case 'pending':
        return {
          badge: 'bg-amber-100 text-amber-800 border-amber-300',
          header: '#D97706',
          label: 'NEW TICKET',
        };
      case 'preparing':
        return {
          badge: 'bg-sky-100 text-sky-800 border-sky-300',
          header: tenant.primary,
          label: 'COOKING',
        };
      case 'ready':
        return {
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          header: tenant.accent,
          label: 'READY TO SERVE',
        };
      default:
        return {
          badge: 'bg-slate-100 text-slate-700 border-slate-300',
          header: tenant.primary,
          label: 'SERVED',
        };
    }
  };

  const filters: { id: KdsFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All Tickets', count: counts.all },
    { id: 'pending', label: 'New', count: counts.pending },
    { id: 'preparing', label: 'Cooking', count: counts.preparing },
    { id: 'ready', label: 'Ready', count: counts.ready },
  ];

  if (isLoading) {
    return <SkeletonState variant="tickets" count={3} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  return (
    <div className="space-y-5">
      {banner && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl bg-amber-500 text-white px-4 py-3 shadow-lg animate-pulse"
        >
          <span className="flex items-center gap-2 text-sm font-extrabold">
            <BellRing className="w-5 h-5" /> {banner}
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss alert"
            className="w-9 h-9 rounded-lg hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm"
              style={{
                backgroundColor: 'var(--tenant-primary, #0B2559)',
                color: 'var(--tenant-on-primary, #FFFFFF)',
              }}
            >
              <ChefHat className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Live Kitchen Display (KDS)
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Bell className="w-3 h-3" /> Real-Time Sync On
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Oldest tickets first. Progress each ticket Pending → Cooking → Ready → Served.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              className={`flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-extrabold border transition ${
                soundOn
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200/70'
              }`}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{soundOn ? 'Sound alerts on' : 'Enable sound alerts'}</span>
            </button>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl overflow-x-auto no-scrollbar">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-3 min-h-[40px] rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    filter === f.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{f.label}</span>
                  <span className="text-[10px] font-extrabold px-1.5 rounded-full bg-slate-200 text-slate-700 tabular-nums">
                    {f.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {soundBlocked && (
          <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            Your browser blocked audio. Click &quot;Sound alerts on&quot; twice (off, then on) to allow sound.
          </p>
        )}

        {counts.late > 0 && (
          <p className="flex items-center gap-2 text-xs font-extrabold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {counts.late} ticket{counts.late > 1 ? 's are' : ' is'} running late (over{' '}
              {LATE_AFTER_MINUTES} min).
            </span>
          </p>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 py-16 text-center px-4">
          <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
          <p className="text-sm font-extrabold text-slate-800">All caught up!</p>
          <p className="text-xs text-slate-500">
            New customer and counter orders appear here instantly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visible.map((order) => {
            const st = styleFor(order.status);
            const age = getOrderAgeMinutes(order, now);
            const late = isLate(order);
            const flashing = flashIds.has(order.id);
            const itemCount = order.items.reduce((s, i) => s + i.qty, 0);

            return (
              <div
                key={order.id}
                className={`bg-white rounded-3xl border shadow-sm overflow-hidden flex flex-col justify-between transition-shadow ${
                  flashing
                    ? 'ring-4 ring-amber-400 border-amber-300 animate-pulse'
                    : late
                    ? 'ring-2 ring-rose-400 border-rose-300'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  <div
                    className="px-4 py-3 text-white flex items-center justify-between"
                    style={{ backgroundColor: late ? '#BE123C' : st.header }}
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-85">
                        {order.id} • {order.orderType}
                      </span>
                      <h3 className="text-lg font-extrabold">{order.table}</h3>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 bg-black/20 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {age === 0 ? 'Just now' : `${age}m`}
                      </span>
                      <p className="text-[11px] mt-1 opacity-90">{order.customerName}</p>
                    </div>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${st.badge}`}
                        >
                          {st.label}
                        </span>
                        {flashing && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500 text-white">
                            NEW
                          </span>
                        )}
                        {late && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                            LATE
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 tabular-nums">
                        {itemCount} Items
                      </span>
                    </div>

                    <ul className="divide-y divide-slate-100">
                      {order.items.map((item) => (
                        <li
                          key={item.lineKey ?? item.id}
                          className="py-2 flex items-start gap-2.5"
                        >
                          <span
                            className="w-6 h-6 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                            style={{
                              backgroundColor: 'var(--tenant-primary, #0B2559)',
                              color: 'var(--tenant-on-primary, #FFFFFF)',
                            }}
                          >
                            {item.qty}
                          </span>
                          <span className="text-sm font-bold text-slate-800 leading-snug">
                            {item.name}
                            {item.selectedPortion && (
                              <span className="ml-1.5 text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 align-middle">
                                {item.selectedPortion}
                              </span>
                            )}
                            {item.selectedAddons && item.selectedAddons.length > 0 && (
                              <span className="block text-[11px] font-semibold text-emerald-700 mt-0.5">
                                + {item.selectedAddons.join(', ')}
                              </span>
                            )}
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

                <div className="p-3 bg-slate-50 border-t border-slate-100">
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleAdvanceWithUndo(order, 'preparing')}
                      className="w-full min-h-[44px] rounded-xl font-extrabold text-xs shadow-sm transition hover:opacity-95"
                      style={{
                        backgroundColor: 'var(--tenant-primary, #0B2559)',
                        color: 'var(--tenant-on-primary, #FFFFFF)',
                      }}
                    >
                      Start Cooking →
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button
                      type="button"
                      onClick={() => handleAdvanceWithUndo(order, 'ready')}
                      className="w-full min-h-[44px] rounded-xl font-extrabold text-xs shadow-sm transition hover:opacity-95"
                      style={{
                        backgroundColor: 'var(--tenant-accent, #059669)',
                        color: 'var(--tenant-on-accent, #FFFFFF)',
                      }}
                    >
                      Mark Order Ready ✓
                    </button>
                  )}
                  {order.status === 'ready' && (
                    <button
                      type="button"
                      onClick={() => handleAdvanceWithUndo(order, 'completed')}
                      className="w-full min-h-[44px] rounded-xl bg-slate-800 text-white font-extrabold text-xs shadow-sm hover:bg-slate-900 transition"
                    >
                      Confirm Served to Table
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {served.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4">
          <button
            type="button"
            onClick={() => setShowServed((v) => !v)}
            className="w-full min-h-[44px] flex items-center justify-between text-xs font-extrabold text-slate-700"
          >
            <span>Recently served ({served.length})</span>
            <span className="text-slate-400">{showServed ? 'Hide' : 'Show'}</span>
          </button>
          {showServed && (
            <ul className="mt-3 divide-y divide-slate-100">
              {served.map((o) => (
                <li
                  key={o.id}
                  className="py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-bold text-slate-700">
                    {o.id} • {o.table} • {o.items.reduce((s, i) => s + i.qty, 0)} items
                  </span>
                  <button
                    type="button"
                    onClick={() => advanceOrderStatus(o.id, 'ready')}
                    className="flex items-center gap-1 px-3 min-h-[40px] rounded-lg bg-slate-100 hover:bg-slate-200 font-extrabold text-slate-700"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Recall to Ready
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* 5-second non-blocking Undo Toast */}
      {undoAction && (
        <div
          role="status"
          className="fixed bottom-5 right-4 left-4 sm:left-auto sm:w-96 z-50 bg-slate-900 text-white rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3 safe-bottom"
        >
          <span className="text-xs font-bold truncate">
            Ticket {undoAction.orderId} moved to {undoAction.nextStatus}
          </span>
          <button
            type="button"
            onClick={handleUndo}
            className="px-3 min-h-[36px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
        </div>
      )}
    </div>
  );
}
