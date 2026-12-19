'use client';

import React from 'react';
import {
  Check,
  MessageSquare,
  Minus,
  Percent,
  Phone,
  Plus,
  Printer,
  Receipt,
  Split,
  Wallet,
} from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import { Order, OrderItem } from '@/features/orders';
import { describeLineOptions } from '../utils';
import type { PaymentMethod, PosBillSummary } from '../types';

const DISCOUNT_PRESETS = [0, 5, 10, 15, 20];
const PAYMENT_MODES: PaymentMethod[] = ['Cash', 'Card', 'JazzCash / QR'];

interface PosActiveBillPanelProps {
  tenant: TenantConfig;
  posSelectedTable: string;
  tableOrders: Order[];
  bill: Order | null;
  summary: PosBillSummary;
  discountPercent: number;
  onDiscountChange: (p: number) => void;
  applyTax: boolean;
  onToggleTax: () => void;
  applyService: boolean;
  onToggleService: () => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (m: PaymentMethod) => void;
  guestPhone: string;
  onGuestPhoneChange: (p: string) => void;
  whatsAppBillUrl: string;
  enableSplitBill: boolean;
  onOpenSplitBill: () => void;
  onChangeQty: (lineKey: string, delta: number) => void;
  onSettle: () => void;
  getItemPrice: (item: OrderItem) => number;
  formatMoney: (amount: number) => string;
}

export function PosActiveBillPanel({
  tenant,
  posSelectedTable,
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
  onChangeQty,
  onSettle,
  getItemPrice,
  formatMoney,
}: PosActiveBillPanelProps) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden lg:sticky lg:top-20">
      <div
        className="p-4 flex items-center justify-between"
        style={{
          backgroundColor: 'var(--tenant-primary, #0B2559)',
          color: 'var(--tenant-on-primary, #FFFFFF)',
        }}
      >
        <div>
          <span className="text-[10px] uppercase tracking-wider opacity-80 font-bold">
            Counter POS Terminal
          </span>
          <h3 className="text-base font-extrabold">
            {posSelectedTable}
            {bill ? ` • ${tableOrders.map((o) => o.id).join(' + ')}` : ''}
          </h3>
        </div>
        <Receipt className="w-5 h-5 opacity-85" />
      </div>

      {bill && bill.items.length > 0 ? (
        <div className="p-4 space-y-4">
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 pr-1">
            {bill.items.map((item) => {
              const key = item.lineKey ?? item.id;
              const opts = describeLineOptions(item);
              return (
                <div key={key} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-slate-800 truncate">{item.name}</p>
                    {opts && <p className="text-[10px] font-semibold text-slate-500 truncate">{opts}</p>}
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {formatMoney(getItemPrice(item))} each
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onChangeQty(key, -1)}
                      aria-label="Decrease quantity"
                      className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-extrabold w-6 text-center tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeQty(key, 1)}
                      aria-label="Increase quantity"
                      className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-xs font-extrabold text-slate-900 w-20 text-right tabular-nums">
                    {formatMoney(getItemPrice(item) * item.qty)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200/70">
              <label
                htmlFor="pos-discount"
                className="flex items-center gap-1 text-[11px] font-bold text-slate-600 mb-1.5"
              >
                <Percent className="w-3 h-3" /> Discount %
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="pos-discount"
                  type="number"
                  min={0}
                  max={100}
                  value={discountPercent}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    onDiscountChange(Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0);
                  }}
                  className="w-20 bg-white border border-slate-200 rounded-lg px-2 min-h-[38px] text-xs font-extrabold tabular-nums"
                />
                <div className="flex flex-wrap gap-1">
                  {DISCOUNT_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onDiscountChange(p)}
                      className={`px-2.5 min-h-[38px] rounded-lg text-[11px] font-extrabold border ${
                        discountPercent === p
                          ? 'border-transparent'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                      style={
                        discountPercent === p
                          ? {
                              backgroundColor: 'var(--tenant-primary, #0B2559)',
                              color: 'var(--tenant-on-primary, #FFFFFF)',
                            }
                          : {}
                      }
                    >
                      {p}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={`grid gap-2.5 ${tenant.serviceChargeRate > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200/70">
                <span className="text-[11px] font-bold text-slate-600">
                  GST / Tax ({tenant.taxRate}%)
                </span>
                <button
                  type="button"
                  onClick={onToggleTax}
                  aria-pressed={applyTax}
                  className={`mt-1 w-full min-h-[38px] px-2.5 rounded-lg text-xs font-extrabold flex items-center justify-between ${
                    applyTax ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  <span>{applyTax ? 'Applied' : 'Exempt'}</span>
                  {applyTax && <Check className="w-3.5 h-3.5" />}
                </button>
              </div>
              {tenant.serviceChargeRate > 0 && (
                <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200/70">
                  <span className="text-[11px] font-bold text-slate-600">
                    Service ({tenant.serviceChargeRate}%)
                  </span>
                  <button
                    type="button"
                    onClick={onToggleService}
                    aria-pressed={applyService}
                    className={`mt-1 w-full min-h-[38px] px-2.5 rounded-lg text-xs font-extrabold flex items-center justify-between ${
                      applyService ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    <span>{applyService ? 'Applied' : 'Waived'}</span>
                    {applyService && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold text-slate-600 mb-1.5">Payment Mode</span>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onPaymentMethodChange(mode)}
                  aria-pressed={paymentMethod === mode}
                  className={`min-h-[44px] px-2 rounded-xl text-[11px] font-extrabold border transition ${
                    paymentMethod === mode
                      ? 'border-transparent'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                  style={
                    paymentMethod === mode
                      ? {
                          backgroundColor: 'var(--tenant-primary, #0B2559)',
                          color: 'var(--tenant-on-primary, #FFFFFF)',
                        }
                      : {}
                  }
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="pos-phone"
              className="flex items-center gap-1 text-[11px] font-bold text-slate-600 mb-1"
            >
              <Phone className="w-3 h-3" /> Customer WhatsApp (for digital receipt)
            </label>
            <input
              id="pos-phone"
              type="tel"
              value={guestPhone}
              onChange={(e) => onGuestPhoneChange(e.target.value)}
              placeholder={tenant.currency === 'AED' ? '05x xxx xxxx' : '03xx xxxxxxx'}
              className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl focus:outline-none"
            />
          </div>

          <div className="bg-slate-50 rounded-2xl p-3.5 space-y-1.5 border border-slate-200/80 tabular-nums">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Subtotal</span>
              <span className="font-bold">{formatMoney(summary.subtotal)}</span>
            </div>
            {summary.discount > 0 && (
              <div className="flex justify-between text-xs text-emerald-600 font-bold">
                <span>Discount ({discountPercent}%)</span>
                <span>-{formatMoney(summary.discount)}</span>
              </div>
            )}
            {tenant.serviceChargeRate > 0 && (
              <div className="flex justify-between text-xs text-slate-600">
                <span>Service Charge ({applyService ? `${tenant.serviceChargeRate}%` : 'waived'})</span>
                <span className="font-bold">{formatMoney(summary.serviceCharge)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-slate-600">
              <span>Tax ({applyTax ? `${tenant.taxRate}%` : '0%'})</span>
              <span className="font-bold">{formatMoney(summary.tax)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
              <span>Grand Total</span>
              <span style={{ color: tenant.primary }}>{formatMoney(summary.grandTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={whatsAppBillUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
            >
              <MessageSquare className="w-4 h-4" />
              <span>WhatsApp Bill</span>
            </a>
            <button
              type="button"
              onClick={onSettle}
              className="min-h-[48px] px-3 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition hover:opacity-95"
              style={{
                backgroundColor: 'var(--tenant-primary, #0B2559)',
                color: 'var(--tenant-on-primary, #FFFFFF)',
              }}
            >
              <Printer className="w-4 h-4" />
              <span>Settle &amp; Print</span>
            </button>
          </div>

          {enableSplitBill && (
            <button
              type="button"
              onClick={onOpenSplitBill}
              className="w-full min-h-[44px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Split className="w-4 h-4" />
              <span>Split Bill (Equal / By Item)</span>
            </button>
          )}
        </div>
      ) : (
        <div className="p-8 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6" />
          </div>
          <p className="text-sm font-extrabold text-slate-800">
            {posSelectedTable} is Currently Empty
          </p>
          <p className="text-xs text-slate-500">
            Tap any dish on the left panel to start a new bill for {posSelectedTable}.
          </p>
        </div>
      )}
    </div>
  );
}
