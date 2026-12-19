'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Bell,
  ShoppingCart,
  Users,
  Truck,
  Plus,
  Minus,
  ArrowRight,
  Star,
  X,
  SearchX,
} from 'lucide-react';
import { FALLBACK_DISH_IMAGE } from '@/features/menu/constants';
import { MenuItem } from '@/features/menu/types';
import { StorefrontThemeProps } from './types';

type QuickFilterTag = 'all' | 'spicy' | 'family' | 'bestsellers';

export function DesiSpotlightTheme({
  featureFlags,
  menu,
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
}: StorefrontThemeProps) {
  const [quickFilter, setQuickFilter] = useState<QuickFilterTag>('all');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const urdu = featureFlags.dual_language_urdu;

  // Apply quick filter pill on top of filteredMenu
  const displayMenu = useMemo(() => {
    if (quickFilter === 'all') return filteredMenu;
    if (quickFilter === 'spicy') {
      const matches = filteredMenu.filter((m) =>
        m.spice.toLowerCase().includes('spicy')
      );
      return matches.length > 0 ? matches : filteredMenu;
    }
    if (quickFilter === 'family') {
      const matches = filteredMenu.filter(
        (m) =>
          (m.portions && m.portions.length > 0) ||
          m.pricePKR >= 1200 ||
          m.name.toLowerCase().includes('platter') ||
          m.name.toLowerCase().includes('karahi')
      );
      return matches.length > 0 ? matches : filteredMenu;
    }
    if (quickFilter === 'bestsellers') {
      const matches = filteredMenu.filter((m) => m.popular);
      return matches.length > 0 ? matches : filteredMenu;
    }
    return filteredMenu;
  }, [filteredMenu, quickFilter]);

  const spotlightList = useMemo(() => {
    const popular = displayMenu.filter((m) => m.popular);
    return popular.length > 0 ? popular : displayMenu.length > 0 ? displayMenu : menu;
  }, [displayMenu, menu]);

  const activeSpotlight =
    spotlightList[spotlightIndex % Math.max(1, spotlightList.length)] || spotlightList[0];
  const nextSpotlight =
    spotlightList.length > 1
      ? spotlightList[(spotlightIndex + 1) % spotlightList.length]
      : null;

  const carouselItems = useMemo(() => {
    if (!activeSpotlight) return displayMenu;
    const others = displayMenu.filter((m) => m.id !== activeSpotlight.id);
    return others.length > 0 ? others : displayMenu;
  }, [displayMenu, activeSpotlight]);

  const getItemMinPrice = (item: MenuItem) => {
    const activePortions = featureFlags.enable_portions ? item.portions ?? [] : [];
    const prices =
      activePortions.length > 0
        ? activePortions.map((p) => getItemPrice(p))
        : [getItemPrice(item)];
    return Math.min(...prices);
  };

  const getItemQty = (item: MenuItem) =>
    cart.filter((c) => c.id === item.id).reduce((s, c) => s + c.qty, 0);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1E1B4B] rounded-3xl p-4 sm:p-6 pb-32 shadow-sm border border-slate-100">
      {/* Top Bar: Indigo Mode Pill + Notification Bell & Cart */}
      <div className="flex items-center justify-between gap-3 mb-4">
        {isTableQrMode ? (
          <div className="inline-flex items-center gap-2.5 p-1 pr-4 rounded-full bg-[#1E1B4B] text-white border-2 border-[#F59E0B]/70 shadow-sm">
            <span className="w-7 h-7 rounded-full bg-[#FED7AA] text-[#1E1B4B] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 stroke-[2.25]" />
            </span>
            <select
              aria-label="Select dining table"
              value={selectedTable}
              onChange={(e) => onSelectTable(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-extrabold text-white focus:outline-none cursor-pointer"
            >
              {tables.map((t) => (
                <option key={t} value={t} className="bg-[#1E1B4B] text-white">
                  {t} • Family Hall
                </option>
              ))}
            </select>
          </div>
        ) : (
          <button
            type="button"
            onClick={() =>
              onSelectOnlineOrderMode(
                onlineOrderMode === 'Delivery' ? 'Takeaway' : 'Delivery'
              )
            }
            className="inline-flex items-center gap-2.5 p-1 pr-4 rounded-full bg-[#1E1B4B] text-white border-2 border-[#F59E0B]/70 shadow-sm text-xs sm:text-sm font-extrabold"
          >
            <span className="w-7 h-7 rounded-full bg-[#FED7AA] text-[#1E1B4B] flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4 stroke-[2.25]" />
            </span>
            <span>
              {onlineOrderMode === 'Delivery'
                ? 'Online Delivery • Pickup'
                : 'Self Pickup • Online Mode'}
            </span>
          </button>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Notifications"
            className="relative p-2 rounded-full text-[#1E1B4B] hover:bg-slate-100 transition"
          >
            <Bell className="w-5 h-5 stroke-[2]" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E11D48]" />
          </button>
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open order plate"
            className="relative p-2 rounded-full text-[#1E1B4B] hover:bg-slate-100 transition"
          >
            <ShoppingCart className="w-5 h-5 stroke-[2]" />
            {cartTotals.count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E11D48] text-white text-[10px] font-extrabold flex items-center justify-center">
                {cartTotals.count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative mb-3.5">
        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search biryani, karahi, Desi specials..."
          aria-label="Search menu"
          className="w-full pl-11 pr-10 py-3 bg-[#F1F5F9] rounded-2xl text-xs sm:text-sm text-[#1E1B4B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E11D48]"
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

      {/* Quick Filter Pills ('Spicy', 'Family Deals', 'Bestsellers', + Categories) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-4">
        <button
          type="button"
          onClick={() =>
            setQuickFilter((f) => (f === 'spicy' ? 'all' : 'spicy'))
          }
          className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition shadow-xs ${
            quickFilter === 'spicy'
              ? 'bg-[#E11D48] text-white ring-2 ring-rose-300'
              : 'bg-[#E11D48] text-white opacity-90 hover:opacity-100'
          }`}
        >
          Spicy
        </button>

        <button
          type="button"
          onClick={() =>
            setQuickFilter((f) => (f === 'family' ? 'all' : 'family'))
          }
          className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition shadow-xs ${
            quickFilter === 'family'
              ? 'bg-[#1E1B4B] text-white ring-2 ring-indigo-300'
              : 'bg-[#1E1B4B] text-white opacity-95 hover:opacity-100'
          }`}
        >
          Family Deals
        </button>

        <button
          type="button"
          onClick={() =>
            setQuickFilter((f) => (f === 'bestsellers' ? 'all' : 'bestsellers'))
          }
          className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition shadow-xs ${
            quickFilter === 'bestsellers'
              ? 'bg-[#FED7AA] text-[#1E1B4B] ring-2 ring-amber-400'
              : 'bg-[#FED7AA] text-[#1E1B4B] hover:bg-amber-200'
          }`}
        >
          Bestsellers
        </button>

        {categories
          .filter((c) => c !== 'All')
          .map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setQuickFilter('all');
                  onSelectCategory(active ? 'All' : cat);
                }}
                className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                  active
                    ? 'bg-[#E11D48] text-white shadow-xs'
                    : 'bg-[#FDE68A]/70 text-[#1E1B4B] hover:bg-[#FED7AA]'
                }`}
              >
                {cat}
              </button>
            );
          })}
      </div>

      {displayMenu.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-3xl border border-slate-100">
          <SearchX className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-extrabold text-[#1E1B4B]">No Desi dishes match your filter</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory('All');
              setQuickFilter('all');
            }}
            className="mt-2 text-xs font-extrabold text-[#E11D48] underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Large Swipeable Center Dish Spotlight Card with '4.9 ★' Badge & Peek Card */}
          {activeSpotlight && (
            <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar mb-6">
              <div className="relative flex-1 min-w-[88%] sm:min-w-0 rounded-3xl overflow-hidden shadow-xl border border-slate-200/80 bg-[#1E1B4B]">
                <div
                  onClick={() =>
                    setSpotlightIndex((i) => (i + 1) % Math.max(1, spotlightList.length))
                  }
                  className="relative h-64 sm:h-80 w-full cursor-pointer overflow-hidden"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeSpotlight.image}
                    alt={activeSpotlight.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_DISH_IMAGE;
                    }}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />

                  {/* Top-Right '4.9 ★' Rating Badge */}
                  <div className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-xs font-extrabold flex items-center gap-1 shadow-md">
                    <span>4.9</span>
                    <Star className="w-3.5 h-3.5 fill-white text-white" />
                  </div>
                </div>

                {/* Deep Indigo Bottom Spotlight Banner */}
                <div className="p-4 sm:p-5 bg-gradient-to-t from-[#1E1B4B] via-[#1E1B4B]/95 to-[#1E1B4B]/85 flex items-end justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg sm:text-2xl font-extrabold text-white leading-tight">
                      {activeSpotlight.name}
                    </h2>
                    {urdu && activeSpotlight.nameUrdu && (
                      <p dir="rtl" className="font-urdu text-sm text-amber-200 mt-0.5">
                        {activeSpotlight.nameUrdu}
                      </p>
                    )}
                    <p className="text-xs sm:text-sm text-indigo-200/90 mt-1 line-clamp-1">
                      {activeSpotlight.description ||
                        'With 4 hot tandoori naans, salad & raita'}
                    </p>
                  </div>

                  {/* Coral Red Price Pill + Crisp White '+ Add' Pill */}
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="px-3.5 py-1 rounded-full bg-[#E11D48] text-white text-xs sm:text-sm font-extrabold shadow-sm">
                      {formatDisplayPrice(getItemMinPrice(activeSpotlight))}
                    </span>

                    {getItemQty(activeSpotlight) > 0 ? (
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-[#1E1B4B] font-extrabold text-xs sm:text-sm shadow-md">
                        <button
                          type="button"
                          onClick={() => {
                            const line = cart.find((c) => c.id === activeSpotlight.id);
                            if (line) onUpdateItemQty(line.lineKey ?? line.id, -1);
                          }}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5 stroke-[2.75]" />
                        </button>
                        <span>{getItemQty(activeSpotlight)}</span>
                        <button
                          type="button"
                          onClick={() =>
                            hasOptions(activeSpotlight)
                              ? onCustomizeItem(activeSpotlight)
                              : onAddItem(activeSpotlight)
                          }
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddItem(activeSpotlight)}
                        className="px-4 py-1.5 rounded-full bg-white hover:bg-slate-100 text-[#1E1B4B] text-xs sm:text-sm font-extrabold shadow-md active:scale-95 transition"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Next Spotlight Peek Card on Right (click to swipe) */}
              {nextSpotlight && (
                <div
                  onClick={() =>
                    setSpotlightIndex((i) => (i + 1) % spotlightList.length)
                  }
                  title={`Next: ${nextSpotlight.name}`}
                  className="w-6 sm:w-14 shrink-0 rounded-l-3xl overflow-hidden relative cursor-pointer opacity-90 hover:opacity-100 transition shadow-md"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={nextSpotlight.image}
                    alt={nextSpotlight.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_DISH_IMAGE;
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#1E1B4B]/40" />
                </div>
              )}
            </div>
          )}

          {/* Horizontal Add-ons & Family Side Dishes Carousel */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E1B4B] tracking-tight">
                Popular Family Add-ons
              </h3>
              {spotlightList.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSpotlightIndex((i) => (i + 1) % spotlightList.length)
                  }
                  className="text-xs font-extrabold text-[#E11D48] hover:underline"
                >
                  Next Spotlight →
                </button>
              )}
            </div>

            <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-2">
              {carouselItems.map((item) => {
                const minPrice = getItemMinPrice(item);
                const qty = getItemQty(item);
                return (
                  <div
                    key={item.id}
                    className={`w-36 sm:w-44 shrink-0 bg-white rounded-2xl p-2.5 border border-slate-200/85 shadow-sm flex flex-col justify-between ${
                      !item.available ? 'opacity-55' : ''
                    }`}
                  >
                    <div>
                      <div className="h-20 sm:h-24 w-full rounded-xl bg-slate-100 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_DISH_IMAGE;
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <h4 className="font-bold text-xs text-slate-800 mt-2 line-clamp-2 leading-snug">
                        {item.name}
                      </h4>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-[#1E1B4B]">
                        {formatDisplayPrice(minPrice)}
                      </span>
                      <button
                        type="button"
                        disabled={!item.available}
                        onClick={() => onAddItem(item)}
                        aria-label={`Add ${item.name}`}
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center font-extrabold text-xs transition ${
                          qty > 0
                            ? 'bg-[#E11D48] text-white border-[#E11D48]'
                            : 'bg-slate-50 hover:bg-[#E11D48] text-[#1E1B4B] hover:text-white border-slate-200'
                        }`}
                      >
                        {qty > 0 ? qty : <Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Complete Menu Grid below so all dishes remain easily accessible */}
          <div className="mt-7">
            <h3 className="text-base sm:text-lg font-extrabold text-[#1E1B4B] tracking-tight mb-3">
              All Desi Specialties ({displayMenu.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {displayMenu.map((item) => {
                const minPrice = getItemMinPrice(item);
                const qty = getItemQty(item);
                return (
                  <div
                    key={`all-${item.id}`}
                    className={`rounded-2xl bg-white border border-slate-200/80 p-3 flex items-center justify-between gap-3 shadow-xs ${
                      !item.available ? 'opacity-55' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_DISH_IMAGE;
                        }}
                        className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
                      />
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-xs sm:text-sm text-[#1E1B4B] truncate">
                          {item.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                          {item.description}
                        </p>
                        <span className="inline-block text-xs font-extrabold text-[#E11D48] mt-1">
                          {formatDisplayPrice(minPrice)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!item.available}
                      onClick={() => onAddItem(item)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition ${
                        !item.available
                          ? 'bg-slate-100 text-slate-400'
                          : qty > 0
                          ? 'bg-[#1E1B4B] text-white'
                          : 'bg-[#E11D48] text-white hover:opacity-95'
                      }`}
                    >
                      {!item.available ? 'Sold Out' : qty > 0 ? `${qty} Added` : '+ Add'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Full-Width Coral Red Bottom Checkout Dock */}
      {cartTotals.count > 0 && (
        <div className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-md z-40">
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full py-4 px-5 rounded-2xl bg-[#E11D48] hover:bg-rose-600 text-white shadow-[0_14px_30px_rgba(225,29,72,0.4)] flex items-center justify-between transition active:scale-[0.99]"
          >
            <span className="font-extrabold text-sm sm:text-base flex items-center gap-1.5">
              <span>
                View Plate ({cartTotals.count}) • {formatDisplayPrice(cartTotals.total)}
              </span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </span>
            <span className="text-xs sm:text-sm font-semibold text-rose-100">
              {cartTotals.count} {cartTotals.count === 1 ? 'Item' : 'Items'} Added
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
