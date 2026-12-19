'use client';

import React from 'react';
import {
  ArrowRight,
  MapPin,
  Minus,
  Package,
  Phone,
  Plus,
  ShoppingBag,
  Truck,
  User,
  X,
} from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import { CartTotals, OrderItem } from '@/features/orders';

interface StorefrontCartDrawerProps {
  open: boolean;
  onClose: () => void;
  tenant: TenantConfig;
  isTableQrMode: boolean;
  selectedTable: string;
  onlineOrderMode: 'Delivery' | 'Takeaway';
  onSelectOnlineOrderMode: (mode: 'Delivery' | 'Takeaway') => void;
  cart: OrderItem[];
  cartTotals: CartTotals;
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
  onPlaceOrder: () => void;
}

export function StorefrontCartDrawer({
  open,
  onClose,
  tenant,
  isTableQrMode,
  selectedTable,
  onlineOrderMode,
  onSelectOnlineOrderMode,
  cart,
  cartTotals,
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
}: StorefrontCartDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-stretch sm:justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout Drawer"
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-none h-[90vh] sm:h-full shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="p-4 text-white flex items-center justify-between"
          style={{ backgroundColor: 'var(--storefront-header-bg, #0B2559)' }}
        >
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5" />
            <div>
              <h3 className="font-extrabold text-sm">
                {isTableQrMode
                  ? `Your Table Order (${selectedTable})`
                  : onlineOrderMode === 'Delivery'
                  ? 'Online Delivery Checkout'
                  : 'Online Pickup Checkout'}
              </h3>
              <p className="text-[11px] text-white/80">{tenant.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout drawer"
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!isTableQrMode && (
            <div className="p-1.5 rounded-2xl bg-slate-100 border border-slate-200 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onSelectOnlineOrderMode('Delivery')}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                  onlineOrderMode === 'Delivery'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Home Delivery</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectOnlineOrderMode('Takeaway')}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                  onlineOrderMode === 'Takeaway'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Self Pickup</span>
              </button>
            </div>
          )}

          {cart.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-10">
              Your order tray is empty.
            </p>
          )}

          {cart.map((line) => {
            const key = line.lineKey ?? line.id;
            const unit = getItemPrice(line);
            return (
              <div
                key={key}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-extrabold text-slate-900">{line.name}</p>
                    {(line.selectedPortion ||
                      (line.selectedAddons && line.selectedAddons.length > 0)) && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {line.selectedPortion && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                            {line.selectedPortion}
                          </span>
                        )}
                        {line.selectedAddons?.map((a) => (
                          <span
                            key={a}
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border text-slate-600"
                            style={{ borderColor: 'var(--storefront-cta-bg, #059669)' }}
                          >
                            + {a}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-[11px] font-semibold text-slate-500 mt-1 tabular-nums">
                      {formatDisplayPrice(unit)} × {line.qty}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-slate-900 shrink-0 tabular-nums">
                    {formatDisplayPrice(unit * line.qty)}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => onUpdateCartQty(key, -1)}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-extrabold w-5 text-center tabular-nums">
                    {line.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateCartQty(key, 1)}
                    aria-label="Increase quantity"
                    className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="pt-2 space-y-3">
            <div>
              <label
                htmlFor="guest-name"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
              >
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {isTableQrMode ? 'Your Name (Optional)' : 'Customer Full Name *'}
                </span>
              </label>
              <input
                id="guest-name"
                type="text"
                value={customerName}
                onChange={(e) => onCustomerNameChange(e.target.value)}
                placeholder="e.g., Hamza Sheikh"
                className="w-full px-3.5 min-h-[44px] text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
              />
            </div>

            {!isTableQrMode && (
              <>
                <div>
                  <label
                    htmlFor="guest-phone"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>Mobile / WhatsApp Number *</span>
                  </label>
                  <input
                    id="guest-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => onCustomerPhoneChange(e.target.value)}
                    placeholder="e.g., 0300-1234567"
                    className="w-full px-3.5 min-h-[44px] text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                  />
                </div>

                {onlineOrderMode === 'Delivery' && (
                  <div>
                    <label
                      htmlFor="guest-address"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                    >
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>Complete Delivery Address *</span>
                    </label>
                    <textarea
                      id="guest-address"
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => onDeliveryAddressChange(e.target.value)}
                      placeholder="House / Flat #, Street, Block, Sector / Landmark..."
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label
                htmlFor="kitchen-notes"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Special Kitchen Instructions
              </label>
              <textarea
                id="kitchen-notes"
                rows={2}
                value={kitchenNotes}
                onChange={(e) => onKitchenNotesChange(e.target.value)}
                placeholder="e.g., Less spicy, extra raita, serve drinks first..."
                className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
              />
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2.5 safe-bottom">
          <div className="flex justify-between text-xs text-slate-600 tabular-nums">
            <span>Subtotal</span>
            <span className="font-bold">{formatDisplayPrice(cartTotals.subtotal)}</span>
          </div>
          {tenant.serviceChargeRate > 0 && (
            <div className="flex justify-between text-xs text-slate-600 tabular-nums">
              <span>Service Charge ({tenant.serviceChargeRate}%)</span>
              <span className="font-bold">
                {formatDisplayPrice(cartTotals.serviceCharge)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-xs text-slate-600 tabular-nums">
            <span>Tax ({tenant.taxRate}%)</span>
            <span className="font-bold">{formatDisplayPrice(cartTotals.tax)}</span>
          </div>
          <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200 tabular-nums">
            <span>Total Payable</span>
            <span>{formatDisplayPrice(cartTotals.total)}</span>
          </div>

          <button
            type="button"
            onClick={onPlaceOrder}
            disabled={cart.length === 0}
            className="w-full min-h-[48px] rounded-2xl font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--storefront-cta-bg, #059669)',
              color: 'var(--storefront-cta-fg, #FFFFFF)',
            }}
          >
            <span>
              {isTableQrMode
                ? `Send Order to Kitchen (${selectedTable})`
                : onlineOrderMode === 'Delivery'
                ? 'Confirm Online Delivery Order'
                : 'Confirm Online Pickup Order'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
