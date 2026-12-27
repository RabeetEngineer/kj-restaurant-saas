'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  ChevronDown,
  Minus,
  PauseCircle,
  Pencil,
  Plus,
  Printer,
  ShoppingBag,
  Split,
  StickyNote,
  Truck,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';
import type { Order } from '@/features/orders';
import type { MenuItem } from '@/features/menu';
import type { TenantConfig } from '@/features/tenants';
import type { PaymentMethod, PosBillSummary, PosCustomer, PosOrderType } from '../types';
import { PosCustomerModal } from './PosCustomerModal';
import { countHiddenCartItemsBelowFold, formatPktDateTime } from '../utils';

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
  waiterName?: string;
  onWaiterChange?: (waiter: string) => void;
  waiters?: string[];
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  customers?: PosCustomer[];
  onSelectCustomer?: (customer: PosCustomer, options?: { isNewOrEdited?: boolean }) => void;
  onClearCustomer?: () => void;
  whatsAppBillUrl: string;
  enableSplitBill: boolean;
  onOpenSplitBill: () => void;
  onHoldOrder: () => void;
  heldCount?: number;
  onOpenHeldOrders?: () => void;
  onNewOrder?: () => void;
  onCancelOrder?: () => void;
  onVoidOrder?: () => void;
  onPrintBill?: () => void;
  onOpenTransactions?: () => void;
  onChangeQty: (lineKey: string, delta: number) => void;
  onRemoveLine: (lineKey: string, currentQty: number) => void;
  onSettle: () => void;
  onCollectPayment?: () => void;
  getItemPrice: (item: { price?: number; pricePKR: number; priceAED: number }) => number;
  formatMoney: (amount: number) => string;
}

const SEGMENT_OPTIONS: Array<{
  id: string;
  label: string;
  type: PosOrderType;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dine-in', label: 'Dine In', type: 'Dine-In', icon: UtensilsCrossed },
  { id: 'take-away', label: 'Take Away', type: 'Takeaway', icon: ShoppingBag },
  { id: 'delivery', label: 'Delivery', type: 'Delivery', icon: Truck },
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
  discountPercent,
  onDiscountChange,
  applyTax,
  onToggleTax,
  applyService,
  onToggleService,
  onHoldOrder,
  heldCount = 0,
  onOpenHeldOrders,
  onNewOrder,
  onCancelOrder,
  onVoidOrder,
  onPrintBill,
  onOpenTransactions,
  onOpenSplitBill,
  enableSplitBill,
  onChangeQty,
  onRemoveLine,
  onSettle,
  onCollectPayment,
  getItemPrice,
  formatMoney,
  waiterName: controlledWaiterName,
  onWaiterChange,
  waiters = [],
  customerName: controlledCustomerName,
  customerPhone: controlledCustomerPhone,
  customerAddress: controlledCustomerAddress,
  customers = [],
  onSelectCustomer,
  onClearCustomer,
}: PosActiveBillPanelProps) {
  const [selectedLineKey, setSelectedLineKey] = useState<string | null>(null);
  const [openNoteKey, setOpenNoteKey] = useState<string | null>(null);
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [localWaiterName, setLocalWaiterName] = useState<string>('Counter Staff');
  const [localCustomerName, setLocalCustomerName] = useState<string>('');
  const [customerModalOpen, setCustomerModalOpen] = useState<boolean>(false);
  const [editCustomerMode, setEditCustomerMode] = useState<boolean>(false);
  const [showTablePicker, setShowTablePicker] = useState<boolean>(Boolean(posSelectedTable));

  useEffect(() => {
    if (posSelectedTable) {
      setShowTablePicker(true);
    } else if (orderType !== 'Dine-In') {
      setShowTablePicker(false);
    }
  }, [posSelectedTable, orderType]);
  const [hiddenBelowCount, setHiddenBelowCount] = useState<number>(0);
  const cartScrollRef = useRef<HTMLDivElement>(null);

  const waiterName = controlledWaiterName ?? localWaiterName;
  const waiterOptions = useMemo(() => {
    const unique = new Set<string>();
    for (const w of waiters) {
      const trimmed = w.trim();
      if (trimmed && trimmed.toLowerCase() !== 'counter staff') {
        unique.add(trimmed);
      }
    }
    return ['Counter Staff', ...Array.from(unique)];
  }, [waiters]);

  const customerName = controlledCustomerName ?? localCustomerName;
  const [inputDraft, setInputDraft] = useState<string>(customerName);
  const [isEditingCustomer, setIsEditingCustomer] = useState<boolean>(false);

  const displayedCustomerName = isEditingCustomer ? inputDraft : customerName;
  const customerTooltip = [
    customerName,
    controlledCustomerPhone,
    controlledCustomerAddress,
  ]
    .filter(Boolean)
    .join(' • ');

  const commitCustomerDraft = () => {
    setIsEditingCustomer(false);
    const trimmed = inputDraft.trim();
    setLocalCustomerName(trimmed);
    if (!trimmed) {
      onClearCustomer?.();
      return;
    }
    if (trimmed !== customerName.trim()) {
      onSelectCustomer?.({
        name: trimmed,
        phone: controlledCustomerPhone,
        address: controlledCustomerAddress,
      });
    }
  };

  const checkOverflow = () => {
    const el = cartScrollRef.current;
    if (!el || !bill || bill.items.length === 0) {
      setHiddenBelowCount(0);
      return;
    }
    const remainingPx = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (remainingPx <= 12) {
      setHiddenBelowCount(0);
      return;
    }
    const containerBottom = el.getBoundingClientRect().bottom;
    const itemEls = el.querySelectorAll<HTMLElement>('[data-cart-item="true"]');
    const rects = Array.from(itemEls).map((node) => {
      const r = node.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    });
    const hidden =
      rects.length > 0
        ? countHiddenCartItemsBelowFold(containerBottom, rects, 12)
        : 0;
    setHiddenBelowCount(hidden);
  };

  useEffect(() => {
    const rafId = window.requestAnimationFrame(checkOverflow);
    const el = cartScrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return () => window.cancelAnimationFrame(rafId);
    }
    const ro = new ResizeObserver(checkOverflow);
    ro.observe(el);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bill?.items.length, selectedLineKey, openNoteKey, orderType, showTablePicker]);

  const menuImageMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of allMenu) {
      if (m.image) map[m.id] = m.image;
    }
    return map;
  }, [allMenu]);

  const menuUrduMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of allMenu) {
      if (m.nameUrdu) map[m.id] = m.nameUrdu;
    }
    return map;
  }, [allMenu]);

  const itemCount = bill ? bill.items.reduce((s, i) => s + i.qty, 0) : 0;
  const displayOrderId = bill?.id || draftOrderNumber || 'DRAFT';
  const orderTimestamp = formatPktDateTime(bill?.createdAt ?? Date.now());

  const activeKey =
    selectedLineKey && bill?.items.some((i) => (i.lineKey ?? i.id) === selectedLineKey)
      ? selectedLineKey
      : bill?.items[0]
      ? bill.items[0].lineKey ?? bill.items[0].id
      : null;

  return (
    <aside
      aria-label="Current order cart"
      className="w-full lg:w-[340px] xl:w-[380px] shrink-0 bg-white dark:bg-[#14201B] border-t lg:border-t-0 lg:border-l border-[#DCE5DE] dark:border-[#25372E] shadow-[-8px_0_24px_-16px_rgba(16,58,45,0.16)] flex flex-col lg:h-[calc(100vh-4rem)] lg:sticky lg:top-16"
    >
      {/* 1. Order Header (compact) */}
      <div className="px-3 py-1.5 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E1E8E3] dark:border-[#25372E] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-[13px] font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums whitespace-nowrap leading-tight">
            Order #{displayOrderId}
          </h2>
          <span className="text-[10px] font-medium text-[#68736C] dark:text-[#9AA89F] tabular-nums leading-none">
            {orderTimestamp}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
            {onNewOrder && (
              <button
                type="button"
                onClick={onNewOrder}
                title="Start a fresh blank order"
                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#E6F1EB] border border-[#C5DDD1] text-[#176B52] hover:bg-[#176B52] hover:text-white text-[11px] font-semibold transition shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>New</span>
              </button>
            )}
            {onOpenHeldOrders && (
              <button
                type="button"
                onClick={onOpenHeldOrders}
                title="View held orders"
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold transition shrink-0 tabular-nums ${
                  heldCount > 0
                    ? 'bg-[#F7EFE1] border-[#C69749] text-[#8F6523] hover:bg-[#EFE2C8]'
                    : 'bg-white dark:bg-[#14201B] border-[#E3E8DF] dark:border-[#25372E] text-[#68736C] dark:text-[#9AA89F] hover:border-[#C69749]/60 hover:text-[#8F6523]'
                }`}
              >
                <PauseCircle className="w-3 h-3" />
                <span>Held ({heldCount})</span>
              </button>
            )}
          </div>
      </div>

      {/* 2. Order Type Segmented Row (Dine In | Take Away | Delivery) */}
      <div className="px-3 pt-1.5 shrink-0 space-y-1">
        <div className="p-0.5 rounded-[11px] bg-[#EFF3EF] dark:bg-[#0D1512] border border-[#E1E8E3] dark:border-[#25372E] flex items-center gap-0.5">
          {SEGMENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = orderType === opt.type;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (opt.type !== 'Dine-In') {
                    setShowTablePicker(false);
                  }
                  onOrderTypeChange(opt.type);
                }}
                className={`flex-1 min-h-[30px] py-1.5 px-2 rounded-[8px] text-[11px] whitespace-nowrap font-medium inline-flex items-center justify-center gap-1 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
                  active
                    ? 'bg-[#0F6B4E] text-white font-semibold shadow-[0_3px_10px_-3px_rgba(15,107,78,0.55)]'
                    : 'bg-transparent text-[#3D4E45] dark:text-[#C5D1C9] hover:bg-white/75 dark:hover:bg-[#1B2A23] hover:text-[#0F6B4E]'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Subtle optional Table assignment toggle */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-[#56665E] dark:text-[#9AA89F] hover:text-[#0F6B4E] transition select-none shrink-0">
            <input
              type="checkbox"
              checked={showTablePicker || Boolean(posSelectedTable)}
              onChange={(e) => {
                const checked = e.target.checked;
                setShowTablePicker(checked);
                if (!checked && posSelectedTable) {
                  onSelectTable('');
                }
              }}
              className="w-3.5 h-3.5 rounded border-[#CBD6CE] accent-[#0F6B4E]"
            />
            <span>Assign Table</span>
          </label>

          {(showTablePicker || Boolean(posSelectedTable)) && (
            <select
              aria-label="Select table"
              value={posSelectedTable || ''}
              onChange={(e) => onSelectTable(e.target.value)}
              className="flex-1 min-w-0 max-w-[170px] h-7 px-2 rounded-[8px] border border-[#C5DDD1] bg-[#E6F1EB] dark:bg-[#0D1512] text-[11px] font-semibold text-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30"
            >
              <option value="">Select Table...</option>
              {tables.length === 0 ? (
                <option value="" disabled>
                  No tables created yet
                </option>
              ) : (
                tables.map((tbl) => (
                  <option key={tbl} value={tbl}>
                    {tbl}
                  </option>
                ))
              )}
            </select>
          )}
        </div>
      </div>

      {/* 3. Waiter + Customer Row (compact) */}
      <div className="px-3 py-1.5 flex items-center gap-1.5 border-b border-[#E3E8DF] dark:border-[#25372E] shrink-0">
        <select
          aria-label="Select waiter"
          value={waiterOptions.includes(waiterName) ? waiterName : 'Counter Staff'}
          onChange={(e) => {
            const val = e.target.value;
            setLocalWaiterName(val);
            onWaiterChange?.(val);
          }}
          className="w-[34%] h-8 px-2 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#176B52]/25 focus:border-[#176B52]"
        >
          {waiterOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <div className="flex-1 min-w-0 flex items-stretch">
          <input
            type="text"
            value={displayedCustomerName}
            onFocus={() => {
              setInputDraft(customerName);
              setIsEditingCustomer(true);
            }}
            onChange={(e) => setInputDraft(e.target.value)}
            onBlur={commitCustomerDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitCustomerDraft();
                (e.target as HTMLInputElement).blur();
              } else if (e.key === 'Escape') {
                setIsEditingCustomer(false);
                setInputDraft(customerName);
                (e.target as HTMLInputElement).blur();
              }
            }}
            title={customerTooltip || 'Select Customer'}
            placeholder="Select Customer"
            aria-label="Select customer"
            className="flex-1 min-w-0 h-8 px-2 rounded-l-[9px] border border-r-0 border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs text-[#202C26] dark:text-[#F2F5F0] placeholder:text-[#A1AAA2] focus:outline-none focus:ring-2 focus:ring-[#176B52]/25 focus:border-[#176B52]"
          />
          <button
            type="button"
            title="Add or select customer"
            aria-label="Add customer"
            onClick={() => {
              setEditCustomerMode(false);
              setCustomerModalOpen(true);
            }}
            className="w-8 h-8 rounded-r-[9px] bg-[#176B52] hover:bg-[#125640] text-white flex items-center justify-center shrink-0 transition"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          title="Edit customer & delivery details"
          aria-label="Edit customer details"
          onClick={() => {
            setEditCustomerMode(true);
            setCustomerModalOpen(true);
          }}
          className="w-8 h-8 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#176B52] hover:border-[#C5DDD1] flex items-center justify-center shrink-0 transition"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Inline Delivery Phone & Address Bar */}
      {orderType === 'Delivery' && (
        <div className="px-3.5 py-2 border-b border-[#E3E8DF] dark:border-[#25372E] bg-[#FAF6EE] dark:bg-[#1A2118] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 text-[11px]">
            <p className="font-semibold text-[#202C26] dark:text-[#F2F5F0] truncate">
              {controlledCustomerPhone || 'No delivery phone set'}
            </p>
            <p className="text-[#68736C] dark:text-[#9AA89F] truncate">
              {controlledCustomerAddress || 'Tap Edit to add delivery address'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditCustomerMode(true);
              setCustomerModalOpen(true);
            }}
            className="px-2.5 h-7 rounded-[8px] border border-[#EAD3AC] bg-white dark:bg-[#0D1512] text-[10.5px] font-semibold text-[#B87D28] hover:border-[#C48A32] shrink-0 transition"
          >
            {controlledCustomerPhone || controlledCustomerAddress ? 'Edit' : 'Add'}
          </button>
        </div>
      )}

      {/* 4. Ordered Menus Header (compact) */}
      <div className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
        <h3 className="text-[12px] font-bold text-[#202C26] dark:text-[#F2F5F0]">
          Ordered Menus
        </h3>
        <div className="inline-flex items-center gap-1 text-[10.5px] text-[#68736C] dark:text-[#9AA89F]">
          <span>Total Menus :</span>
          <span className="min-w-[20px] h-4.5 px-1.5 rounded bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#E3E8DF] dark:border-[#25372E] text-[#202C26] dark:text-[#F2F5F0] text-[10.5px] font-bold tabular-nums inline-flex items-center justify-center">
            {itemCount}
          </span>
        </div>
      </div>

      {/* 5. Scrollable Compact Cart Rows (~48px each — fits 3–4 items on 1366x768) */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={cartScrollRef}
          onScroll={checkOverflow}
          className="px-3 pb-1.5 space-y-1 flex-1 min-h-0 overflow-y-auto"
        >
          {!bill || bill.items.length === 0 ? (
            <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center px-4 py-5 rounded-[12px] border border-dashed border-[#CBD8CF] dark:border-[#25372E] bg-gradient-to-b from-[#F5F9F6] to-[#F0F4F1]/60 dark:from-[#0D1512] dark:to-[#111C17]">
              <div className="w-9 h-9 rounded-[10px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#0F6B4E] flex items-center justify-center mb-2 shadow-sm">
                <UtensilsCrossed className="w-4 h-4" />
              </div>
              <p className="text-[12px] font-bold text-[#14231C] dark:text-[#F2F5F0]">
                No menus added yet
              </p>
              <p className="text-[10.5px] text-[#64736B] dark:text-[#9AA89F] mt-0.5 max-w-[210px]">
                {posSelectedTable
                  ? `Tap any dish card on the left to start ${posSelectedTable}.`
                  : 'Tap any dish card on the left to start this order.'}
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
              const urduName = menuUrduMap[line.id];
              const variationText = [line.selectedPortion, ...(line.selectedAddons || [])]
                .filter(Boolean)
                .join(' • ');

              return (
                <div
                  key={key}
                  data-cart-item="true"
                  onClick={() => setSelectedLineKey(key)}
                  className={`rounded-[10px] border px-2 py-1.5 transition cursor-pointer ${
                    isSelected
                      ? 'border-[#176B52] bg-[#F2F8F5] dark:bg-[#10201A] shadow-card'
                      : 'border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] hover:border-[#C5DDD1]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb}
                        alt={line.name}
                        width={32}
                        height={32}
                        loading="lazy"
                        decoding="async"
                        className="w-8 h-8 rounded-[7px] object-cover shrink-0 border border-[#E3E8DF]"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-[7px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center shrink-0">
                        <UtensilsCrossed className="w-3.5 h-3.5" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="text-[11.5px] font-bold text-[#202C26] dark:text-[#F2F5F0] line-clamp-1 leading-tight">
                        {line.name}
                        {urduName && (
                          <span
                            dir="rtl"
                            className="font-urdu text-[11px] font-normal text-[#4E6157] dark:text-[#9AA89F] mr-1"
                          >
                            {' '}· {urduName}
                          </span>
                        )}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 tabular-nums">
                        <span className="text-[11px] font-extrabold text-[#176B52]">
                          {formatMoney(lineTotal)}
                        </span>
                        {line.qty > 1 && (
                          <span className="text-[10px] text-[#68736C] dark:text-[#9AA89F]">
                            @ {Math.round(unitPrice).toLocaleString()}
                          </span>
                        )}
                        {variationText && (
                          <span className="text-[9.5px] text-[#68736C] dark:text-[#9AA89F] truncate">
                            · {variationText}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-0.5 bg-[#EDF1EA] dark:bg-[#1B2A23] rounded-full p-0.5">
                        <button
                          type="button"
                          onClick={() => onChangeQty(key, -1)}
                          aria-label={`Decrease quantity of ${line.name}`}
                          className="w-5 h-5 rounded-full bg-white dark:bg-[#14201B] border border-[#E3E8DF] dark:border-[#25372E] text-[#202C26] dark:text-[#F2F5F0] flex items-center justify-center hover:border-[#176B52] transition"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span className="min-w-[16px] text-center text-[11px] font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeQty(key, 1)}
                          aria-label={`Increase quantity of ${line.name}`}
                          className="w-5 h-5 rounded-full bg-white dark:bg-[#14201B] border border-[#E3E8DF] dark:border-[#25372E] text-[#202C26] dark:text-[#F2F5F0] flex items-center justify-center hover:border-[#176B52] transition"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setOpenNoteKey(noteOpen ? null : key)}
                        title={noteText ? `Note: ${noteText}` : 'Add kitchen note'}
                        aria-label={`Add note for ${line.name}`}
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition ${
                          noteText || noteOpen
                            ? 'border-[#EAD3AC] bg-[#FAF1E2] text-[#C48A32]'
                            : 'border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#202C26]'
                        }`}
                      >
                        <StickyNote className="w-2.5 h-2.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveLine(key, line.qty)}
                        aria-label={`Remove ${line.name}`}
                        className="w-5 h-5 rounded-full bg-[#EDF1EA] dark:bg-[#1B2A23] text-[#68736C] hover:bg-[#F9EAEA] hover:text-[#C45454] flex items-center justify-center transition"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>

                  {(noteOpen || noteText) && (
                    <div className="mt-1" onClick={(e) => e.stopPropagation()}>
                      {noteOpen ? (
                        <input
                          type="text"
                          value={noteText}
                          onChange={(e) =>
                            setItemNotes((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder="Kitchen note (e.g. less spicy)"
                          className="w-full h-6 px-2 rounded-[6px] border border-[#D2DAD0] bg-white text-[10.5px] text-[#202C26] focus:outline-none focus:ring-1 focus:ring-[#176B52]/30"
                        />
                      ) : (
                        <p className="text-[10px] text-[#C48A32] italic truncate">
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

        {hiddenBelowCount > 0 && (
          <div className="pointer-events-none absolute bottom-1 inset-x-0 flex justify-center">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#103A2D]/90 text-white text-[10px] font-semibold shadow-card tabular-nums">
              <ChevronDown className="w-3 h-3" />
              Scroll for {hiddenBelowCount} more
            </span>
          </div>
        )}
      </div>

      {/* 6. Pinned Payment Summary & Action Grid (compact) */}
      <div className="border-t border-[#D6E0D9] dark:border-[#25372E] px-3 py-2 bg-gradient-to-b from-[#F9FBF9] to-white dark:from-[#14201B] dark:to-[#111B16] space-y-1.5 shrink-0 shadow-[0_-6px_18px_-14px_rgba(16,58,45,0.18)]">
        <div className="space-y-1">
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[12px] font-medium text-[#2E3F37] dark:text-[#9AA89F]">
              <span>Sub Total</span>
              <span className="text-[12px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] tabular-nums">
                {formatMoney(summary.subtotal)}
              </span>
            </div>

            <div className="flex items-center justify-between text-[12px] font-medium text-[#2E3F37] dark:text-[#9AA89F] gap-2">
              <label
                htmlFor="pos-discount-input"
                className="inline-flex items-center gap-1"
              >
                <span>Discount</span>
                <input
                  id="pos-discount-input"
                  type="number"
                  min={0}
                  max={100}
                  value={discountPercent}
                  onChange={(e) =>
                    onDiscountChange(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                  }
                  aria-label="Discount percent"
                  className="w-10 h-5 px-1 rounded border border-[#CFDAD2] dark:border-[#25372E] bg-[#F1F3EE] dark:bg-[#0D1512] text-[10.5px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] text-center tabular-nums focus:outline-none focus:border-[#0F6B4E]"
                />
                <span className="text-[10.5px]">%</span>
              </label>
              <span className="text-[12px] font-bold text-[#B87D28] tabular-nums">
                {summary.discount > 0 ? `-${formatMoney(summary.discount)}` : formatMoney(0)}
              </span>
            </div>

            <div className="flex items-center justify-between text-[12px] font-medium text-[#2E3F37] dark:text-[#9AA89F]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyTax}
                  onChange={onToggleTax}
                  className="w-3.5 h-3.5 rounded border-[#CFDAD2] accent-[#0F6B4E]"
                />
                <span>Tax ({tenant.taxRate}%)</span>
              </label>
              <span className="text-[12px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] tabular-nums">
                {formatMoney(summary.tax)}
              </span>
            </div>

            {tenant.serviceChargeRate > 0 && (
              <div className="flex items-center justify-between text-[12px] font-medium text-[#2E3F37] dark:text-[#9AA89F]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyService}
                    onChange={onToggleService}
                    className="w-3.5 h-3.5 rounded border-[#CFDAD2] accent-[#0F6B4E]"
                  />
                  <span>Service ({tenant.serviceChargeRate}%)</span>
                </label>
                <span className="text-[12px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] tabular-nums">
                  {formatMoney(summary.serviceCharge)}
                </span>
              </div>
            )}

            <div className="pt-1 border-t border-[#CFDAD2] dark:border-[#25372E] flex items-center justify-between">
              <span className="text-[13.5px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0]">
                Amount to be Paid
              </span>
              <span className="text-[16px] font-extrabold text-[#0F6B4E] tabular-nums">
                {formatMoney(summary.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Primary Checkout Actions: Pay Later (Default) vs Collect Payment (Pay Now) */}
        <div className="space-y-1.5">
          {bill?.paymentStatus === 'paid' && (
            <div className="flex items-center justify-between px-2.5 py-1 rounded-[8px] bg-[#E7F3EC] dark:bg-[#173025] border border-[#BBDDC8] dark:border-[#24523E] text-[11px] font-bold text-[#1B6B46] dark:text-[#6EE7B7]">
              <span>Payment Status: PAID</span>
              {bill.paymentMethod && <span>{bill.paymentMethod}</span>}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!bill || summary.grandTotal <= 0}
              onClick={onSettle}
              className="w-full h-10 px-2.5 rounded-[11px] bg-[#0F6B4E] hover:bg-[#0B523B] active:scale-[0.99] text-white border border-transparent text-[12px] font-bold transition shadow-[0_6px_18px_-6px_rgba(15,107,78,0.55)] disabled:bg-[#E3E9E4] disabled:text-[#7A8A81] disabled:border-[#CFDAD2] disabled:cursor-not-allowed disabled:shadow-none focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35"
            >
              Place Order (Unpaid)
            </button>

            <button
              type="button"
              disabled={!bill || summary.grandTotal <= 0 || bill.paymentStatus === 'paid'}
              onClick={() => onCollectPayment?.()}
              className="w-full h-10 px-2.5 rounded-[11px] bg-[#14231C] hover:bg-[#1E3329] active:scale-[0.99] text-white border border-transparent text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition disabled:bg-[#E3E9E4] disabled:text-[#7A8A81] disabled:border-[#CFDAD2] disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#14231C]/30"
            >
              <Banknote className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {bill?.paymentStatus === 'paid' ? 'Paid' : 'Collect & Place'}
              </span>
            </button>
          </div>
        </div>

        {/* 4 Clear Secondary Actions (2x2 on narrow, 1 row on wider panels) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <button
            type="button"
            disabled={!bill}
            onClick={() => onPrintBill?.()}
            className="h-9 px-2 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[11px] font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] hover:bg-[#E6F1EB]/40 inline-flex items-center justify-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Print</span>
          </button>

          <button
            type="button"
            disabled={!bill || !enableSplitBill}
            onClick={onOpenSplitBill}
            className="h-9 px-2 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[11px] font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] hover:bg-[#E6F1EB]/40 inline-flex items-center justify-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            <Split className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Split Bill</span>
          </button>

          <button
            type="button"
            onClick={onHoldOrder}
            className="h-9 px-2 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[11px] font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] hover:bg-[#E6F1EB]/40 inline-flex items-center justify-center gap-1 transition"
          >
            <PauseCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Hold</span>
          </button>

          <button
            type="button"
            disabled={!bill}
            onClick={() => onCancelOrder?.()}
            className="h-9 px-2 rounded-[9px] border border-[#ECCACA]/80 dark:border-[#4B2A2A] bg-white dark:bg-[#14201B] text-[11px] font-semibold text-[#B94848] dark:text-[#E59898] hover:border-[#C45454] hover:bg-[#F9EAEA] dark:hover:bg-[#3A1F1F] inline-flex items-center justify-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Cancel</span>
          </button>
        </div>
      </div>

      <PosCustomerModal
        open={customerModalOpen}
        initialName={editCustomerMode ? customerName : ''}
        initialPhone={editCustomerMode ? controlledCustomerPhone || '' : ''}
        initialAddress={editCustomerMode ? controlledCustomerAddress || '' : ''}
        selectedCustomerName={customerName}
        customers={customers}
        onSelectCustomer={(customer, options) => {
          setLocalCustomerName(customer.name);
          onSelectCustomer?.(customer, options);
        }}
        onClose={() => setCustomerModalOpen(false)}
      />
    </aside>
  );
}
