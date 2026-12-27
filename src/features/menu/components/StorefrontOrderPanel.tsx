'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Package,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { FeatureFlags, TenantConfig } from '@/features/tenants';
import type { CartTotals, OrderItem, OrderStatus } from '@/features/orders';
import { formatOrderCode } from '@/features/orders/utils';
import type { MenuItem } from '../types';

export type StorefrontOrderMode = 'Dine-In' | 'Delivery' | 'Takeaway';

export interface CheckoutFieldErrors {
  name?: string;
  phone?: string;
  address?: string;
  table?: string;
}

export interface ConfirmedOrderSummary {
  orderCode: string;
  totalFormatted: string;
  orderType: string;
  table: string;
}

export interface StorefrontOrderPanelProps {
  tenant: TenantConfig;
  featureFlags: FeatureFlags;
  menu: MenuItem[];
  orderMode: StorefrontOrderMode;
  availableModes: StorefrontOrderMode[];
  onSelectOrderMode: (mode: StorefrontOrderMode) => void;
  diningTables: string[];
  selectedTable: string;
  onSelectTable: (table: string) => void;
  cart: OrderItem[];
  cartTotals: CartTotals;
  deliveryFee: number;
  payableTotal: number;
  onUpdateCartQty: (lineKey: string, delta: number) => void;
  customerName: string;
  onCustomerNameChange: (v: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (v: string) => void;
  deliveryAddress: string;
  onDeliveryAddressChange: (v: string) => void;
  kitchenNotes: string;
  onKitchenNotesChange: (v: string) => void;
  getItemPrice: (item: OrderItem) => number;
  formatDisplayPrice: (amount: number) => string;
  onPlaceOrder: () => void | Promise<void>;
  isSubmitting?: boolean;
  formError?: string | null;
  fieldErrors?: CheckoutFieldErrors;
  confirmedOrder?: ConfirmedOrderSummary | null;
  liveStatus?: OrderStatus | null;
  onReturnToMenu?: () => void;
  onClose?: () => void;
  className?: string;
}

const MODE_LABELS: Record<
  StorefrontOrderMode,
  { short: string; badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  'Dine-In': { short: 'Dine-In', badge: 'Table QR', icon: UtensilsCrossed },
  Delivery: { short: 'Delivery', badge: 'Home Delivery', icon: Truck },
  Takeaway: { short: 'Pickup', badge: 'Self Pickup', icon: Package },
};

export function StorefrontOrderPanel({
  tenant,
  featureFlags,
  menu,
  orderMode,
  availableModes,
  onSelectOrderMode,
  diningTables,
  selectedTable,
  onSelectTable,
  cart,
  cartTotals,
  deliveryFee,
  payableTotal,
  onUpdateCartQty,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  deliveryAddress,
  onDeliveryAddressChange,
  kitchenNotes,
  onKitchenNotesChange,
  getItemPrice,
  formatDisplayPrice,
  onPlaceOrder,
  isSubmitting = false,
  formError = null,
  fieldErrors,
  confirmedOrder = null,
  liveStatus = null,
  onReturnToMenu,
  onClose,
  className = '',
}: StorefrontOrderPanelProps) {
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  const menuLookup = useMemo(() => {
    const map = new Map<string, MenuItem>();
    for (const item of menu) {
      map.set(item.id, item);
    }
    return map;
  }, [menu]);

  const showUrdu = featureFlags.dual_language_urdu;
  const activeMeta = MODE_LABELS[orderMode];
  const isDineIn = orderMode === 'Dine-In';
  const isDelivery = orderMode === 'Delivery';

  return (
    <div
      className={`bg-white dark:bg-[#14201B] rounded-[16px] border border-[#DCE5DE] dark:border-[#25372E] shadow-card flex flex-col overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-[10px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#0F6B4E] flex items-center justify-center shrink-0">
            {confirmedOrder ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <ShoppingBag className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[14px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] leading-tight truncate">
                {confirmedOrder ? 'Order Confirmed' : 'Your Order'}
              </h2>
              {!confirmedOrder && cartTotals.count > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#0F6B4E] text-white text-[10.5px] font-extrabold tabular-nums inline-flex items-center justify-center">
                  {cartTotals.count}
                </span>
              )}
            </div>
            <p className="text-[11px] font-medium text-[#64736B] dark:text-[#9AA89F] truncate">
              {confirmedOrder
                ? tenant.name
                : isDineIn && selectedTable
                ? `${activeMeta.badge} · ${selectedTable}`
                : activeMeta.badge}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order panel"
            className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-[#64736B] hover:text-[#0E1F18] flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {confirmedOrder ? (() => {
        const activeStatus: OrderStatus = liveStatus || 'pending';
        const isConfirmedDelivery = confirmedOrder.orderType === 'Delivery';
        const isConfirmedTakeaway = confirmedOrder.orderType === 'Takeaway';
        const liveSteps: Array<{ status: OrderStatus; label: string }> = isConfirmedDelivery
          ? [
              { status: 'pending', label: 'Received' },
              { status: 'preparing', label: 'Preparing' },
              { status: 'ready', label: 'Ready' },
              { status: 'out_for_delivery', label: 'On Way' },
              { status: 'completed', label: 'Delivered' },
            ]
          : isConfirmedTakeaway
          ? [
              { status: 'pending', label: 'Received' },
              { status: 'preparing', label: 'Preparing' },
              { status: 'ready', label: 'Ready' },
              { status: 'completed', label: 'Picked Up' },
            ]
          : [
              { status: 'pending', label: 'Received' },
              { status: 'preparing', label: 'Preparing' },
              { status: 'ready', label: 'Ready' },
              { status: 'completed', label: 'Served' },
            ];
        const stepIdx = Math.max(
          0,
          liveSteps.findIndex((s) => s.status === activeStatus)
        );
        const statusHeadline =
          activeStatus === 'preparing'
            ? 'Preparing in Kitchen'
            : activeStatus === 'ready'
            ? isConfirmedDelivery
              ? 'Ready for Dispatch'
              : 'Ready for Pickup'
            : activeStatus === 'out_for_delivery'
            ? 'Out for Delivery'
            : activeStatus === 'completed'
            ? isConfirmedDelivery
              ? 'Delivered!'
              : isConfirmedTakeaway
              ? 'Picked Up!'
              : 'Served!'
            : 'Order Received';
        const statusCopy =
          activeStatus === 'preparing'
            ? 'Preparing — Your food is being cooked right now.'
            : activeStatus === 'ready'
            ? isConfirmedDelivery
              ? 'Ready for Dispatch — Packed and waiting for rider.'
              : 'Ready for Pickup — Please collect from counter.'
            : activeStatus === 'out_for_delivery'
            ? 'Out for Delivery — Your rider is on the way.'
            : activeStatus === 'completed'
            ? isConfirmedDelivery
              ? 'Delivered — Enjoy your meal!'
              : 'Enjoy your meal!'
            : 'Order Received — Sent to kitchen queue.';

        return (
          <div className="flex-1 flex flex-col items-center justify-center p-5 text-center space-y-4 bg-[#F6F9F6] dark:bg-[#0D1512] overflow-y-auto">
            <div className="w-14 h-14 rounded-full bg-[#E4F2EB] border border-[#B8D4C6] text-[#0F6B4E] flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#0E1F18] dark:text-[#F2F5F0]">
                {statusHeadline}
              </h3>
              <p className="text-xs text-[#42524A] dark:text-[#9AA89F] leading-relaxed">
                {statusCopy}
              </p>
            </div>

            {/* Compact Live Progress Steps */}
            <div
              className="w-full grid gap-1.5 pt-1"
              style={{ gridTemplateColumns: `repeat(${liveSteps.length}, minmax(0, 1fr))` }}
            >
              {liveSteps.map((step, idx) => {
                const done = idx <= stepIdx;
                return (
                  <div key={step.status} className="text-center">
                    <div
                      className={`h-1.5 rounded-full mb-1 transition-colors ${
                        done ? 'bg-[#0F6B4E]' : 'bg-[#DCE5DE] dark:bg-[#25372E]'
                      }`}
                    />
                    <span
                      className={`block text-[9.5px] font-bold leading-tight ${
                        done
                          ? 'text-[#0E1F18] dark:text-[#F2F5F0]'
                          : 'text-[#8E9B93]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="w-full rounded-[13px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] p-3.5 space-y-2 text-left shadow-card">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#64736B] dark:text-[#9AA89F]">Order Number</span>
                <span
                  title={`#${confirmedOrder.orderCode}`}
                  className="font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] tabular-nums"
                >
                  #{formatOrderCode(confirmedOrder.orderCode)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#64736B] dark:text-[#9AA89F]">Order Type</span>
                <span className="font-semibold text-[#0E1F18] dark:text-[#F2F5F0]">
                  {isConfirmedDelivery
                    ? 'Home Delivery'
                    : isConfirmedTakeaway
                    ? 'Self Pickup'
                    : confirmedOrder.table || confirmedOrder.orderType}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm pt-2 border-t border-[#E3EAE5] dark:border-[#25372E]">
                <span className="font-bold text-[#0E1F18] dark:text-[#F2F5F0]">Total Payable</span>
                <span className="font-extrabold text-[#0F6B4E] tabular-nums">
                  {confirmedOrder.totalFormatted}
                </span>
              </div>
            </div>

            {onReturnToMenu && (
              <button
                type="button"
                onClick={onReturnToMenu}
                className="w-full min-h-[44px] rounded-[11px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white font-bold text-sm shadow-card transition"
              >
                Start New Order
              </button>
            )}
          </div>
        );
      })() : (
        <>
          {/* Enabled Order Type Switcher */}
          {availableModes.length > 1 && (
            <div className="px-3.5 pt-2.5 shrink-0">
              <div
                className="p-0.5 rounded-[10px] bg-[#EDF1EA] dark:bg-[#0D1512] border border-[#E3EAE5] dark:border-[#25372E] grid gap-0.5"
                style={{
                  gridTemplateColumns: `repeat(${availableModes.length}, minmax(0, 1fr))`,
                }}
              >
                {availableModes.map((mode) => {
                  const meta = MODE_LABELS[mode];
                  const Icon = meta.icon;
                  const active = orderMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSelectOrderMode(mode)}
                      className={`min-h-[34px] px-2 rounded-[8px] text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition ${
                        active
                          ? 'bg-[#0F6B4E] text-white font-bold shadow-sm'
                          : 'text-[#42524A] dark:text-[#9AA89F] hover:text-[#0E1F18] hover:bg-white/60 dark:hover:bg-[#1B2A23]'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{meta.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Scrollable Items + Checkout Form */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            {cart.length === 0 ? (
              <div className="rounded-[13px] border border-dashed border-[#CBD8CF] dark:border-[#25372E] bg-[#F6F9F6] dark:bg-[#0D1512] py-8 px-4 text-center flex flex-col items-center justify-center">
                <div className="w-10 h-10 rounded-[12px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#0F6B4E] flex items-center justify-center mb-2">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0]">
                  Your order is empty
                </p>
                <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] mt-0.5 max-w-[200px]">
                  Tap + Add on any dish to build your order.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map((line) => {
                  const key = line.lineKey ?? line.id;
                  const unit = getItemPrice(line);
                  const menuItem = menuLookup.get(line.id);
                  const thumb = menuItem?.image && !failedThumbs[line.id] ? menuItem.image : '';
                  const urduName = showUrdu ? menuItem?.nameUrdu : undefined;

                  return (
                    <div
                      key={key}
                      className="rounded-[12px] bg-[#F8FAF8] dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] p-2.5 flex items-start gap-2.5"
                    >
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={line.name}
                          width={44}
                          height={44}
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setFailedThumbs((prev) => ({ ...prev, [line.id]: true }))
                          }
                          className="w-11 h-11 rounded-[9px] object-cover shrink-0 border border-[#DCE5DE] dark:border-[#25372E]"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-[9px] bg-[#E6F1EB] dark:bg-[#1B2A23] text-[#0F6B4E] flex items-center justify-center shrink-0">
                          <UtensilsCrossed className="w-4 h-4" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] leading-snug line-clamp-1">
                              {line.name}
                            </p>
                            {urduName && (
                              <p
                                dir="rtl"
                                className="font-urdu text-[13.5px] leading-[1.55] text-[#2D4238] dark:text-[#C7D4CC] text-right truncate"
                              >
                                {urduName}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(key, -line.qty)}
                            aria-label={`Remove ${line.name}`}
                            title="Remove item"
                            className="w-6 h-6 rounded-md text-[#64736B] hover:text-[#B94848] hover:bg-[#F9EAEA] flex items-center justify-center shrink-0 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {(line.selectedPortion ||
                          (line.selectedAddons && line.selectedAddons.length > 0)) && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {line.selectedPortion && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] text-[#42524A] dark:text-[#9AA89F]">
                                {line.selectedPortion}
                              </span>
                            )}
                            {line.selectedAddons?.map((a) => (
                              <span
                                key={a}
                                className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E6F1EB] dark:bg-[#173025] border border-[#C5DDD1] dark:border-[#24523E] text-[#0F6B4E] dark:text-[#6EE7B7]"
                              >
                                + {a}
                              </span>
                            ))}
                          </div>
                        )}

                        {line.note && (
                          <p className="text-[10.5px] text-[#8F6523] dark:text-[#E7C68E] italic mt-1 line-clamp-2">
                            Note: {line.note}
                          </p>
                        )}

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(key, -1)}
                              aria-label={`Decrease ${line.name}`}
                              className="w-6 h-6 rounded-full hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23] flex items-center justify-center text-[#0E1F18] dark:text-[#F2F5F0] transition"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="min-w-[18px] text-center text-[11.5px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] tabular-nums">
                              {line.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(key, 1)}
                              aria-label={`Increase ${line.name}`}
                              className="w-6 h-6 rounded-full bg-[#0F6B4E] hover:bg-[#0B523B] text-white flex items-center justify-center transition"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-xs font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] tabular-nums">
                            {formatDisplayPrice(unit * line.qty)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Customer / Table Form Fields */}
            <div className="pt-2 border-t border-[#E3EAE5] dark:border-[#25372E] space-y-2.5">
              {isDineIn && (
                <div>
                  <label
                    htmlFor="storefront-table-select"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] mb-1"
                  >
                    <UtensilsCrossed className="w-3 h-3 text-[#0F6B4E]" />
                    <span>Table # *</span>
                  </label>
                  <select
                    id="storefront-table-select"
                    value={selectedTable}
                    onChange={(e) => onSelectTable(e.target.value)}
                    aria-invalid={Boolean(fieldErrors?.table)}
                    className={`w-full h-9 px-3 text-xs font-semibold border rounded-[9px] bg-[#F6F9F6] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 ${
                      fieldErrors?.table
                        ? 'border-[#C45454] bg-[#FDF6F6]'
                        : 'border-[#CFDAD2] dark:border-[#25372E] focus:border-[#0F6B4E]'
                    }`}
                  >
                    <option value="">Select Table...</option>
                    {diningTables.map((tbl) => (
                      <option key={tbl} value={tbl}>
                        {tbl}
                      </option>
                    ))}
                  </select>
                  {fieldErrors?.table && (
                    <p role="alert" className="mt-1 text-[10.5px] font-medium text-[#B94848]">
                      {fieldErrors.table}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="storefront-guest-name"
                  className="flex items-center gap-1.5 text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] mb-1"
                >
                  <User className="w-3 h-3 text-[#64736B]" />
                  <span>{isDineIn ? 'Your Name (Optional)' : 'Full Name *'}</span>
                </label>
                <input
                  id="storefront-guest-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => onCustomerNameChange(e.target.value)}
                  placeholder="Enter your name"
                  aria-invalid={Boolean(fieldErrors?.name)}
                  className={`w-full h-9 px-3 text-xs border rounded-[9px] bg-[#F6F9F6] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] focus:outline-none focus:bg-white transition ${
                    fieldErrors?.name
                      ? 'border-[#C45454] bg-[#FDF6F6]'
                      : 'border-[#CFDAD2] dark:border-[#25372E] focus:border-[#0F6B4E]'
                  }`}
                />
                {fieldErrors?.name && (
                  <p role="alert" className="mt-1 text-[10.5px] font-medium text-[#B94848]">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {!isDineIn && (
                <div>
                  <label
                    htmlFor="storefront-guest-phone"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] mb-1"
                  >
                    <Phone className="w-3 h-3 text-[#64736B]" />
                    <span>Mobile / WhatsApp *</span>
                  </label>
                  <input
                    id="storefront-guest-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => onCustomerPhoneChange(e.target.value)}
                    placeholder="03xx-xxxxxxx"
                    aria-invalid={Boolean(fieldErrors?.phone)}
                    className={`w-full h-9 px-3 text-xs border rounded-[9px] bg-[#F6F9F6] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] tabular-nums focus:outline-none focus:bg-white transition ${
                      fieldErrors?.phone
                        ? 'border-[#C45454] bg-[#FDF6F6]'
                        : 'border-[#CFDAD2] dark:border-[#25372E] focus:border-[#0F6B4E]'
                    }`}
                  />
                  {fieldErrors?.phone && (
                    <p role="alert" className="mt-1 text-[10.5px] font-medium text-[#B94848]">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              )}

              {isDelivery && (
                <div>
                  <label
                    htmlFor="storefront-guest-address"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] mb-1"
                  >
                    <MapPin className="w-3 h-3 text-[#64736B]" />
                    <span>Delivery Address *</span>
                  </label>
                  <textarea
                    id="storefront-guest-address"
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => onDeliveryAddressChange(e.target.value)}
                    placeholder="House / Flat #, Street, Area / Landmark..."
                    aria-invalid={Boolean(fieldErrors?.address)}
                    className={`w-full px-3 py-2 text-xs border rounded-[9px] bg-[#F6F9F6] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] focus:outline-none focus:bg-white transition resize-none ${
                      fieldErrors?.address
                        ? 'border-[#C45454] bg-[#FDF6F6]'
                        : 'border-[#CFDAD2] dark:border-[#25372E] focus:border-[#0F6B4E]'
                    }`}
                  />
                  {fieldErrors?.address && (
                    <p role="alert" className="mt-1 text-[10.5px] font-medium text-[#B94848]">
                      {fieldErrors.address}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="storefront-order-notes"
                  className="block text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] mb-1"
                >
                  Order Notes
                </label>
                <textarea
                  id="storefront-order-notes"
                  rows={2}
                  value={kitchenNotes}
                  onChange={(e) => onKitchenNotesChange(e.target.value)}
                  placeholder="Optional instructions for the kitchen..."
                  className="w-full px-3 py-2 text-xs border border-[#CFDAD2] dark:border-[#25372E] rounded-[9px] bg-[#F6F9F6] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] focus:outline-none focus:border-[#0F6B4E] focus:bg-white transition resize-none"
                />
              </div>
            </div>
          </div>

          {/* Pinned Live Totals & Place Order CTA */}
          <div className="p-3.5 border-t border-[#DCE5DE] dark:border-[#25372E] bg-[#F4F8F5] dark:bg-[#0D1512] space-y-2 shrink-0 safe-bottom">
            <div className="space-y-1 text-xs tabular-nums">
              <div className="flex justify-between text-[#42524A] dark:text-[#9AA89F]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#0E1F18] dark:text-[#F2F5F0]">
                  {formatDisplayPrice(cartTotals.subtotal)}
                </span>
              </div>
              {tenant.serviceChargeRate > 0 && (
                <div className="flex justify-between text-[#42524A] dark:text-[#9AA89F]">
                  <span>Service Charge ({tenant.serviceChargeRate}%)</span>
                  <span className="font-semibold text-[#0E1F18] dark:text-[#F2F5F0]">
                    {formatDisplayPrice(cartTotals.serviceCharge)}
                  </span>
                </div>
              )}
              {tenant.taxRate > 0 && (
                <div className="flex justify-between text-[#42524A] dark:text-[#9AA89F]">
                  <span>Tax ({tenant.taxRate}%)</span>
                  <span className="font-semibold text-[#0E1F18] dark:text-[#F2F5F0]">
                    {formatDisplayPrice(cartTotals.tax)}
                  </span>
                </div>
              )}
              {isDelivery && deliveryFee > 0 && (
                <div className="flex justify-between text-[#42524A] dark:text-[#9AA89F]">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-[#0E1F18] dark:text-[#F2F5F0]">
                    {formatDisplayPrice(deliveryFee)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-baseline text-sm font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] pt-1.5 border-t border-[#CFDAD2] dark:border-[#25372E]">
                <span>Total</span>
                <span className="text-base text-[#0F6B4E]">
                  {formatDisplayPrice(payableTotal)}
                </span>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-[10px] bg-[#F9EAEA] border border-[#E5B8B8] px-3 py-2 text-[11px] font-medium text-[#9B2C2C] flex items-start gap-2"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B94848]" />
                <span className="break-words">{formError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => void onPlaceOrder()}
              disabled={cart.length === 0 || isSubmitting}
              className="w-full min-h-[44px] rounded-[11px] bg-[#0F6B4E] hover:bg-[#0B523B] active:scale-[0.99] text-white font-bold text-sm shadow-[0_6px_16px_-6px_rgba(15,107,78,0.55)] flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Placing Order…</span>
                </>
              ) : (
                <>
                  <span>
                    Place Order{cartTotals.count > 0 ? ` · ${formatDisplayPrice(payableTotal)}` : ''}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
