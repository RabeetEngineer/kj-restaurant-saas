'use client';

import React, { useState } from 'react';
import {
  Banknote,
  CreditCard,
  Minus,
  PauseCircle,
  Percent,
  Plus,
  Receipt,
  Share2,
  Smartphone,
  Split,
  StickyNote,
  Trash2,
} from 'lucide-react';
import type { Order } from '@/features/orders';
import type { TenantConfig } from '@/features/tenants';
import type { PaymentMethod, PosBillSummary } from '../types';
import type { PosOrderType } from './PosTopBar';

interface PosActiveBillPanelProps {
  tenant: TenantConfig;
  orderType: PosOrderType;
  tables: string[];
  posSelectedTable: string;
  onSelectTable: (table: string) => void;
  tableOrders: Order[];
  bill: Order | null;
  summary: PosBillSummary;
  discountPercent: number;
  onDiscountChange: (value: number) => void;
  applyTax: boolean;
  onToggleTax: () => void;
  applyService: boolean;
  onToggleService: () => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  guestPhone: string;
  onGuestPhoneChange: (phone: string) => void;
  whatsAppBillUrl: string;
  enableSplitBill: boolean;
  onOpenSplitBill: () => void;
  onHoldOrder: () => void;
  onChangeQty: (lineKey: string, delta: number) => void;
  onRemoveLine: (lineKey: string, currentQty: number) => void;
  onSettle: () => void;
  getItemPrice: (item: { price?: number; pricePKR: number; priceAED: number }) => number;
  formatMoney: (amount: number) => string;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'Cash', label: 'Cash', icon: Banknote },
  { id: 'Card', label: 'Card', icon: CreditCard },
  { id: 'JazzCash / QR', label: 'JazzCash / QR', icon: Smartphone },
];

export function PosActiveBillPanel({
  tenant,
  orderType,
  tables,
  posSelectedTable,
  onSelectTable,
  tableOrders,
  bill,
  summary,
  discountPercent,
  onDiscountChange,
  applyTax,
  onToggleTax,
  applyService,
  onToggleService,
  paymentMethod,
  onPaymentMethodChange,
  guestPhone,
  onGuestPhoneChange,
  whatsAppBillUrl,
  enableSplitBill,
  onOpenSplitBill,
  onHoldOrder,
  onChangeQty,
  onRemoveLine,
  onSettle,
  getItemPrice,
  formatMoney,
}: PosActiveBillPanelProps) {
  const [showDiscountDrawer, setShowDiscountDrawer] = useState(false);
  const [openNoteKey, setOpenNoteKey] = useState<string | null>(null);
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});

  const itemCount = bill ? bill.items.reduce((s, i) => s + i.qty, 0) : 0;

  return (
    <aside
      aria-label="Current order summary"
      className="bg-white dark:bg-[#111A2E] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] shadow-sm flex flex-col lg:sticky lg:top-[82px] lg:max-h-[calc(100vh-100px)] overflow-hidden"
    >
      {/* Panel header */}
      <div className="p-4 border-b border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-[#10B981]/15 text-[#10B981] flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                Order Summary
              </h2>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {orderType} •{' '}
                <span className="tabular-nums font-semibold">
                  {itemCount} item{itemCount === 1 ? '' : 's'}
                </span>
              </p>
            </div>
          </div>

          {tableOrders.length > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-[#F59E0B]/15 text-[#B45309] dark:text-[#F59E0B] text-[10px] font-extrabold">
              {tableOrders.length} open
            </span>
          )}
        </div>

        {/* Table selector dropdown (when Dine-In) */}
        {orderType === 'Dine-In' && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="pos-table-select"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0"
            >
              Table
            </label>
            <select
              id="pos-table-select"
              value={posSelectedTable || ''}
              onChange={(e) => onSelectTable(e.target.value)}
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0B1220] border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
            >
              <option value="" disabled>
                Select Table...
              </option>
              {tables.length === 0 ? (
                <option value="Takeaway">Counter / Takeaway</option>
              ) : (
                tables.map((tbl) => (
                  <option key={tbl} value={tbl}>
                    {tbl}
                  </option>
                ))
              )}
            </select>
          </div>
        )}
      </div>

      {/* Scrollable itemized order list */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 min-h-[160px]">
        {!bill || bill.items.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 py-8">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center mb-3">
              <Receipt className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-white">Cart is empty</p>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">
              Tap any menu card on the left to add items to {posSelectedTable || 'your order'}.
            </p>
          </div>
        ) : (
          bill.items.map((line) => {
            const key = line.lineKey ?? line.id;
            const unitPrice = getItemPrice(line);
            const noteOpen = openNoteKey === key;
            const noteText = itemNotes[key] || '';

            return (
              <div
                key={key}
                className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {line.name}
                    </p>
                    {(line.selectedPortion || (line.selectedAddons?.length ?? 0) > 0) && (
                      <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {[line.selectedPortion, ...(line.selectedAddons || [])]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    )}
                    <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] tabular-nums mt-0.5">
                      {formatMoney(unitPrice)} each
                    </p>
                  </div>

                  <span className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums shrink-0">
                    {formatMoney(unitPrice * line.qty)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onChangeQty(key, -1)}
                      aria-label={`Decrease quantity of ${line.name}`}
                      className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {line.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeQty(key, 1)}
                      aria-label={`Increase quantity of ${line.name}`}
                      className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setOpenNoteKey(noteOpen ? null : key)}
                      aria-label={`Add note for ${line.name}`}
                      title="Item note (local draft)"
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition ${
                        noteText || noteOpen
                          ? 'bg-amber-50 dark:bg-[#F59E0B]/15 text-[#F59E0B]'
                          : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      <StickyNote className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveLine(key, line.qty)}
                      aria-label={`Remove ${line.name}`}
                      title="Remove item"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#EF4444] hover:bg-rose-50 dark:hover:bg-[#EF4444]/15 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {(noteOpen || noteText) && (
                  <div className="pt-1">
                    {noteOpen ? (
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) =>
                          setItemNotes((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder="Kitchen note (e.g. less spicy, no onion)"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111A2E] border border-[#E2E8F0] dark:border-[#1E293B] text-[11px] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/40"
                      />
                    ) : (
                      <p className="text-[10px] text-[#B45309] dark:text-[#F59E0B] italic">
                        Note: {noteText}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer: totals, payment mode, actions, Charge CTA */}
      <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC]/80 dark:bg-[#0B1220]/70 space-y-3">
        {/* Totals breakdown */}
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-medium">
            <span>Subtotal</span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatMoney(summary.subtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={applyTax}
                onChange={onToggleTax}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-[#10B981] text-[#10B981] focus:ring-[#10B981]"
              />
              <span>GST / Tax ({tenant.taxRate}%)</span>
            </label>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatMoney(summary.tax)}
            </span>
          </div>

          {tenant.serviceChargeRate > 0 && (
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={applyService}
                  onChange={onToggleService}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-[#10B981] text-[#10B981] focus:ring-[#10B981]"
                />
                <span>Service ({tenant.serviceChargeRate}%)</span>
              </label>
              <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatMoney(summary.serviceCharge)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-slate-700 dark:text-slate-300 font-medium">
              Discount ({discountPercent}%)
            </span>
            <span className="font-semibold text-[#059669] dark:text-[#10B981] tabular-nums">
              -{formatMoney(summary.discount)}
            </span>
          </div>

          {showDiscountDrawer && (
            <div className="pt-1 flex flex-wrap gap-1.5">
              {[0, 5, 10, 15, 20].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onDiscountChange(pct)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    discountPercent === pct
                      ? 'bg-[#10B981] text-white border-[#10B981]'
                      : 'bg-white dark:bg-[#111A2E] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          )}

          <div className="pt-3 mt-1.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Total Payable
            </span>
            <span className="text-xl font-extrabold text-slate-900 dark:text-emerald-400 tabular-nums">
              {formatMoney(summary.grandTotal)}
            </span>
          </div>
        </div>

        {/* Quick Payment Mode Pills */}
        <div className="grid grid-cols-3 gap-1.5">
          {PAYMENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = paymentMethod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onPaymentMethodChange(opt.id)}
                aria-pressed={active}
                className={`min-h-[38px] px-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 transition ${
                  active
                    ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] border-transparent shadow-sm'
                    : 'bg-white dark:bg-[#111A2E] text-[#64748B] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{opt.id === 'JazzCash / QR' ? 'QR / Wallet' : opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Action buttons row: Hold Order (F2), Discount / Note, Split Bill */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onHoldOrder}
            className="min-h-[38px] px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#F59E0B] inline-flex items-center justify-center gap-1 transition"
          >
            <PauseCircle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
            <span className="truncate">Hold (F2)</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDiscountDrawer((v) => !v)}
            className={`min-h-[38px] px-2 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1 transition ${
              showDiscountDrawer || discountPercent > 0
                ? 'border-[#10B981] bg-emerald-50 dark:bg-[#10B981]/15 text-[#059669] dark:text-[#10B981]'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-slate-700 dark:text-slate-200 hover:border-[#10B981]'
            }`}
          >
            <Percent className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Discount</span>
          </button>
          <button
            type="button"
            disabled={!bill || !enableSplitBill}
            onClick={onOpenSplitBill}
            className="min-h-[38px] px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#10B981] inline-flex items-center justify-center gap-1 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Split className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Split Bill</span>
          </button>
        </div>

        {/* Optional WhatsApp guest bill share */}
        {bill && (
          <div className="flex items-center gap-1.5">
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => onGuestPhoneChange(e.target.value)}
              placeholder="Guest WhatsApp (optional)"
              className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#111A2E] border border-[#E2E8F0] dark:border-[#1E293B] text-[11px] text-slate-900 dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40"
            />
            <a
              href={whatsAppBillUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Send bill via WhatsApp"
              className="min-h-[34px] px-2.5 rounded-lg bg-emerald-50 dark:bg-[#10B981]/15 text-[#059669] dark:text-[#10B981] border border-emerald-200 dark:border-[#10B981]/30 inline-flex items-center gap-1 text-[11px] font-bold hover:opacity-90"
            >
              <Share2 className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Primary glowing Emerald CTA */}
        <button
          type="button"
          disabled={!bill || summary.grandTotal <= 0}
          onClick={onSettle}
          className="w-full min-h-[52px] rounded-2xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold tabular-nums shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed active:scale-[0.99]"
        >
          <span>
            Charge {formatMoney(summary.grandTotal)} (F9)
          </span>
        </button>
      </div>
    </aside>
  );
}
