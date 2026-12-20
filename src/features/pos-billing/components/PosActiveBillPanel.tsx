'use client';

import React, { useMemo, useState } from 'react';
import {
  Ban,
  FileText,
  History,
  LayoutGrid,
  Minus,
  Pencil,
  Plus,
  Printer,
  Save,
  ShoppingBag,
  StickyNote,
  Truck,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';
import type { Order } from '@/features/orders';
import type { MenuItem } from '@/features/menu';
import type { TenantConfig } from '@/features/tenants';
import type { PaymentMethod, PosBillSummary, PosOrderType } from '../types';

interface PosActiveBillPanelProps {
  tenant: TenantConfig;
  orderType: PosOrderType;
  onOrderTypeChange: (type: PosOrderType) => void;
  tables: string[];
  posSelectedTable: string;
  onSelectTable: (table: string) => void;
  tableOrders: Order[];
  bill: Order | null;
  draftOrderNumber?: string;
  allMenu?: MenuItem[];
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
  onCancelOrder?: () => void;
  onVoidOrder?: () => void;
  onPrintBill?: () => void;
  onOpenTransactions?: () => void;
  onChangeQty: (lineKey: string, delta: number) => void;
  onRemoveLine: (lineKey: string, currentQty: number) => void;
  onSettle: () => void;
  getItemPrice: (item: { price?: number; pricePKR: number; priceAED: number }) => number;
  formatMoney: (amount: number) => string;
}

const SEGMENT_OPTIONS: Array<{
  id: string;
  label: string;
  type: PosOrderType | 'Table';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dine-in', label: 'Dine In', type: 'Dine-In', icon: UtensilsCrossed },
  { id: 'take-away', label: 'Take Away', type: 'Takeaway', icon: ShoppingBag },
  { id: 'delivery', label: 'Delivery', type: 'Delivery', icon: Truck },
  { id: 'table', label: 'Table', type: 'Table', icon: LayoutGrid },
];

export function PosActiveBillPanel({
  tenant,
  orderType,
  onOrderTypeChange,
  tables,
  posSelectedTable,
  onSelectTable,
  bill,
  draftOrderNumber,
  allMenu = [],
  summary,
  applyTax,
  onToggleTax,
  applyService,
  onToggleService,
  onHoldOrder,
  onCancelOrder,
  onVoidOrder,
  onPrintBill,
  onOpenTransactions,
  onOpenSplitBill,
  enableSplitBill,
  onChangeQty,
  onRemoveLine,
  onSettle,
  getItemPrice,
  formatMoney,
}: PosActiveBillPanelProps) {
  const [selectedLineKey, setSelectedLineKey] = useState<string | null>(null);
  const [openNoteKey, setOpenNoteKey] = useState<string | null>(null);
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [waiterName, setWaiterName] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [showTablePicker, setShowTablePicker] = useState<boolean>(false);

  const menuImageMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of allMenu) {
      if (m.image) map[m.id] = m.image;
    }
    return map;
  }, [allMenu]);

  const itemCount = bill ? bill.items.reduce((s, i) => s + i.qty, 0) : 0;
  const displayOrderId = bill?.id || draftOrderNumber || 'DRAFT';
  const orderTimestamp = bill?.createdAt
    ? new Date(bill.createdAt).toLocaleString([], {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleString([], {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });

  const activeKey =
    selectedLineKey && bill?.items.some((i) => (i.lineKey ?? i.id) === selectedLineKey)
      ? selectedLineKey
      : bill?.items[0]
      ? bill.items[0].lineKey ?? bill.items[0].id
      : null;

  return (
    <aside
      aria-label="Current order cart"
      className="w-full lg:w-[340px] xl:w-[375px] shrink-0 bg-white dark:bg-[#111A2E] border-t lg:border-t-0 lg:border-l border-[#E5E7EB] dark:border-[#1E293B] flex flex-col lg:h-[calc(100vh-4rem)] lg:sticky lg:top-16"
    >
      {/* 1. Order Header */}
      <div className="px-3.5 py-2 border-b border-[#E5E7EB] dark:border-[#1E293B] flex items-center justify-between gap-2 shrink-0">
        <h2 className="text-[14px] font-bold text-[#111827] dark:text-white tabular-nums truncate">
          Order #{displayOrderId}
        </h2>
        <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8] tabular-nums shrink-0">
          {orderTimestamp}
        </span>
      </div>

      {/* 2. Order Type Segmented Row — flex layout so "Take Away" never truncates */}
      <div className="px-3.5 pt-2 flex items-center gap-1 shrink-0">
        {SEGMENT_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isTableBtn = opt.type === 'Table';
          const active = isTableBtn ? showTablePicker : !showTablePicker && orderType === opt.type;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                if (isTableBtn) {
                  setShowTablePicker((v) => !v);
                } else {
                  setShowTablePicker(false);
                  onOrderTypeChange(opt.type as PosOrderType);
                }
              }}
              className={`flex-auto h-8 px-1.5 rounded-lg border text-[11px] whitespace-nowrap font-medium inline-flex items-center justify-center gap-1 transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 ${
                active
                  ? 'bg-[#0D6EFD] text-white border-[#0D6EFD] font-semibold shadow-card'
                  : 'bg-white dark:bg-[#111A2E] text-[#111827] dark:text-slate-200 border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE] hover:text-[#0D6EFD]'
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Optional inline Table Selector when "Table" segment is clicked */}
      {showTablePicker && (
        <div className="px-3.5 pt-1.5 shrink-0">
          <select
            aria-label="Select table"
            value={posSelectedTable || ''}
            onChange={(e) => {
              onSelectTable(e.target.value);
              setShowTablePicker(false);
            }}
            className="w-full h-8 px-2.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] dark:bg-[#0B1220] text-xs font-semibold text-[#0D6EFD] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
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

      {/* 3. Waiter + Customer Row */}
      <div className="px-3.5 py-2 flex items-center gap-1.5 border-b border-[#E5E7EB] dark:border-[#1E293B] shrink-0">
        <select
          aria-label="Select waiter"
          value={waiterName}
          onChange={(e) => setWaiterName(e.target.value)}
          className="w-[34%] h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 focus:border-[#0D6EFD]"
        >
          <option value="">Waiter</option>
          <option value="Counter Staff">Counter Staff</option>
          <option value="Captain 1">Captain 1</option>
          <option value="Captain 2">Captain 2</option>
        </select>

        <div className="flex-1 min-w-0 flex items-stretch">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Select Customer"
            aria-label="Select customer"
            className="flex-1 min-w-0 h-8 px-2 rounded-l-lg border border-r-0 border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs text-[#111827] dark:text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 focus:border-[#0D6EFD]"
          />
          <button
            type="button"
            title="Add customer"
            aria-label="Add customer"
            onClick={() => {
              if (!customerName.trim()) setCustomerName('Walk-in Guest');
            }}
            className="w-8 h-8 rounded-r-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white flex items-center justify-center shrink-0 transition"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          title="Edit order details"
          aria-label="Edit order details"
          onClick={() => setShowTablePicker((v) => !v)}
          className="w-8 h-8 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#0D6EFD] hover:border-[#BFDBFE] flex items-center justify-center shrink-0 transition"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4. Ordered Menus Header */}
      <div className="px-3.5 py-2 flex items-center justify-between gap-2 shrink-0">
        <h3 className="text-[12.5px] font-bold text-[#111827] dark:text-white">
          Ordered Menus
        </h3>
        <div className="inline-flex items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
          <span>Total Menus :</span>
          <span className="min-w-[22px] h-5 px-1.5 rounded-md border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-[#111827] dark:text-white text-[11px] font-bold tabular-nums inline-flex items-center justify-center">
            {itemCount}
          </span>
        </div>
      </div>

      {/* 5. Scrollable Cart Item Cards */}
      <div className="px-3.5 pb-2 space-y-2 flex-1 min-h-0 overflow-y-auto">
        {!bill || bill.items.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 py-8 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220]">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center mb-2.5">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
            <p className="text-xs font-bold text-[#111827] dark:text-white">
              No menus added yet
            </p>
            <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] mt-0.5">
              Tap any dish card on the left to start {posSelectedTable || 'an order'}.
            </p>
          </div>
        ) : (
          bill.items.map((line) => {
            const key = line.lineKey ?? line.id;
            const unitPrice = getItemPrice(line);
            const lineTotal = unitPrice * line.qty;
            const isSelected = key === activeKey;
            const noteOpen = openNoteKey === key;
            const noteText = itemNotes[key] || '';
            const thumb = menuImageMap[line.id];
            const variationText = [line.selectedPortion, ...(line.selectedAddons || [])]
              .filter(Boolean)
              .join(' • ');

            return (
              <div
                key={key}
                onClick={() => setSelectedLineKey(key)}
                className={`rounded-xl border p-2.5 bg-white dark:bg-[#0B1220] transition cursor-pointer ${
                  isSelected
                    ? 'border-[#334155] dark:border-[#0D6EFD] shadow-card'
                    : 'border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE]'
                }`}
              >
                {/* Top row */}
                <div className="flex items-start gap-2.5">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumb}
                      alt={line.name}
                      className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#EDF2F7]"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center shrink-0">
                      <UtensilsCrossed className="w-4 h-4" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-bold text-[#111827] dark:text-white truncate">
                          {line.name}
                        </p>
                        {variationText ? (
                          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] truncate">
                            {variationText}
                          </p>
                        ) : (
                          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
                            {formatMoney(unitPrice)}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveLine(key, line.qty);
                        }}
                        aria-label={`Remove ${line.name}`}
                        className="w-5 h-5 rounded-full bg-[#F3F4F6] dark:bg-slate-800 text-[#6B7280] hover:bg-[#FEE2E2] hover:text-[#EF4444] flex items-center justify-center shrink-0 transition"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Stepper + Add Note */}
                    <div
                      className="mt-2 flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1 bg-[#F3F4F6] dark:bg-slate-800 rounded-full p-0.5">
                        <button
                          type="button"
                          onClick={() => onChangeQty(key, -1)}
                          aria-label={`Decrease quantity of ${line.name}`}
                          className="w-6 h-6 rounded-full bg-white dark:bg-[#111A2E] border border-[#E5E7EB] dark:border-[#1E293B] text-[#111827] dark:text-white flex items-center justify-center hover:border-[#0D6EFD] transition"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="min-w-[20px] text-center text-xs font-bold text-[#111827] dark:text-white tabular-nums">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeQty(key, 1)}
                          aria-label={`Increase quantity of ${line.name}`}
                          className="w-6 h-6 rounded-full bg-white dark:bg-[#111A2E] border border-[#E5E7EB] dark:border-[#1E293B] text-[#111827] dark:text-white flex items-center justify-center hover:border-[#0D6EFD] transition"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setOpenNoteKey(noteOpen ? null : key)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition ${
                          noteText || noteOpen
                            ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#B45309]'
                            : 'border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        <StickyNote className="w-3 h-3" />
                        Add Note
                      </button>
                    </div>
                  </div>
                </div>

                {/* Inline note input */}
                {(noteOpen || noteText) && (
                  <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                    {noteOpen ? (
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) =>
                          setItemNotes((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder="Kitchen note (e.g. less spicy)"
                        className="w-full h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#111A2E] text-[11px] text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
                      />
                    ) : (
                      <p className="text-[11px] text-[#B45309] italic">Note: {noteText}</p>
                    )}
                  </div>
                )}

                {/* Active card bottom 3-column breakdown */}
                {isSelected && (
                  <div className="mt-2.5 pt-2 border-t border-[#EDF2F7] dark:border-[#1E293B] grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[10px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                        Item Rate
                      </p>
                      <p className="text-[11.5px] font-semibold text-[#111827] dark:text-slate-200 tabular-nums">
                        {formatMoney(unitPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                        Amount
                      </p>
                      <p className="text-[11.5px] font-semibold text-[#111827] dark:text-slate-200 tabular-nums">
                        {formatMoney(lineTotal)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                        Total
                      </p>
                      <p className="text-[11.5px] font-bold text-[#111827] dark:text-white tabular-nums">
                        {formatMoney(lineTotal)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 6. Pinned Payment Summary & Action Grid — compact so all rows stay visible at 720p */}
      <div className="border-t border-[#E5E7EB] dark:border-[#1E293B] px-3.5 py-2.5 bg-white dark:bg-[#111A2E] space-y-2 shrink-0">
        <div className="space-y-1.5">
          <h3 className="text-[12.5px] font-bold text-[#111827] dark:text-white">
            Payment Summary
          </h3>

          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between text-[#6B7280] dark:text-[#94A3B8]">
              <span>Sub Total</span>
              <span className="font-semibold text-[#111827] dark:text-white tabular-nums">
                {formatMoney(summary.subtotal)}
              </span>
            </div>

            <div className="flex items-center justify-between text-[#6B7280] dark:text-[#94A3B8]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyTax}
                  onChange={onToggleTax}
                  className="w-3.5 h-3.5 rounded border-[#E5E7EB] accent-[#0D6EFD]"
                />
                <span>Tax ({tenant.taxRate}%)</span>
              </label>
              <span className="font-semibold text-[#111827] dark:text-white tabular-nums">
                {formatMoney(summary.tax)}
              </span>
            </div>

            {tenant.serviceChargeRate > 0 && (
              <div className="flex items-center justify-between text-[#6B7280] dark:text-[#94A3B8]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyService}
                    onChange={onToggleService}
                    className="w-3.5 h-3.5 rounded border-[#E5E7EB] accent-[#0D6EFD]"
                  />
                  <span>Service ({tenant.serviceChargeRate}%)</span>
                </label>
                <span className="font-semibold text-[#111827] dark:text-white tabular-nums">
                  {formatMoney(summary.serviceCharge)}
                </span>
              </div>
            )}

            <div className="pt-1.5 border-t border-[#EDF2F7] dark:border-[#1E293B] flex items-center justify-between">
              <span className="text-[12.5px] font-bold text-[#111827] dark:text-white">
                Amount to be Paid
              </span>
              <span className="text-[16px] font-extrabold text-[#111827] dark:text-white tabular-nums">
                {formatMoney(summary.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Full-width solid blue Place an Order CTA */}
        <button
          type="button"
          disabled={!bill || summary.grandTotal <= 0}
          onClick={onSettle}
          className="w-full py-2 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-sm font-semibold transition shadow-card disabled:bg-[#E5E7EB] disabled:text-[#6B7280] disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40"
        >
          Place an Order
        </button>

        {/* 2x3 Compact Bordered Button Grid */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={!bill}
            onClick={() => onPrintBill?.()}
            className="h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[11px] font-medium text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] hover:text-[#0D6EFD] inline-flex items-center justify-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            <Printer className="w-3 h-3 shrink-0" />
            <span className="truncate">Print</span>
          </button>

          <button
            type="button"
            disabled={!bill || !enableSplitBill}
            onClick={onOpenSplitBill}
            className="h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[11px] font-medium text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] hover:text-[#0D6EFD] inline-flex items-center justify-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            <FileText className="w-3 h-3 shrink-0" />
            <span className="truncate">Invoice</span>
          </button>

          <button
            type="button"
            onClick={onHoldOrder}
            className="h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[11px] font-medium text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] hover:text-[#0D6EFD] inline-flex items-center justify-center gap-1 transition"
          >
            <Save className="w-3 h-3 shrink-0" />
            <span className="truncate">Draft</span>
          </button>

          <button
            type="button"
            disabled={!bill}
            onClick={() => onCancelOrder?.()}
            className="h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[11px] font-medium text-[#111827] dark:text-slate-200 hover:border-[#EF4444] hover:text-[#EF4444] inline-flex items-center justify-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            <XCircle className="w-3 h-3 shrink-0" />
            <span className="truncate">Cancel</span>
          </button>

          <button
            type="button"
            disabled={!bill}
            onClick={() => onVoidOrder?.()}
            className="h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[11px] font-medium text-[#111827] dark:text-slate-200 hover:border-[#EF4444] hover:text-[#EF4444] inline-flex items-center justify-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            <Ban className="w-3 h-3 shrink-0" />
            <span className="truncate">Void</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTransactions?.()}
            className="h-8 px-2 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[11px] font-medium text-[#111827] dark:text-slate-200 hover:border-[#BFDBFE] hover:text-[#0D6EFD] inline-flex items-center justify-center gap-1 transition"
          >
            <History className="w-3 h-3 shrink-0" />
            <span className="truncate">Transactions</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
