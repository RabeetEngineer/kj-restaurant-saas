'use client';

import React, { useMemo, useState } from 'react';
import { Split, Users, ListChecks, Check, X } from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import { Order, OrderItem } from '@/features/orders';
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
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Split Bill"
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-primary text-brand-on-primary flex items-center justify-center">
              <Split className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Split Bill — {bill.table}
              </h3>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Total Payable: {formatMoney(fullSummary.grandTotal)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close split bill"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100">
            <button
              type="button"
              onClick={() => setMode('equal')}
              className={`min-h-[44px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                mode === 'equal' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Split Equally</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('items')}
              className={`min-h-[44px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                mode === 'items' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <ListChecks className="w-4 h-4" />
              <span>Split by Item</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-xs font-extrabold text-slate-700">Number of Splits</span>
            <div className="flex items-center gap-1.5">
              {[2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setGuestCount(n)}
                  className={`w-10 h-10 rounded-xl text-xs font-extrabold border ${
                    guestCount === n
                      ? 'bg-brand-primary text-brand-on-primary border-transparent'
                      : 'bg-white text-slate-700 border-slate-200'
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
                    className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${
                      paid ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">Guest {idx + 1}</p>
                      <p className="text-sm font-extrabold text-brand-accent tabular-nums">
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
                        className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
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
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold flex items-center gap-1 ${
                          paid
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
                      className="p-2.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {item.qty}× {item.name}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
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
                              className={`w-9 h-9 rounded-lg text-xs font-extrabold border ${
                                assignedSeat === seat
                                  ? 'bg-brand-primary text-brand-on-primary border-transparent'
                                  : 'bg-white text-slate-600 border-slate-200'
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
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200"
                  >
                    <p className="text-[11px] font-bold text-slate-500">
                      Seat {s.seat} ({s.items.length} items)
                    </p>
                    <p className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                      {formatMoney(s.summary.grandTotal)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 safe-bottom">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[44px] px-5 rounded-xl bg-brand-accent text-brand-on-accent text-xs font-extrabold shadow-sm"
          >
            Settle Split Bill
          </button>
        </div>
      </div>
    </div>
  );
}
