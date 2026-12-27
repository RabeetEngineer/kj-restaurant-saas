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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {zones.map((z) => {
              const active = zone === z;
              return (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZone(z)}
                  className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition min-h-[38px] ${
                    active
                      ? 'bg-[#176B52] text-white border-[#176B52] shadow-card'
                      : 'bg-white dark:bg-[#14201B] text-[#68736C] dark:text-[#9AA89F] border-[#E3E8DF] dark:border-[#25372E] hover:border-[#C5DDD1] hover:text-[#176B52]'
                  }`}
                >
                  {z}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-[#68736C] dark:text-[#9AA89F]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#176B52]" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C48A32]" />
              Occupied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#26845B]" />
              Ready to Pay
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
                    ring: 'border-[#C5DDD1] hover:border-[#176B52]',
                    bg: 'bg-[#E6F1EB]/70 dark:bg-[#176B52]/15',
                    badge: 'bg-[#176B52] text-white',
                  }
                : entry.state === 'cooking'
                ? {
                    label: 'Occupied',
                    ring: 'border-[#EAD3AC] hover:border-[#C48A32]',
                    bg: 'bg-[#FAF1E2] dark:bg-[#C48A32]/15',
                    badge: 'bg-[#C48A32] text-white',
                  }
                : {
                    label: 'Ready to Pay',
                    ring: 'border-[#C3E2CF] hover:border-[#26845B]',
                    bg: 'bg-[#E7F3EC] dark:bg-[#26845B]/20',
                    badge: 'bg-[#26845B] text-white',
                  };

            return (
              <button
                key={entry.tbl}
                type="button"
                onClick={() => onSelectTable(entry.tbl)}
                className={`text-start p-4 rounded-[14px] border-2 transition flex flex-col justify-between min-h-[132px] shadow-card focus:outline-none focus:ring-2 focus:ring-[#176B52]/35 ${
                  statusConfig.bg
                } ${
                  selected
                    ? 'border-[#176B52] ring-2 ring-[#176B52]/25'
                    : statusConfig.ring
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                    {entry.tbl}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${statusConfig.badge}`}
                  >
                    {statusConfig.label}
                  </span>
                </div>

                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#68736C] dark:text-[#9AA89F]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {inferCapacity(entry.tbl)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {elapsedLabel(entry.open)}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                    {entry.total > 0 ? formatMoney(entry.total) : '—'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Compact Active Orders Strip */}
        <section className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-4 space-y-3 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#68736C] dark:text-[#9AA89F]">
              Active Orders ({activeOrders.length})
            </h3>
          </div>

          {activeOrders.length === 0 ? (
            <p className="text-xs text-[#68736C] dark:text-[#9AA89F] py-3">
              No active kitchen tickets right now.
            </p>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {activeOrders.map((ord) => {
                const statusBadge =
                  ord.status === 'ready'
                    ? 'bg-[#E7F3EC] text-[#26845B]'
                    : 'bg-[#FAF1E2] text-[#C48A32]';
                const statusText = ord.status === 'ready' ? 'Ready' : 'Preparing';

                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => onSelectTable(ord.table)}
                    className="shrink-0 w-48 text-start p-3 rounded-[10px] bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#E3E8DF] dark:border-[#25372E] hover:border-[#176B52] transition space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                        {ord.id}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadge}`}>
                        {statusText}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[#68736C] dark:text-[#9AA89F] truncate">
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
      <aside className="lg:col-span-4 bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] shadow-card p-4 sm:p-5 space-y-4 lg:sticky lg:top-[82px] h-fit">
        {selectedEntry ? (
          <>
            <div className="flex items-start justify-between gap-2 border-b border-[#E3E8DF] dark:border-[#25372E] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
                  {selectedEntry.tbl}
                </h2>
                <p className="text-xs text-[#68736C] dark:text-[#9AA89F] mt-0.5">
                  {inferCapacity(selectedEntry.tbl)} • {elapsedLabel(selectedEntry.open)}
                </p>
              </div>
              <span className="text-base font-extrabold text-[#176B52] tabular-nums">
                {formatMoney(selectedEntry.total)}
              </span>
            </div>

            {/* Order Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className={stage >= 1 ? 'text-[#176B52]' : 'text-[#A1AAA2]'}>Sent</span>
                <span className={stage >= 2 ? 'text-[#C48A32]' : 'text-[#A1AAA2]'}>Cooking</span>
                <span className={stage >= 3 ? 'text-[#26845B]' : 'text-[#A1AAA2]'}>Ready</span>
              </div>
              <div className="h-2 rounded-full bg-[#EDF1EA] dark:bg-[#1B2A23] overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-300 ${
                    stage === 3
                      ? 'w-full bg-[#26845B]'
                      : stage === 2
                      ? 'w-2/3 bg-[#C48A32]'
                      : stage === 1
                      ? 'w-1/3 bg-[#176B52]'
                      : 'w-0'
                  }`}
                />
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {selectedItems.length === 0 ? (
                <div className="p-4 rounded-[12px] bg-[#F6F7F3] dark:bg-[#0D1512] border border-dashed border-[#D2DAD0] dark:border-[#25372E] text-center">
                  <CheckCircle2 className="w-5 h-5 text-[#176B52] mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0]">
                    Table is available
                  </p>
                  <p className="text-[11px] text-[#68736C] dark:text-[#9AA89F] mt-0.5">
                    Tap &ldquo;Add More Items&rdquo; to start a new order.
                  </p>
                </div>
              ) : (
                selectedItems.map((line, idx) => (
                  <div
                    key={`${line.lineKey ?? line.id}-${idx}`}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-[10px] bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#E3E8DF] dark:border-[#25372E]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                        {line.qty}× {line.name}
                      </p>
                      {line.selectedPortion && (
                        <p className="text-[10px] text-[#68736C] dark:text-[#9AA89F]">
                          {line.selectedPortion}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums shrink-0">
                      {formatMoney(getItemPrice(line) * line.qty)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E3E8DF] dark:border-[#25372E]">
              <button
                type="button"
                onClick={() => onAddMoreItems(selectedEntry.tbl)}
                className="w-full min-h-[42px] rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-card transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add More Items</span>
              </button>

              <button
                type="button"
                disabled={selectedEntry.open.length === 0}
                onClick={() => onCheckoutTable(selectedEntry.tbl)}
                className="w-full min-h-[42px] rounded-[10px] bg-[#103A2D] hover:bg-[#176B52] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  Checkout {selectedEntry.total > 0 ? formatMoney(selectedEntry.total) : ''}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onTransferTable(selectedEntry.tbl)}
                  className="min-h-[38px] rounded-[10px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-[11px] font-semibold text-[#202C26] dark:text-[#F2F5F0] inline-flex items-center justify-center gap-1.5 hover:border-[#C48A32] hover:text-[#C48A32] transition"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Transfer Table</span>
                </button>
                <button
                  type="button"
                  disabled={selectedEntry.open.length === 0 || !enableSplitBill}
                  onClick={() => onSplitBill(selectedEntry.tbl)}
                  className="min-h-[38px] rounded-[10px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-[11px] font-semibold text-[#202C26] dark:text-[#F2F5F0] inline-flex items-center justify-center gap-1.5 hover:border-[#176B52] hover:text-[#176B52] transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Split className="w-3.5 h-3.5" />
                  <span>Split Bill</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-[#68736C] dark:text-[#9AA89F]">
            No tables configured yet. Add tables in Owner Admin.
          </p>
        )}
      </aside>
    </div>
  );
}
