'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Minus,
  Check,
  Percent,
  Printer,
  MessageSquare,
  Receipt,
  Search,
  Wallet,
  Phone,
  X,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useMenu } from '@/features/menu';
import { ItemCustomizer } from '@/features/menu/CustomerMenuView';
import type { MenuItem } from '@/features/menu';
import {
  useOrders,
  buildOrderLine,
  mergeOrderLine,
  nextOrderId,
  type AddToCartOptions,
  type Order,
  type OrderItem,
} from '@/features/orders';
import { printHtmlDocument } from '@/shared/lib/print';
import type { PaymentMethod, SettledReceiptOrder } from './types';
import {
  buildThermalReceiptHtml,
  buildWhatsAppUrl,
  calculatePosBillSummary,
  describeLineOptions,
  getWhatsAppBillText,
  normalizeWhatsAppNumber,
} from './utils';

const DISCOUNT_PRESETS = [0, 5, 10, 15, 20];
const PAYMENT_MODES: PaymentMethod[] = ['Cash', 'Card', 'JazzCash / QR'];

export function PosTerminal() {
  const { tenant, featureFlags, getItemPrice, formatMoney, triggerToast } = useTenant();
  const { menu, categories, tables } = useMenu();
  const { orders, setOrders, posSelectedTable, setPosSelectedTable } = useOrders();

  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [applyTax, setApplyTax] = useState<boolean>(true);
  const [applyService, setApplyService] = useState<boolean>(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [guestPhone, setGuestPhone] = useState<string>('');
  const [receipt, setReceipt] = useState<SettledReceiptOrder | null>(null);
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState<string>('');

  // All open (unsettled) tickets on the selected table form ONE bill, so QR
  // orders and counter additions never get lost behind each other.
  const tableOrders = useMemo(
    () => orders.filter((o) => o.table === posSelectedTable && o.status !== 'completed'),
    [orders, posSelectedTable]
  );

  const bill: Order | null = useMemo(() => {
    if (tableOrders.length === 0) return null;
    const primary = tableOrders[0];
    const items = tableOrders.reduce<OrderItem[]>(
      (acc, o) => o.items.reduce((a, line) => mergeOrderLine(a, { ...line }), acc),
      []
    );
    return {
      ...primary,
      items,
      notes: tableOrders
        .map((o) => o.notes)
        .filter(Boolean)
        .join(' | '),
    };
  }, [tableOrders]);

  const summary = useMemo(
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

  // Fresh controls whenever the cashier switches table.
  useEffect(() => {
    setDiscountPercent(0);
  }, [posSelectedTable]);

  const hasOptions = (item: MenuItem) =>
    (featureFlags.enable_portions && (item.portions?.length ?? 0) > 0) ||
    (featureFlags.enable_addons && (item.addons?.length ?? 0) > 0);

  const addToBill = (item: MenuItem, options: AddToCartOptions = {}) => {
    if (!item.available) return;
    const line = buildOrderLine(item, options);
    if (tableOrders.length > 0) {
      const targetId = tableOrders[0].id;
      setOrders((prev) =>
        prev.map((o) => (o.id === targetId ? { ...o, items: mergeOrderLine(o.items, line) } : o))
      );
      triggerToast(`Added to ${posSelectedTable}`, `${line.qty}x ${item.name} added to open bill.`);
    } else {
      const newOrder: Order = {
        id: nextOrderId(orders),
        table: posSelectedTable,
        orderType: posSelectedTable === 'Takeaway' ? 'Takeaway' : 'Dine-In',
        customerName: 'POS Counter Guest',
        status: 'pending',
        createdAtMinutesAgo: 0,
        createdAt: Date.now(),
        notes: 'Created from Counter POS',
        items: [line],
      };
      setOrders((prev) => [newOrder, ...prev]);
      triggerToast(`New POS Order ${newOrder.id}`, `Opened bill for ${posSelectedTable}.`);
    }
  };

  const changeQty = (lineKey: string, delta: number) => {
    const ids = new Set(tableOrders.map((o) => o.id));
    setOrders((prev) => {
      let applied = false; // per-invocation (updater may run twice in StrictMode)
      return prev
        .map((o) => {
          if (applied || !ids.has(o.id)) return o;
          const idx = o.items.findIndex((i) => (i.lineKey ?? i.id) === lineKey);
          if (idx < 0) return o;
          applied = true;
          return {
            ...o,
            items: o.items
              .map((i, n) => (n === idx ? { ...i, qty: i.qty + delta } : i))
              .filter((i) => i.qty > 0),
          };
        })
        .filter((o) => !(ids.has(o.id) && o.items.length === 0));
    });
  };

  const phoneDigits = normalizeWhatsAppNumber(guestPhone, tenant.currency);

  const whatsAppBillUrl = bill
    ? buildWhatsAppUrl(
        phoneDigits,
        getWhatsAppBillText(tenant, bill, summary, getItemPrice, formatMoney, { discountPercent })
      )
    : '#';

  const settle = () => {
    if (!bill) return;
    const nowDate = new Date();
    const snapshot: SettledReceiptOrder = {
      ...bill,
      ...summary,
      paymentMethod,
      settledAt: nowDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      settledDate: nowDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      discountPercent,
      taxApplied: applyTax,
      serviceApplied: applyService,
    };
    const ids = new Set(tableOrders.map((o) => o.id));
    setOrders((prev) => prev.map((o) => (ids.has(o.id) ? { ...o, status: 'completed' } : o)));
    setReceipt(snapshot);
    setDiscountPercent(0);
    triggerToast(`Bill Settled (${formatMoney(snapshot.grandTotal)})`, `${snapshot.table} is now Available.`);
  };

  const receiptWhatsAppUrl = receipt
    ? buildWhatsAppUrl(
        phoneDigits,
        getWhatsAppBillText(tenant, receipt, receipt, getItemPrice, formatMoney, {
          discountPercent: receipt.discountPercent,
          paymentMethod: receipt.paymentMethod,
        })
      )
    : '#';

  const menuFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.filter(
      (m) =>
        (category === 'All' || m.category === category) &&
        (q === '' || m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q))
    );
  }, [menu, category, query]);

  // Floor-map stats
  const floor = tables.map((tbl) => {
    const open = orders.filter((o) => o.table === tbl && o.status !== 'completed');
    const total = open.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0),
      0
    );
    const state: 'available' | 'cooking' | 'ready' = open.some((o) => o.status === 'pending' || o.status === 'preparing')
      ? 'cooking'
      : open.length > 0
      ? 'ready'
      : 'available';
    return { tbl, open, total, state };
  });
  const occupiedCount = floor.filter((f) => f.state !== 'available' && f.tbl !== 'Takeaway').length;

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: floor map + quick add */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">1. Table Floor Map</h2>
                <p className="text-xs text-slate-500">
                  {occupiedCount} of {tables.length - 1} tables occupied • tap a table to open or edit its bill
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> In kitchen
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Ready to bill
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
              {floor.map(({ tbl, open, total, state }) => {
                const selected = posSelectedTable === tbl;
                const dot = state === 'cooking' ? 'bg-amber-500' : state === 'ready' ? 'bg-sky-500' : 'bg-emerald-500';
                return (
                  <button
                    key={tbl}
                    onClick={() => setPosSelectedTable(tbl)}
                    aria-pressed={selected}
                    className={`p-2.5 rounded-2xl border text-left transition-all ${
                      selected
                        ? 'ring-2 shadow-sm bg-white'
                        : state === 'cooking'
                        ? 'bg-amber-50/70 border-amber-300'
                        : state === 'ready'
                        ? 'bg-sky-50/70 border-sky-300'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                    }`}
                    style={
                      selected
                        ? ({ borderColor: tenant.primary, '--tw-ring-color': tenant.primary } as React.CSSProperties)
                        : {}
                    }
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900">{tbl}</span>
                      <span className={`w-2 h-2 rounded-full ${dot}`} />
                    </div>
                    <p className="text-[11px] font-bold mt-1 text-slate-600">
                      {open.length > 0 ? formatMoney(total) : 'Available'}
                    </p>
                    {open.length > 0 && (
                      <p className="text-[10px] font-semibold text-slate-400">
                        {open.reduce((s, o) => s + o.items.reduce((n, i) => n + i.qty, 0), 0)} items
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm">
            <h3 className="text-base font-extrabold text-slate-900 mb-1">2. Quick-Add Dishes to {posSelectedTable}</h3>
            <p className="text-xs text-slate-500 mb-3">
              Tap a dish to add it to the bill. Dishes with portions or add-ons open a picker.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 mb-3.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dishes..."
                  aria-label="Search dishes"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap border ${
                      category === c ? 'text-white border-transparent' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                    style={category === c ? { backgroundColor: tenant.primary } : {}}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {menuFiltered.map((item) => (
                <button
                  key={item.id}
                  disabled={!item.available}
                  onClick={() => (hasOptions(item) ? setCustomizing(item) : addToBill(item))}
                  className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2.5 transition ${
                    item.available
                      ? 'bg-slate-50/60 hover:bg-white border-slate-200 hover:shadow-sm'
                      : 'bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs font-bold mt-0.5" style={{ color: tenant.accent }}>
                      {formatMoney(getItemPrice(item))}
                      {hasOptions(item) && (
                        <span className="ml-1.5 text-[10px] font-bold text-slate-400">• options</span>
                      )}
                      {!item.available && <span className="ml-1.5 text-[10px] text-rose-600">Sold out</span>}
                    </p>
                  </div>
                  <div
                    className="w-7 h-7 rounded-xl text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: tenant.primary }}
                  >
                    <Plus className="w-4 h-4" />
                  </div>
                </button>
              ))}
              {menuFiltered.length === 0 && (
                <p className="col-span-full text-center text-xs text-slate-400 py-6">No dishes match.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right: live bill register */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden lg:sticky lg:top-20">
            <div className="p-4 text-white flex items-center justify-between" style={{ backgroundColor: tenant.primary }}>
              <div>
                <span className="text-[10px] uppercase tracking-wider opacity-80 font-bold">Counter POS Terminal</span>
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
                          <p className="text-[11px] text-slate-500">{formatMoney(getItemPrice(item))} each</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => changeQty(key, -1)}
                            aria-label="Decrease quantity"
                            className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-extrabold w-5 text-center">{item.qty}</span>
                          <button
                            onClick={() => changeQty(key, 1)}
                            aria-label="Increase quantity"
                            className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs font-extrabold text-slate-900 w-20 text-right">
                          {formatMoney(getItemPrice(item) * item.qty)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Discount, GST & service charge */}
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
                          setDiscountPercent(Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0);
                        }}
                        className="w-20 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-extrabold"
                      />
                      <div className="flex flex-wrap gap-1">
                        {DISCOUNT_PRESETS.map((p) => (
                          <button
                            key={p}
                            onClick={() => setDiscountPercent(p)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-extrabold border ${
                              discountPercent === p
                                ? 'text-white border-transparent'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                            style={discountPercent === p ? { backgroundColor: tenant.primary } : {}}
                          >
                            {p}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className={`grid gap-2.5 ${tenant.serviceChargeRate > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200/70">
                      <span className="text-[11px] font-bold text-slate-600">GST / Tax ({tenant.taxRate}%)</span>
                      <button
                        onClick={() => setApplyTax((v) => !v)}
                        aria-pressed={applyTax}
                        className={`mt-1 w-full py-1 px-2.5 rounded-lg text-xs font-extrabold flex items-center justify-between ${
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
                          onClick={() => setApplyService((v) => !v)}
                          aria-pressed={applyService}
                          className={`mt-1 w-full py-1 px-2.5 rounded-lg text-xs font-extrabold flex items-center justify-between ${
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

                {/* Payment */}
                <div>
                  <span className="block text-[11px] font-bold text-slate-600 mb-1.5">Payment Mode</span>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_MODES.map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setPaymentMethod(mode)}
                        aria-pressed={paymentMethod === mode}
                        className={`py-2 px-2 rounded-xl text-[11px] font-extrabold border transition ${
                          paymentMethod === mode ? 'text-white border-transparent' : 'bg-white text-slate-600 border-slate-200'
                        }`}
                        style={paymentMethod === mode ? { backgroundColor: tenant.primary } : {}}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="pos-phone" className="flex items-center gap-1 text-[11px] font-bold text-slate-600 mb-1">
                    <Phone className="w-3 h-3" /> Customer WhatsApp (for digital receipt)
                  </label>
                  <input
                    id="pos-phone"
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder={tenant.currency === 'AED' ? '05x xxx xxxx' : '03xx xxxxxxx'}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>

                {/* Totals */}
                <div className="bg-slate-50 rounded-2xl p-3.5 space-y-1.5 border border-slate-200/80">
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
                    className="py-3 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp Bill</span>
                  </a>
                  <button
                    onClick={settle}
                    className="py-3 px-3 rounded-2xl text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition hover:opacity-95"
                    style={{ backgroundColor: tenant.primary }}
                  >
                    <Printer className="w-4 h-4" />
                    <span>Settle &amp; Print</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Wallet className="w-6 h-6" />
                </div>
                <p className="text-sm font-extrabold text-slate-800">{posSelectedTable} is Currently Empty</p>
                <p className="text-xs text-slate-500">
                  Tap any dish on the left panel to start a new bill for {posSelectedTable}.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {customizing && (
        <ItemCustomizer
          key={customizing.id}
          item={customizing}
          confirmLabel={`Add to ${posSelectedTable}`}
          onConfirm={(item, options) => addToBill(item, options)}
          onClose={() => setCustomizing(null)}
        />
      )}

      {/* Thermal receipt modal */}
      {receipt && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Thermal receipt"
        >
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 my-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold text-slate-900">Bill Settled — Receipt</h3>
              <button
                onClick={() => setReceipt(null)}
                aria-label="Close receipt"
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 80mm paper preview */}
            <div className="mx-auto bg-[#FFFEF8] border border-slate-300 shadow-inner px-4 py-4 font-mono text-[12px] leading-snug text-slate-900 max-w-[300px]">
              <div className="text-center">
                <p className="text-sm font-bold">{tenant.name}</p>
                <p>{tenant.city}</p>
                <p>WhatsApp: {tenant.whatsapp}</p>
              </div>
              <div className="border-t border-dashed border-slate-500 my-2" />
              <p>Receipt: {receipt.id}</p>
              <p>
                {receipt.table} · {receipt.orderType}
              </p>
              <p>
                {receipt.settledDate} {receipt.settledAt}
              </p>
              <p>Guest: {receipt.customerName}</p>
              <div className="border-t border-dashed border-slate-500 my-2" />
              {receipt.items.map((i) => {
                const opts = describeLineOptions(i);
                return (
                  <div key={i.lineKey ?? i.id} className="mb-1">
                    <div className="flex justify-between gap-2">
                      <span>
                        {i.qty} x {i.name}
                      </span>
                      <span className="shrink-0">{formatMoney(getItemPrice(i) * i.qty)}</span>
                    </div>
                    {opts && <p className="pl-3 text-[10px] text-slate-600">{opts}</p>}
                  </div>
                );
              })}
              <div className="border-t border-dashed border-slate-500 my-2" />
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatMoney(receipt.subtotal)}</span>
              </div>
              {receipt.discount > 0 && (
                <div className="flex justify-between">
                  <span>Discount ({receipt.discountPercent}%)</span>
                  <span>-{formatMoney(receipt.discount)}</span>
                </div>
              )}
              {receipt.serviceCharge > 0 && (
                <div className="flex justify-between">
                  <span>Service ({tenant.serviceChargeRate}%)</span>
                  <span>{formatMoney(receipt.serviceCharge)}</span>
                </div>
              )}
              {receipt.tax > 0 && (
                <div className="flex justify-between">
                  <span>Tax ({tenant.taxRate}%)</span>
                  <span>{formatMoney(receipt.tax)}</span>
                </div>
              )}
              <div className="border-t border-dashed border-slate-500 my-2" />
              <div className="flex justify-between text-sm font-bold">
                <span>TOTAL</span>
                <span>{formatMoney(receipt.grandTotal)}</span>
              </div>
              <p>Paid via {receipt.paymentMethod}</p>
              <div className="border-t border-dashed border-slate-500 my-2" />
              <div className="text-center text-[11px]">
                <p>Thank you for dining with us!</p>
                <p>Powered by Karobar Jadeed</p>
                <p>www.karobar-jadeed.com</p>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="receipt-phone" className="block text-[11px] font-bold text-slate-600 mb-1">
                Customer WhatsApp number
              </label>
              <input
                id="receipt-phone"
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder={tenant.currency === 'AED' ? '05x xxx xxxx' : '03xx xxxxxxx'}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => printHtmlDocument(buildThermalReceiptHtml(tenant, receipt, getItemPrice, formatMoney))}
                className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Thermal
              </button>
              <a
                href={receiptWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Receipt
              </a>
            </div>
            <button
              onClick={() => {
                setReceipt(null);
                setGuestPhone('');
              }}
              className="mt-2 w-full py-2.5 rounded-xl text-white font-extrabold text-xs"
              style={{ backgroundColor: tenant.primary }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
