'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Utensils,
  QrCode,
  Search,
  Plus,
  Minus,
  ShoppingBag,
  Clock,
  Flame,
  ChevronRight,
  X,
  ArrowRight,
  CheckCircle2,
  Store,
  SearchX,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders, AddToCartOptions } from '@/features/orders';
import { useMenu } from './MenuContext';
import { FALLBACK_DISH_IMAGE } from './constants';
import { MenuItem, MenuAddon, MenuPortion } from './types';

interface CustomerMenuViewProps {
  /** Tenant slug from the /m/[slug] route. When omitted the active tenant is used. */
  tenantSlug?: string;
  /** Decoded `?table=Table 05` query value. */
  initialTable?: string;
  /** Render the public white-label header (used on /m/[slug], hidden inside staff shell). */
  standalone?: boolean;
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'Order received',
  preparing: 'Being prepared',
  ready: 'Ready — on its way to you',
  completed: 'Served',
};

// ---------------------------------------------------------------------------
// Portion / add-on customizer (bottom sheet on mobile, dialog on desktop)
// ---------------------------------------------------------------------------
export interface CustomizerProps {
  item: MenuItem;
  onClose: () => void;
  /** Override what happens on confirm (defaults to adding to the customer cart). */
  onConfirm?: (item: MenuItem, options: AddToCartOptions) => void;
  confirmLabel?: string;
}

export function ItemCustomizer({ item, onClose, onConfirm, confirmLabel = 'Add to tray' }: CustomizerProps) {
  const { tenant, featureFlags, getItemPrice, formatMoney } = useTenant();
  const { addToCart } = useOrders();

  const portions = useMemo<MenuPortion[]>(
    () => (featureFlags.enable_portions ? item.portions ?? [] : []),
    [featureFlags.enable_portions, item.portions]
  );
  const addonOptions = useMemo<MenuAddon[]>(
    () => (featureFlags.enable_addons ? item.addons ?? [] : []),
    [featureFlags.enable_addons, item.addons]
  );

  const [portionIdx, setPortionIdx] = useState<number>(() => {
    if (portions.length === 0) return -1;
    const match = portions.findIndex((p) => p.pricePKR === item.pricePKR);
    return match >= 0 ? match : 0;
  });
  const [selectedAddons, setSelectedAddons] = useState<number[]>([]);
  const [qty, setQty] = useState<number>(1);

  const portion = portionIdx >= 0 ? portions[portionIdx] : undefined;
  const addons = selectedAddons.map((i) => addonOptions[i]).filter(Boolean);

  const unit = {
    pricePKR: (portion ? portion.pricePKR : item.pricePKR) + addons.reduce((s, a) => s + a.pricePKR, 0),
    priceAED: (portion ? portion.priceAED : item.priceAED) + addons.reduce((s, a) => s + a.priceAED, 0),
  };
  const unitPrice = getItemPrice(unit);
  const lineTotal = unitPrice * qty;

  const toggleAddon = (idx: number) =>
    setSelectedAddons((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));

  const handleAdd = () => {
    (onConfirm ?? addToCart)(item, { portion, addons, qty });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/55 flex items-end sm:items-center justify-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Customize ${item.name}`}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 flex items-start justify-between gap-3 border-b border-slate-100">
          <div className="min-w-0">
            <h3 className="font-extrabold text-base text-slate-900 leading-snug">{item.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {portions.length > 0 && (
            <div>
              <p className="text-xs font-extrabold text-slate-800 mb-2 uppercase tracking-wide">
                Choose portion
              </p>
              <div className="grid grid-cols-2 gap-2">
                {portions.map((p, idx) => {
                  const active = idx === portionIdx;
                  return (
                    <button
                      key={p.label}
                      onClick={() => setPortionIdx(idx)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        active ? 'text-white border-transparent shadow-sm' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                      style={active ? { backgroundColor: tenant.primary } : {}}
                      aria-pressed={active}
                    >
                      <span className="block text-xs font-extrabold">{p.label}</span>
                      <span className={`block text-xs mt-0.5 ${active ? 'text-white/80' : 'text-slate-500'}`}>
                        {formatMoney(getItemPrice(p))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {addonOptions.length > 0 && (
            <div>
              <p className="text-xs font-extrabold text-slate-800 mb-2 uppercase tracking-wide">
                Add-ons <span className="normal-case font-semibold text-slate-400">(optional)</span>
              </p>
              <div className="space-y-2">
                {addonOptions.map((a, idx) => {
                  const checked = selectedAddons.includes(idx);
                  return (
                    <button
                      key={a.label}
                      onClick={() => toggleAddon(idx)}
                      className={`w-full flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                        checked ? 'bg-slate-50' : 'bg-white hover:bg-slate-50 border-slate-200'
                      }`}
                      style={checked ? { borderColor: tenant.accent } : {}}
                      aria-pressed={checked}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            checked ? 'text-white border-transparent' : 'border-slate-300 bg-white'
                          }`}
                          style={checked ? { backgroundColor: tenant.accent } : {}}
                        >
                          {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </span>
                        <span className="text-xs font-bold text-slate-800 truncate">{a.label}</span>
                      </span>
                      <span className="text-xs font-extrabold text-slate-600 shrink-0">
                        + {formatMoney(getItemPrice(a))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 p-1">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-700"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-sm font-extrabold w-6 text-center">{qty}</span>
            <button
              onClick={() => setQty((q) => Math.min(50, q + 1))}
              aria-label="Increase quantity"
              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-700"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={handleAdd}
            className="flex-1 py-3 rounded-2xl text-white text-sm font-extrabold shadow-md flex items-center justify-between px-4 hover:opacity-95 active:scale-[0.99] transition"
            style={{ backgroundColor: tenant.accent }}
          >
            <span>{confirmLabel}</span>
            <span>{formatMoney(lineTotal)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main customer menu
// ---------------------------------------------------------------------------
export function CustomerMenuView({ tenantSlug, initialTable, standalone = false }: CustomerMenuViewProps) {
  const { tenants, tenant, featureFlags, setTenantBySlug, getItemPrice, formatMoney } = useTenant();
  const { menu, categories, tables } = useMenu();
  const {
    orders,
    cart,
    selectedTable,
    setSelectedTable,
    customerName,
    setCustomerName,
    kitchenNotes,
    setKitchenNotes,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateCartQty,
    cartTotals,
    handlePlaceCustomerOrder,
  } = useOrders();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

  const knownTenant = useMemo(
    () => (tenantSlug ? tenants.find((t) => t.slug === tenantSlug || t.id === tenantSlug) : undefined),
    [tenants, tenantSlug]
  );

  // (1) Load the restaurant dynamically by slug.
  useEffect(() => {
    if (knownTenant) setTenantBySlug(knownTenant.slug);
  }, [knownTenant, setTenantBySlug]);

  useEffect(() => {
    const queryTable =
      initialTable ||
      (typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('table') || undefined
        : undefined);
    if (queryTable && tables.includes(queryTable)) {
      setSelectedTable(queryTable);
    }
  }, [initialTable, tables, setSelectedTable]);

  const placedOrder = placedOrderId ? orders.find((o) => o.id === placedOrderId) ?? null : null;

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        q === '' ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.nameUrdu ? item.nameUrdu.includes(searchQuery.trim()) : false);
      return matchesCat && matchesQuery;
    });
  }, [menu, selectedCategory, searchQuery]);

  const hasOptions = (item: MenuItem) =>
    (featureFlags.enable_portions && (item.portions?.length ?? 0) > 0) ||
    (featureFlags.enable_addons && (item.addons?.length ?? 0) > 0);

  const handlePlace = () => {
    const id = handlePlaceCustomerOrder();
    if (id) setPlacedOrderId(id);
  };

  // --- Guard states (unknown / suspended / still switching tenant) ---------
  if (tenantSlug && !knownTenant) {
    return (
      <div className="max-w-md mx-auto text-center py-20 px-4">
        <Store className="w-12 h-12 mx-auto text-slate-300 mb-3" />
        <h2 className="text-lg font-extrabold text-slate-900">Restaurant not found</h2>
        <p className="text-sm text-slate-500 mt-1">
          We couldn&apos;t find a menu for &quot;{tenantSlug}&quot;. Please re-scan the QR code on your table.
        </p>
      </div>
    );
  }

  if (tenantSlug && knownTenant && tenant.id !== knownTenant.id) {
    return (
      <div className="max-w-md mx-auto text-center py-24 px-4" aria-busy="true">
        <div className="w-10 h-10 mx-auto rounded-full border-4 border-slate-200 border-t-slate-500 animate-spin" />
        <p className="text-sm text-slate-500 mt-4">Loading menu…</p>
      </div>
    );
  }

  if (!tenant.isActive) {
    return (
      <div className="max-w-md mx-auto text-center py-20 px-4">
        <Store className="w-12 h-12 mx-auto text-slate-300 mb-3" />
        <h2 className="text-lg font-extrabold text-slate-900">{tenant.name}</h2>
        <p className="text-sm text-slate-500 mt-1">Online ordering is temporarily unavailable. Please ask our staff.</p>
      </div>
    );
  }

  const urdu = featureFlags.dual_language_urdu;

  return (
    <div className="pb-32">
      {/* White-label public header (only on the public /m/[slug] route) */}
      {standalone && (
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-lg shadow-sm overflow-hidden shrink-0"
            style={{ backgroundColor: tenant.primary }}
          >
            {tenant.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tenant.logoUrl} alt={`${tenant.name} logo`} className="w-full h-full object-cover" />
            ) : (
              tenant.logoText
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-extrabold text-lg text-slate-900 leading-tight truncate">{tenant.name}</h1>
            <p className="text-xs text-slate-500 truncate">
              {tenant.tagline} • {tenant.city}
            </p>
          </div>
        </div>
      )}

      {/* Hero Table Banner */}
      <div
        className="rounded-3xl p-5 sm:p-6 text-white shadow-md mb-5 relative overflow-hidden"
        style={{ backgroundColor: tenant.primary }}
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold mb-2">
              <QrCode className="w-3.5 h-3.5" />
              <span>Instant Table Ordering • No App Download Required</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">Welcome to {tenant.name}</h2>
            <p className="text-xs sm:text-sm text-white/80 mt-1">
              Select your dishes below and send your order straight to our live kitchen.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3 self-start md:self-auto">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: tenant.accent }}
            >
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <label
                htmlFor="customer-table"
                className="block text-[10px] uppercase tracking-wider text-white/75 font-bold"
              >
                Ordering From
              </label>
              <select
                id="customer-table"
                value={selectedTable}
                onChange={(e) => setSelectedTable(e.target.value)}
                className="bg-transparent text-white font-extrabold text-sm focus:outline-none cursor-pointer"
              >
                {tables.map((tbl) => (
                  <option key={tbl} value={tbl} className="text-slate-900">
                    {tbl}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Search + Category pills */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search karahi, biryani, burgers, drinks..."
            aria-label="Search menu"
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:border-transparent shadow-sm"
            style={{ '--tw-ring-color': tenant.primary } as React.CSSProperties}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                  active
                    ? 'text-white border-transparent shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
                style={active ? { backgroundColor: tenant.primary } : {}}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Food grid */}
      {filteredMenu.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <SearchX className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold">No dishes match your search</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className="mt-2 text-xs font-extrabold underline"
            style={{ color: tenant.primary }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMenu.map((item) => {
            const customizable = hasOptions(item);
            const activePortions = featureFlags.enable_portions ? item.portions ?? [] : [];
            const prices = activePortions.length > 0 ? activePortions.map((p) => getItemPrice(p)) : [getItemPrice(item)];
            const minPrice = Math.min(...prices);
            const showFrom = activePortions.length > 1 && Math.max(...prices) !== minPrice;
            const simpleKey = `${item.id}||`;
            const simpleLine = cart.find((c) => (c.lineKey ?? c.id) === simpleKey);
            const inTrayQty = cart.filter((c) => c.id === item.id).reduce((s, c) => s + c.qty, 0);

            return (
              <div
                key={item.id}
                className={`bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col ${
                  !item.available ? 'opacity-65' : ''
                }`}
              >
                <div className="relative h-44 bg-slate-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_DISH_IMAGE;
                    }}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    {item.popular && (
                      <span
                        className="px-2.5 py-1 rounded-full text-[10px] font-extrabold text-white shadow-sm flex items-center gap-1"
                        style={{ backgroundColor: tenant.accent }}
                      >
                        <Flame className="w-3 h-3" /> Bestseller
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/95 text-slate-700 shadow-sm flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" /> {item.prepTime}
                    </span>
                  </div>
                  {!item.available && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                      <span className="bg-rose-600 text-white text-xs font-extrabold px-3.5 py-1.5 rounded-full uppercase tracking-wider">
                        Sold Out Today
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-semibold text-slate-400">{item.category}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        {item.spice}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-base text-slate-900 leading-snug">{item.name}</h3>
                    {urdu && item.nameUrdu && (
                      <p dir="rtl" className="font-urdu text-sm text-slate-600 mt-1 leading-loose">
                        {item.nameUrdu}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">{item.description}</p>
                    {customizable && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {activePortions.map((p) => (
                          <span
                            key={p.label}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600"
                          >
                            {p.label}
                          </span>
                        ))}
                        {featureFlags.enable_addons && (item.addons?.length ?? 0) > 0 && (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white"
                            style={{ backgroundColor: tenant.accent }}
                          >
                            + Add-ons
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        {showFrom ? 'From' : 'Price'}
                      </span>
                      <span className="text-base font-extrabold" style={{ color: tenant.primary }}>
                        {formatMoney(minPrice)}
                      </span>
                    </div>

                    {!item.available ? (
                      <button
                        disabled
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-400 cursor-not-allowed"
                      >
                        Unavailable
                      </button>
                    ) : customizable ? (
                      <div className="flex items-center gap-2">
                        {inTrayQty > 0 && (
                          <span className="text-[11px] font-extrabold text-slate-500">{inTrayQty} in tray</span>
                        )}
                        <button
                          onClick={() => setCustomizing(item)}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm hover:opacity-95 active:scale-95 transition"
                          style={{ backgroundColor: tenant.accent }}
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    ) : simpleLine ? (
                      <div
                        className="flex items-center gap-2 rounded-xl p-1 text-white shadow-sm"
                        style={{ backgroundColor: tenant.primary }}
                      >
                        <button
                          onClick={() => updateCartQty(simpleKey, -1)}
                          className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-extrabold w-5 text-center">{simpleLine.qty}</span>
                        <button
                          onClick={() => updateCartQty(simpleKey, 1)}
                          className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(item)}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm hover:opacity-95 active:scale-95 transition"
                        style={{ backgroundColor: tenant.accent }}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating cart bar */}
      {cartTotals.count > 0 && (
        <div className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-xl z-40">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full rounded-2xl p-3.5 text-white shadow-2xl flex items-center justify-between transition hover:scale-[1.01]"
            style={{ backgroundColor: tenant.primary }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm"
                style={{ backgroundColor: tenant.accent }}
              >
                {cartTotals.count}
              </div>
              <div className="text-left">
                <p className="text-xs font-extrabold">View Order Tray ({selectedTable})</p>
                <p className="text-[11px] text-white/75">
                  Incl. {tenant.taxRate}% tax
                  {tenant.serviceChargeRate > 0 ? ` + ${tenant.serviceChargeRate}% service` : ''} • Tap to review
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-extrabold">{formatMoney(cartTotals.total)}</span>
              <ChevronRight className="w-5 h-5" />
            </div>
          </button>
        </div>
      )}

      {/* Slide-over cart drawer */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end"
          onClick={() => setIsCartOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Your order"
        >
          <div
            className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="p-4 text-white flex items-center justify-between"
              style={{ backgroundColor: tenant.primary }}
            >
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5" />
                <div>
                  <h3 className="font-extrabold text-sm">Your Order ({selectedTable})</h3>
                  <p className="text-[11px] text-white/75">{tenant.name}</p>
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                aria-label="Close tray"
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 && (
                <p className="text-center text-sm text-slate-400 py-10">Your tray is empty.</p>
              )}
              {cart.map((line) => {
                const key = line.lineKey ?? line.id;
                const unit = getItemPrice(line);
                return (
                  <div key={key} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-extrabold text-slate-900">{line.name}</p>
                        {(line.selectedPortion || (line.selectedAddons && line.selectedAddons.length > 0)) && (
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
                                style={{ borderColor: tenant.accent }}
                              >
                                + {a}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-[11px] font-semibold text-slate-500 mt-1">
                          {formatMoney(unit)} × {line.qty}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-slate-900 shrink-0">
                        {formatMoney(unit * line.qty)}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-2 mt-2">
                      <button
                        onClick={() => updateCartQty(key, -1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold w-4 text-center">{line.qty}</span>
                      <button
                        onClick={() => updateCartQty(key, 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2 space-y-3">
                <div>
                  <label htmlFor="guest-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Your Name (Optional)
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Hamza Sheikh"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="kitchen-notes" className="block text-xs font-bold text-slate-700 mb-1">
                    Special Kitchen Instructions
                  </label>
                  <textarea
                    id="kitchen-notes"
                    rows={2}
                    value={kitchenNotes}
                    onChange={(e) => setKitchenNotes(e.target.value)}
                    placeholder="e.g., Less spicy, extra raita, serve drinks first..."
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex justify-between text-xs text-slate-600">
                <span>Subtotal</span>
                <span className="font-bold">{formatMoney(cartTotals.subtotal)}</span>
              </div>
              {tenant.serviceChargeRate > 0 && (
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Service Charge ({tenant.serviceChargeRate}%)</span>
                  <span className="font-bold">{formatMoney(cartTotals.serviceCharge)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-slate-600">
                <span>Tax ({tenant.taxRate}%)</span>
                <span className="font-bold">{formatMoney(cartTotals.tax)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Payable</span>
                <span>{formatMoney(cartTotals.total)}</span>
              </div>

              <button
                onClick={handlePlace}
                disabled={cart.length === 0}
                className="w-full py-3.5 rounded-2xl text-white font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: tenant.accent }}
              >
                <span>Place Order to Kitchen</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Portion / add-on picker */}
      {customizing && (
        <ItemCustomizer key={customizing.id} item={customizing} onClose={() => setCustomizing(null)} />
      )}

      {/* Order confirmation with live ticket status */}
      {placedOrder && (
        <div className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6 text-center">
            <div
              className="w-14 h-14 rounded-full mx-auto flex items-center justify-center text-white mb-3"
              style={{ backgroundColor: tenant.accent }}
            >
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-extrabold text-lg text-slate-900">Order sent to the kitchen!</h3>
            <p className="text-sm text-slate-500 mt-1">
              Ticket <span className="font-extrabold text-slate-800">{placedOrder.id}</span> • {placedOrder.table}
            </p>
            <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-[10px] uppercase font-bold text-slate-400">Live status</p>
              <p className="text-sm font-extrabold mt-0.5" style={{ color: tenant.primary }}>
                {STATUS_LABEL[placedOrder.status] ?? placedOrder.status}
              </p>
            </div>
            <button
              onClick={() => setPlacedOrderId(null)}
              className="mt-5 w-full py-3 rounded-2xl text-white font-extrabold text-sm"
              style={{ backgroundColor: tenant.primary }}
            >
              Back to menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
