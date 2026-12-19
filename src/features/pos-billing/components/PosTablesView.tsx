'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Plus,
  Split,
  Users,
} from 'lucide-react';
import type { Order } from '@/features/orders';

export interface FloorTableEntry {
  tbl: string;
  open: Order[];
  total: number;
  state: 'available' | 'cooking' | 'ready';
}

interface PosTablesViewProps {
  floor: FloorTableEntry[];
  orders: Order[];
  posSelectedTable: string;
  onSelectTable: (table: string) => void;
  onAddMoreItems: (table: string) => void;
  onCheckoutTable: (table: string) => void;
  onSplitBill: (table: string) => void;
  onTransferTable: (table: string) => void;
  enableSplitBill: boolean;
  getItemPrice: (item: { price?: number; pricePKR: number; priceAED: number }) => number;
  formatMoney: (amount: number) => string;
}

type ZoneFilter = 'All Zones' | 'Main Hall' | 'Takeaway / Counter' | 'Delivery';

function inferZone(label: string): Exclude<ZoneFilter, 'All Zones'> {
  const lower = label.toLowerCase();
  if (lower.includes('takeaway') || lower.includes('counter') || lower.includes('pickup')) {
    return 'Takeaway / Counter';
  }
  if (lower.includes('delivery') || lower.includes('rider')) {
    return 'Delivery';
  }
  return 'Main Hall';
}

function inferCapacity(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes('takeaway') || lower.includes('counter') || lower.includes('delivery')) {
    return 'Counter';
  }
  if (lower.includes('vip') || lower.includes('family')) return '8 Pax';
  const match = label.match(/\d+/);
  if (match) {
    const num = Number(match[0]);
    if (num % 3 === 0) return '6 Pax';
    if (num % 2 === 0) return '4 Pax';
  }
  return '4 Pax';
}

function elapsedLabel(open: Order[]): string {
  if (open.length === 0) return 'Ready to seat';
  const oldest = Math.min(...open.map((o) => o.createdAt || Date.now()));
  const mins = Math.max(0, Math.floor((Date.now() - oldest) / 60000));
  if (mins === 0) return 'Just now';
  return `${mins}m elapsed`;
}

function progressStage(open: Order[]): 0 | 1 | 2 | 3 {
  if (open.length === 0) return 0;
  if (open.every((o) => o.status === 'ready')) return 3;
  if (open.some((o) => o.status === 'preparing')) return 2;
  return 1;
}

export function PosTablesView({
  floor,
  orders,
  posSelectedTable,
  onSelectTable,
  onAddMoreItems,
  onCheckoutTable,
  onSplitBill,
  onTransferTable,
  enableSplitBill,
  getItemPrice,
  formatMoney,
}: PosTablesViewProps) {
  const [zone, setZone] = useState<ZoneFilter>('All Zones');

  const zones: ZoneFilter[] = useMemo(() => {
    const present = new Set(floor.map((f) => inferZone(f.tbl)));
    const list: ZoneFilter[] = ['All Zones'];
    if (present.has('Main Hall')) list.push('Main Hall');
    if (present.has('Takeaway / Counter')) list.push('Takeaway / Counter');
    if (present.has('Delivery')) list.push('Delivery');
    return list;
  }, [floor]);

  const filteredFloor = useMemo(() => {
    if (zone === 'All Zones') return floor;
    return floor.filter((f) => inferZone(f.tbl) === zone);
  }, [floor, zone]);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'completed').slice(0, 8),
    [orders]
  );

  const selectedEntry = useMemo(
    () => floor.find((f) => f.tbl === posSelectedTable) ?? floor[0] ?? null,
    [floor, posSelectedTable]
  );

  const selectedItems = useMemo(() => {
    if (!selectedEntry) return [];
    return selectedEntry.open.flatMap((o) => o.items);
  }, [selectedEntry]);

  const stage = selectedEntry ? progressStage(selectedEntry.open) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Floor Map + Active Orders Strip */}
      <div className="lg:col-span-8 space-y-5">
        {/* Zone filter pills & legend */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {zones.map((z) => {
              const active = zone === z;
              return (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZone(z)}
                  className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition min-h-[38px] ${
                    active
                      ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] border-transparent shadow-sm'
                      : 'bg-white dark:bg-[#111A2E] text-[#64748B] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#10B981]/60'
                  }`}
                >
                  {z}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
              Occupied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
              Ready to Pay
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              Reserved
            </span>
          </div>
        </div>

        {/* Visual Floor Map Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
          {filteredFloor.map((entry) => {
            const selected = selectedEntry?.tbl === entry.tbl;
            const statusConfig =
              entry.state === 'available'
                ? {
                    label: 'Available',
                    ring: 'border-[#10B981]/40 hover:border-[#10B981]',
                    bg: 'bg-emerald-50/60 dark:bg-[#10B981]/10',
                    badge: 'bg-[#10B981] text-white',
                  }
                : entry.state === 'cooking'
                ? {
                    label: 'Occupied',
                    ring: 'border-[#F59E0B]/50 hover:border-[#F59E0B]',
                    bg: 'bg-amber-50/70 dark:bg-[#F59E0B]/10',
                    badge: 'bg-[#F59E0B] text-white',
                  }
                : {
                    label: 'Ready to Pay',
                    ring: 'border-teal-500/50 hover:border-teal-500',
                    bg: 'bg-teal-50/70 dark:bg-teal-500/10',
                    badge: 'bg-teal-600 text-white',
                  };

            return (
              <button
                key={entry.tbl}
                type="button"
                onClick={() => onSelectTable(entry.tbl)}
                className={`text-start p-4 rounded-2xl border-2 transition flex flex-col justify-between min-h-[132px] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50 ${
                  statusConfig.bg
                } ${
                  selected
                    ? 'border-[#10B981] ring-2 ring-[#10B981]/25 shadow-md'
                    : statusConfig.ring
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {entry.tbl}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${statusConfig.badge}`}
                  >
                    {statusConfig.label}
                  </span>
                </div>

                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {inferCapacity(entry.tbl)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {elapsedLabel(entry.open)}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {entry.total > 0 ? formatMoney(entry.total) : '—'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Compact Active Orders Strip */}
        <section className="bg-white dark:bg-[#111A2E] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Active Orders ({activeOrders.length})
            </h3>
          </div>

          {activeOrders.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-3">
              No active kitchen tickets right now.
            </p>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {activeOrders.map((ord) => {
                const statusBadge =
                  ord.status === 'ready'
                    ? 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-[#F59E0B]/20 dark:text-[#F59E0B]';
                const statusText = ord.status === 'ready' ? 'Ready' : 'Preparing';

                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => onSelectTable(ord.table)}
                    className="shrink-0 w-48 text-start p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#10B981] transition space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {ord.id}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadge}`}>
                        {statusText}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] truncate">
                      {ord.table} • {ord.items.reduce((s, i) => s + i.qty, 0)} items
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Right Sticky Table Detail Drawer */}
      <aside className="lg:col-span-4 bg-white dark:bg-[#111A2E] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] shadow-sm p-4 sm:p-5 space-y-4 lg:sticky lg:top-[82px] h-fit">
        {selectedEntry ? (
          <>
            <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#1E293B] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {selectedEntry.tbl}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {inferCapacity(selectedEntry.tbl)} • {elapsedLabel(selectedEntry.open)}
                </p>
              </div>
              <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                {formatMoney(selectedEntry.total)}
              </span>
            </div>

            {/* Order Progress Bar: Sent -> Cooking -> Ready */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className={stage >= 1 ? 'text-[#10B981]' : 'text-[#64748B]'}>Sent</span>
                <span className={stage >= 2 ? 'text-[#F59E0B]' : 'text-[#64748B]'}>Cooking</span>
                <span className={stage >= 3 ? 'text-teal-500' : 'text-[#64748B]'}>Ready</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-300 ${
                    stage === 3
                      ? 'w-full bg-teal-500'
                      : stage === 2
                      ? 'w-2/3 bg-[#F59E0B]'
                      : stage === 1
                      ? 'w-1/3 bg-[#10B981]'
                      : 'w-0'
                  }`}
                />
              </div>
            </div>

            {/* Live Order Items */}
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {selectedItems.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-dashed border-[#E2E8F0] dark:border-[#1E293B] text-center">
                  <CheckCircle2 className="w-5 h-5 text-[#10B981] mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Table is available
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    Tap &ldquo;Add More Items&rdquo; to start a new order.
                  </p>
                </div>
              ) : (
                selectedItems.map((line, idx) => (
                  <div
                    key={`${line.lineKey ?? line.id}-${idx}`}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {line.qty}× {line.name}
                      </p>
                      {line.selectedPortion && (
                        <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                          {line.selectedPortion}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums shrink-0">
                      {formatMoney(getItemPrice(line) * line.qty)}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Quick Action Buttons */}
            <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
              <button
                type="button"
                onClick={() => onAddMoreItems(selectedEntry.tbl)}
                className="w-full min-h-[44px] rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add More Items</span>
              </button>

              <button
                type="button"
                disabled={selectedEntry.open.length === 0}
                onClick={() => onCheckoutTable(selectedEntry.tbl)}
                className="w-full min-h-[42px] rounded-xl bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CreditCard className="w-4 h-4" />
                <span>Checkout {selectedEntry.total > 0 ? formatMoney(selectedEntry.total) : ''}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onTransferTable(selectedEntry.tbl)}
                  className="min-h-[38px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 hover:border-[#F59E0B] transition"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Transfer Table</span>
                </button>
                <button
                  type="button"
                  disabled={selectedEntry.open.length === 0 || !enableSplitBill}
                  onClick={() => onSplitBill(selectedEntry.tbl)}
                  className="min-h-[38px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 hover:border-[#10B981] transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Split className="w-3.5 h-3.5" />
                  <span>Split Bill</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            No tables configured yet. Add tables in Owner Admin.
          </p>
        )}
      </aside>
    </div>
  );
}
