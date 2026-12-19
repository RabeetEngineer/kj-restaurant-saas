'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  ShoppingBag,
  X,
  SearchX,
  Clock,
} from 'lucide-react';
import { FALLBACK_DISH_IMAGE } from '@/features/menu/constants';
import { MenuItem } from '@/features/menu/types';
import { StorefrontThemeProps } from './types';

export function QsrTheme({
  tenant,
  featureFlags,
  filteredMenu,
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  isTableQrMode,
  selectedTable,
  tables,
  onSelectTable,
  onlineOrderMode,
  onSelectOnlineOrderMode,
  cart,
  cartTotals,
  onOpenCart,
  onAddItem,
  onCustomizeItem,
  onUpdateItemQty,
  hasOptions,
  getItemPrice,
  formatDisplayPrice,
  standalone,
}: StorefrontThemeProps) {
  const [promoIdx, setPromoIdx] = useState(0);
  const urdu = featureFlags.dual_language_urdu;

  // Split filtered items into Popular Orders (2-col grid) & Quick Bites (horizontal compact cards)
  const { popularItems, quickBiteItems } = useMemo(() => {
    const pop = filteredMenu.filter((m) => m.popular);
    const rest = filteredMenu.filter((m) => !m.popular);
    if (pop.length === 0) {
      return {
        popularItems: filteredMenu.slice(0, 6),
        quickBiteItems: filteredMenu.slice(6),
      };
    }
    return {
      popularItems: pop,
      quickBiteItems: rest.length > 0 ? rest : pop.slice(0, 4),
    };
  }, [filteredMenu]);

  const getItemMinPrice = (item: MenuItem) => {
    const activePortions = featureFlags.enable_portions ? item.portions ?? [] : [];
    const prices =
      activePortions.length > 0
        ? activePortions.map((p) => getItemPrice(p))
        : [getItemPrice(item)];
    return Math.min(...prices);
  };

  const renderTactileControl = (item: MenuItem) => {
    const customizable = hasOptions(item);
    const simpleKey = `${item.id}||`;
    const simpleLine = cart.find((c) => (c.lineKey ?? c.id) === simpleKey);
    const totalItemQty = cart
      .filter((c) => c.id === item.id)
      .reduce((sum, c) => sum + c.qty, 0);

    if (!item.available) {
      return (
        <span className="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-400">
          Sold Out
        </span>
      );
    }

    if (totalItemQty > 0) {
      const targetLine =
        simpleLine || cart.find((c) => c.id === item.id);
      const targetKey = targetLine ? targetLine.lineKey ?? targetLine.id : simpleKey;

      return (
        <div
          className="inline-flex items-center gap-2.5 px-2.5 py-1 rounded-full text-white font-extrabold text-xs sm:text-sm shadow-sm transition-all"
          style={{ backgroundColor: '#059669' }}
        >
          <button
            type="button"
            onClick={() => onUpdateItemQty(targetKey, -1)}
            aria-label={`Decrease ${item.name} quantity`}
            className="w-5 h-5 rounded-full hover:bg-white/20 flex items-center justify-center transition"
          >
            <Minus className="w-3.5 h-3.5 stroke-[2.75]" />
          </button>
          <span className="min-w-[14px] text-center">{totalItemQty}</span>
          <button
            type="button"
            onClick={() =>
              customizable ? onCustomizeItem(item) : onUpdateItemQty(targetKey, 1)
            }
            aria-label={`Increase ${item.name} quantity`}
            className="w-5 h-5 rounded-full hover:bg-white/20 flex items-center justify-center transition"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onAddItem(item)}
        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold text-white shadow-sm hover:opacity-95 active:scale-95 transition"
        style={{ backgroundColor: '#059669' }}
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
        <span>Add</span>
      </button>
    );
  };

  const promos = tenant.promos && tenant.promos.length > 0 ? tenant.promos : [];
  const activePromo = promos.length > 0 ? promos[promoIdx % promos.length] : null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] rounded-3xl p-3 sm:p-6 pb-32 shadow-sm border border-slate-100">
      {/* Optional Brand Header on Standalone Storefront */}
      {standalone && (
        <div className="flex items-center justify-between gap-3 mb-3 px-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-extrabold text-sm shadow-sm overflow-hidden shrink-0"
              style={{ backgroundColor: '#059669' }}
            >
              {tenant.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tenant.logoUrl}
                  alt={tenant.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                tenant.logoText
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-base text-slate-900 truncate">
                {tenant.name}
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                {tenant.tagline} • {tenant.city}
              </p>
            </div>
          </div>

          {cartTotals.count > 0 && (
            <button
              type="button"
              onClick={onOpenCart}
              className="relative p-2.5 rounded-2xl bg-emerald-50 text-[#059669] border border-emerald-200"
              aria-label="Open order tray"
            >
              <ShoppingBag className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#059669] text-white text-[10px] font-extrabold flex items-center justify-center">
                {cartTotals.count}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Sticky Search Bar */}
      <div className="sticky top-2 z-30 bg-[#F8FAFC]/95 backdrop-blur-md pt-1 pb-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search burgers, pizzas, deals..."
            aria-label="Search menu"
            className="w-full pl-11 pr-10 py-3 bg-white border border-slate-200/90 rounded-full text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#059669] shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Conditional Mode Pill ('Delivery • Pickup' or 'Table 05 • Live Order') */}
        <div className="flex justify-center mt-2.5">
          {isTableQrMode ? (
            <div className="inline-flex items-center bg-slate-200/75 p-1 rounded-full border border-slate-200 shadow-inner text-xs font-extrabold">
              <span className="px-3.5 py-1 rounded-full bg-white text-slate-900 shadow-xs">
                Delivery • Pickup
              </span>
              <div className="px-3.5 py-1 text-slate-700 flex items-center gap-1">
                <select
                  aria-label="Select dining table"
                  value={selectedTable}
                  onChange={(e) => onSelectTable(e.target.value)}
                  className="bg-transparent font-extrabold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {tables.map((t) => (
                    <option key={t} value={t}>
                      {t} • Live Order
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="inline-flex items-center bg-slate-200/75 p-1 rounded-full border border-slate-200 shadow-inner text-xs font-extrabold">
              <button
                type="button"
                onClick={() => onSelectOnlineOrderMode('Delivery')}
                className={`px-4 py-1.5 rounded-full transition-all ${
                  onlineOrderMode === 'Delivery'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Delivery • Pickup
              </button>
              <button
                type="button"
                onClick={() =>
                  onSelectOnlineOrderMode(
                    onlineOrderMode === 'Delivery' ? 'Takeaway' : 'Delivery'
                  )
                }
                className={`px-3.5 py-1.5 rounded-full transition-all ${
                  onlineOrderMode === 'Takeaway'
                    ? 'bg-[#059669] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {onlineOrderMode === 'Delivery' ? 'Home Delivery Active' : 'Self Pickup Active'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tenant-Configured Promo Banner (hidden when none configured) */}
      {activePromo && (
      <div className="mt-2 mb-5">
        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar">
          <div
            onClick={() => setPromoIdx((i) => (i + 1) % promos.length)}
            className="flex-1 min-w-[88%] sm:min-w-0 rounded-3xl p-5 sm:p-6 text-white relative overflow-hidden shadow-md cursor-pointer select-none flex items-center justify-between gap-4"
            style={{
              background: `linear-gradient(135deg, ${activePromo.bgFrom || '#059669'} 0%, ${activePromo.bgTo || '#047857'} 100%)`,
            }}
          >
            <div className="relative z-10 max-w-[62%]">
              <p className="text-xs font-bold text-emerald-100 tracking-wide">
                {activePromo.tag}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight mt-1 whitespace-pre-line">
                {activePromo.title}
              </h2>
              <span className="inline-block mt-3 px-3 py-1 rounded-full text-[11px] sm:text-xs font-extrabold bg-[#A7F3D0] text-[#064E3B] shadow-xs">
                {activePromo.badge}
              </span>
            </div>

            {/* Illustrated Fast-Food Combo Graphic matching Image 1 */}
            <div className="relative z-10 shrink-0 w-28 h-24 sm:w-36 sm:h-28 flex items-center justify-center">
              <svg viewBox="0 0 160 130" className="w-full h-full drop-shadow-md">
                {/* Soda Cup Left */}
                <path d="M22 38 L26 20 L38 18" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" />
                <polygon points="14,45 42,45 38,112 18,112" fill="#EF4444" stroke="#1E293B" strokeWidth="2.5" />
                <rect x="15" y="64" width="25" height="22" fill="#FFFFFF" />
                <rect x="11" y="40" width="34" height="6" rx="3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
                {/* Soda Cup Right */}
                <path d="M126 34 L132 16 L144 14" stroke="#EF4444" strokeWidth="3" fill="none" strokeLinecap="round" />
                <polygon points="106,38 142,38 136,112 112,112" fill="#7C3AED" stroke="#1E293B" strokeWidth="2.5" />
                <rect x="103" y="33" width="42" height="6" rx="3" fill="#DDD6FE" stroke="#1E293B" strokeWidth="2" />
                {/* Chicken Drumsticks */}
                <circle cx="88" cy="24" r="13" fill="#D97706" stroke="#1E293B" strokeWidth="2" />
                <path d="M94 34 L102 46" stroke="#FEF3C7" strokeWidth="5" strokeLinecap="round" />
                {/* French Fries */}
                <rect x="44" y="54" width="6" height="28" rx="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.8" />
                <rect x="52" y="48" width="6" height="32" rx="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.8" />
                <rect x="60" y="52" width="6" height="28" rx="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.8" />
                <polygon points="40,70 72,70 68,112 44,112" fill="#F59E0B" stroke="#1E293B" strokeWidth="2" />
                {/* Burger Front */}
                <path d="M66 84 C66 66, 118 66, 118 84 Z" fill="#F59E0B" stroke="#1E293B" strokeWidth="2.5" />
                <path d="M63 87 Q75 93 92 87 Q108 93 121 87" stroke="#22C55E" strokeWidth="4" fill="none" strokeLinecap="round" />
                <polygon points="68,91 116,91 96,99 88,99" fill="#FACC15" />
                <rect x="65" y="92" width="54" height="8" rx="4" fill="#78350F" stroke="#1E293B" strokeWidth="2" />
                <rect x="67" y="101" width="50" height="10" rx="5" fill="#F59E0B" stroke="#1E293B" strokeWidth="2.5" />
              </svg>
            </div>
          </div>

          {/* Right peek accent card matching reference screenshot */}
          <div
            onClick={() => setPromoIdx((i) => (i + 1) % promos.length)}
            className="w-4 sm:w-6 shrink-0 rounded-l-3xl bg-[#059669] opacity-90 cursor-pointer"
            title="Next promo"
          />
        </div>

        {/* Pagination Dots */}
        <div className="flex items-center justify-center gap-1.5 mt-2.5">
          {promos.map((_, idx) => {
            const active = idx === promoIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setPromoIdx(idx)}
                aria-label={`Promo slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  active ? 'w-5 bg-[#0F172A]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            );
          })}
        </div>
      </div>
      )}

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-4">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              aria-pressed={active}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-all border ${
                active
                  ? 'bg-[#059669] text-white border-transparent shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filteredMenu.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-100">
          <SearchX className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-extrabold text-slate-800">No items match your search</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory('All');
            }}
            className="mt-2 text-xs font-extrabold text-[#059669] underline"
          >
            Reset search &amp; filters
          </button>
        </div>
      ) : (
        <>
          {/* Popular Orders — 2-Column Tactile Product Cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                Popular Orders
              </h2>
              <span className="text-xs font-bold text-[#059669]">
                {popularItems.length} items
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {popularItems.map((item) => {
                const minPrice = getItemMinPrice(item);
                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-3xl p-2.5 sm:p-3.5 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                      !item.available ? 'opacity-60' : ''
                    }`}
                  >
                    <div>
                      <div className="relative h-32 sm:h-44 rounded-2xl bg-slate-100 overflow-hidden mb-2.5">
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
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-slate-700 shadow-xs flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5 text-[#059669]" />
                          {item.prepTime}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-sm sm:text-base text-[#0F172A] leading-snug line-clamp-2">
                        {item.name}
                      </h3>
                      {urdu && item.nameUrdu && (
                        <p dir="rtl" className="font-urdu text-xs text-slate-500 mt-0.5">
                          {item.nameUrdu}
                        </p>
                      )}
                      <p className="text-[11px] sm:text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 flex items-center justify-between gap-1.5 flex-wrap">
                      <span className="text-sm sm:text-base font-extrabold text-[#0F172A]">
                        {formatDisplayPrice(minPrice)}
                      </span>
                      {renderTactileControl(item)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Bites — Horizontal / Compact Cards matching bottom of Image 1 */}
          {quickBiteItems.length > 0 && (
            <div className="mt-7">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight mb-3">
                Quick Bites
              </h2>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {quickBiteItems.map((item) => {
                  const minPrice = getItemMinPrice(item);
                  return (
                    <div
                      key={`qb-${item.id}`}
                      className="min-w-[260px] sm:min-w-[300px] bg-white rounded-3xl p-2.5 border border-slate-100 shadow-sm flex items-center gap-3"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_DISH_IMAGE;
                        }}
                        className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-slate-100"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-extrabold text-xs sm:text-sm text-[#0F172A] line-clamp-2 leading-snug">
                          {item.name}
                        </h3>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#0F172A]">
                            {formatDisplayPrice(minPrice)}
                          </span>
                          {renderTactileControl(item)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Floating Emerald Checkout Pill */}
      {cartTotals.count > 0 && (
        <div className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-md z-40">
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full py-4 px-6 rounded-full text-white font-extrabold text-sm sm:text-base shadow-[0_14px_30px_rgba(5,150,105,0.45)] flex items-center justify-center gap-2.5 hover:scale-[1.01] active:scale-[0.99] transition"
            style={{ backgroundColor: '#059669' }}
          >
            <span>
              Checkout Now • {formatDisplayPrice(cartTotals.total)}
            </span>
            <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      )}
    </div>
  );
}
