'use client';

import React, { useMemo, useState } from 'react';
import { Split, Users, ListChecks, Check, X } from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import { Order, OrderItem } from '@/features/orders';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';
import { calculatePosBillSummary } from '../utils';
import type { PaymentMethod, PosBillSummary } from '../types';

interface SplitBillModalProps {
  open: boolean;
  onClose: () => void;
  tenant: TenantConfig;
  bill: Order;
  summary: PosBillSummary;
  discountPercent: number;
  applyTax: boolean;
  applyService: boolean;
  getItemPrice: (item: OrderItem) => number;
  formatMoney: (amount: number) => string;
  onConfirmSplitSettlement: (shares: Array<{ label: string; amount: number; method: PaymentMethod }>) => void;
}

const PAYMENT_MODES: PaymentMethod[] = ['Cash', 'Card', 'JazzCash / QR'];

export function SplitBillModal({
  open,
  onClose,
  tenant,
  bill,
  discountPercent,
  applyTax,
  applyService,
  getItemPrice,
  formatMoney,
  onConfirmSplitSettlement,
}: SplitBillModalProps) {
  const [mode, setMode] = useState<'equal' | 'items'>('equal');
  const [guestCount, setGuestCount] = useState<number>(2);
  const [equalMethods, setEqualMethods] = useState<Record<number, PaymentMethod>>({});
  const [paidSeats, setPaidSeats] = useState<Record<number, boolean>>({});
  const [itemSeatMap, setItemSeatMap] = useState<Record<string, number>>({});

  const fullSummary = useMemo(
    () =>
      calculatePosBillSummary(
        bill,
        discountPercent,
        applyTax,
        tenant.taxRate,
        getItemPrice,
        applyService ? tenant.serviceChargeRate : 0
      ),
    [bill, discountPercent, applyTax, applyService, tenant.taxRate, tenant.serviceChargeRate, getItemPrice]
  );

  const equalShareAmount = useMemo(() => {
    const n = Math.max(2, guestCount);
    return Math.round(fullSummary.grandTotal / n);
  }, [fullSummary.grandTotal, guestCount]);

  const itemSplitSummaries = useMemo(() => {
    const seats = [1, 2, 3, 4].slice(0, Math.max(2, guestCount));
    return seats.map((seat) => {
      const seatItems = bill.items.filter((it) => {
        const key = it.lineKey ?? it.id;
        return (itemSeatMap[key] ?? 1) === seat;
      });
      const virtualOrder: Order = { ...bill, items: seatItems };
      const s = calculatePosBillSummary(
        virtualOrder,
        discountPercent,
        applyTax,
        tenant.taxRate,
        getItemPrice,
        applyService ? tenant.serviceChargeRate : 0
      );
      return { seat, items: seatItems, summary: s };
    });
  }, [bill, guestCount, itemSeatMap, discountPercent, applyTax, applyService, tenant.taxRate, tenant.serviceChargeRate, getItemPrice]);

  if (!open) return null;

  const handleConfirm = () => {
    if (mode === 'equal') {
      const shares = Array.from({ length: guestCount }).map((_, idx) => ({
        label: `Guest ${idx + 1}`,
        amount: equalShareAmount,
        method: equalMethods[idx] || 'Cash',
      }));
      onConfirmSplitSettlement(shares);
    } else {
      const shares = itemSplitSummaries
        .filter((s) => s.summary.grandTotal > 0)
        .map((s, idx) => ({
          label: `Seat ${s.seat}`,
          amount: s.summary.grandTotal,
          method: equalMethods[idx] || 'Cash',
        }));
      onConfirmSplitSettlement(shares);
    }
  };

  return (
    <ModalPortal open={open} onClose={onClose} ariaLabel="Split Bill">
      <div
        className="w-full sm:max-w-xl bg-white dark:bg-[#14201B] rounded-t-[22px] sm:rounded-[20px] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] border border-[#DCE5DE] dark:border-[#25372E] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#E6F1EB] dark:bg-[#176B52]/25 border border-[#C5DDD1] dark:border-[#176B52]/40 text-[#0F6B4E] dark:text-[#6EE7B7] flex items-center justify-center shrink-0 shadow-sm">
              <Split className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-[#14231C] dark:text-[#F2F5F0] tracking-[-0.01em] truncate">
                Split Bill{bill.table ? ` — ${bill.table}` : ''}
              </h3>
              <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F] tabular-nums">
                Total Payable: {formatMoney(fullSummary.grandTotal)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close split bill"
            className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] hover:bg-[#F1F5F2] dark:hover:bg-[#1B2A23] text-[#64736B] hover:text-[#14231C] dark:hover:text-[#F2F5F0] flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[10px] bg-[#EDF1EA]">
            <button
              type="button"
              onClick={() => setMode('equal')}
              className={`min-h-[40px] rounded-[8px] text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                mode === 'equal'
                  ? 'bg-white text-[#176B52] shadow-tab-active font-bold'
                  : 'text-[#68736C] hover:text-[#202C26]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Split Equally</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('items')}
              className={`min-h-[40px] rounded-[8px] text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                mode === 'items'
                  ? 'bg-white text-[#176B52] shadow-tab-active font-bold'
                  : 'text-[#68736C] hover:text-[#202C26]'
              }`}
            >
              <ListChecks className="w-4 h-4" />
              <span>Split by Item</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 bg-[#F6F7F3] p-3 rounded-[12px] border border-[#E3E8DF]">
            <span className="text-xs font-semibold text-[#202C26]">Number of Splits</span>
            <div className="flex items-center gap-1.5">
              {[2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setGuestCount(n)}
                  className={`w-10 h-10 rounded-[10px] text-xs font-bold border transition tabular-nums ${
                    guestCount === n
                      ? 'bg-[#176B52] text-white border-[#176B52] shadow-card'
                      : 'bg-white text-[#202C26] border-[#E3E8DF] hover:border-[#C5DDD1] hover:text-[#176B52]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {mode === 'equal' ? (
            <div className="space-y-2.5">
              {Array.from({ length: guestCount }).map((_, idx) => {
                const paid = Boolean(paidSeats[idx]);
                const method = equalMethods[idx] || 'Cash';
                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-[12px] border flex flex-wrap items-center justify-between gap-2 ${
                      paid ? 'bg-[#E7F3EC] border-[#C3E2CF]' : 'bg-white border-[#E3E8DF]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-[#202C26]">Guest {idx + 1}</p>
                      <p className="text-sm font-bold text-[#176B52] tabular-nums">
                        {formatMoney(equalShareAmount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Payment method for Guest ${idx + 1}`}
                        value={method}
                        onChange={(e) =>
                          setEqualMethods((m) => ({
                            ...m,
                            [idx]: e.target.value as PaymentMethod,
                          }))
                        }
                        className="min-h-[38px] px-2.5 rounded-[9px] border border-[#D2DAD0] text-xs font-medium text-[#202C26] bg-white focus:outline-none focus:border-[#176B52]"
                      >
                        {PAYMENT_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setPaidSeats((p) => ({ ...p, [idx]: !p[idx] }))
                        }
                        className={`min-h-[38px] px-3 rounded-[9px] text-xs font-semibold flex items-center gap-1 transition ${
                          paid
                            ? 'bg-[#26845B] text-white'
                            : 'bg-[#EDF1EA] text-[#202C26] hover:bg-[#E6F1EB] hover:text-[#176B52]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{paid ? 'Paid' : 'Mark Paid'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2">
                {bill.items.map((item) => {
                  const key = item.lineKey ?? item.id;
                  const assignedSeat = itemSeatMap[key] ?? 1;
                  return (
                    <div
                      key={key}
                      className="p-2.5 rounded-[12px] border border-[#E3E8DF] bg-white flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#202C26] truncate">
                          {item.qty}× {item.name}
                        </p>
                        <p className="text-[11px] text-[#68736C] tabular-nums">
                          {formatMoney(getItemPrice(item) * item.qty)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {Array.from({ length: guestCount }).map((_, idx) => {
                          const seat = idx + 1;
                          return (
                            <button
                              key={seat}
                              type="button"
                              onClick={() =>
                                setItemSeatMap((m) => ({ ...m, [key]: seat }))
                              }
                              className={`w-9 h-9 rounded-[9px] text-xs font-bold border transition ${
                                assignedSeat === seat
                                  ? 'bg-[#176B52] text-white border-[#176B52]'
                                  : 'bg-white text-[#68736C] border-[#E3E8DF] hover:border-[#C5DDD1] hover:text-[#176B52]'
                              }`}
                            >
                              S{seat}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {itemSplitSummaries.map((s) => (
                  <div
                    key={s.seat}
                    className="p-3 rounded-[12px] bg-[#F6F7F3] border border-[#E3E8DF]"
                  >
                    <p className="text-[11px] font-medium text-[#68736C]">
                      Seat {s.seat} ({s.items.length} items)
                    </p>
                    <p className="text-sm font-bold text-[#176B52] tabular-nums mt-0.5">
                      {formatMoney(s.summary.grandTotal)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-[#E3EAE5] dark:border-[#25372E] bg-[#F4F8F5]/70 dark:bg-[#0D1512] flex items-center justify-end gap-2 safe-bottom shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-[11px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] text-xs font-semibold text-[#14231C] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="h-10 px-5 rounded-[11px] bg-[#0F6B4E] hover:bg-[#0B523B] active:scale-[0.99] text-white text-xs font-bold shadow-[0_6px_16px_-6px_rgba(15,107,78,0.55)] transition"
          >
            Settle Split Bill
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}
