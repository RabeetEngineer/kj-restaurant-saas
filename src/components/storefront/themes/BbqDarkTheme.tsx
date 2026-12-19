'use client';

import React, { useMemo } from 'react';
import {
  Search,
  Bell,
  Plus,
  Minus,
  ShoppingBag,
  Flame,
  X,
  SearchX,
} from 'lucide-react';
import { FALLBACK_DISH_IMAGE } from '@/features/menu/constants';
import { MenuItem } from '@/features/menu/types';
import { StorefrontThemeProps } from './types';

function StoryCategoryIcon({ label, active }: { label: string; active: boolean }) {
  const lower = label.toLowerCase();
  const strokeColor = active ? '#F59E0B' : '#EA580C';

  // Steak / Beef / Burgers icon
  if (lower.includes('steak') || lower.includes('burger') || lower.includes('fast')) {
    return (
      <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" stroke={strokeColor} strokeWidth="2">
        <path
          d="M12 20 C12 12, 28 10, 35 16 C40 21, 38 31, 29 34 C20 37, 12 31, 12 20 Z"
          strokeLinecap="round"
        />
        <path d="M12 24 C12 33, 20 39, 29 37 C37 35, 39 27, 38 22" strokeLinecap="round" />
        <circle cx="22" cy="21" r="3.5" />
        <path d="M28 18 L32 23 M26 25 L31 28" strokeLinecap="round" />
      </svg>
    );
  }

  // Mocktails / Beverages / Drinks icon
  if (lower.includes('mocktail') || lower.includes('beverage') || lower.includes('drink')) {
    return (
      <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" stroke={strokeColor} strokeWidth="2">
        <path d="M16 14 H34 L31 27 C30 31, 20 31, 19 27 Z" strokeLinejoin="round" />
        <path d="M25 30 V39 M19 39 H31" strokeLinecap="round" />
        <circle cx="16" cy="14" r="3.5" />
        <path d="M28 14 L32 8" strokeLinecap="round" />
      </svg>
    );
  }

  // Desserts / Rice / Sweet icon
  if (lower.includes('dessert') || lower.includes('sweet') || lower.includes('rice') || lower.includes('biryani')) {
    return (
      <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" stroke={strokeColor} strokeWidth="2">
        <path d="M14 24 L26 15 L36 22 V34 H14 Z" strokeLinejoin="round" />
        <path d="M14 28 H36 M14 34 H36" strokeLinecap="round" />
        <circle cx="25" cy="13" r="2.5" />
      </svg>
    );
  }

  // Default Platter / Karahi / BBQ Grill icon
  return (
    <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" stroke={strokeColor} strokeWidth="2">
      <circle cx="24" cy="24" r="11" />
      <circle cx="24" cy="24" r="7.5" strokeDasharray="3 2" />
      <path d="M10 21 C8 23, 8 25, 10 27 M38 21 C40 23, 40 25, 38 27" strokeLinecap="round" />
      <path d="M20 21 L28 27 M28 21 L20 27" strokeLinecap="round" />
    </svg>
  );
}

export function BbqDarkTheme({
  tenant,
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
  const urdu = featureFlags.dual_language_urdu;

  // Story-style categories combining sleek display labels with real category filters
  const storyItems = useMemo(() => {
    const realCats = categories.filter((c) => c !== 'All');
    const displayMap: Array<{ key: string; label: string }> = [
      { key: 'All', label: 'Platters' },
      ...realCats.map((cat) => {
        if (cat.toLowerCase().includes('burger')) return { key: cat, label: 'Steaks & Grill' };
        if (cat.toLowerCase().includes('karahi')) return { key: cat, label: 'Charcoal BBQ' };
        if (cat.toLowerCase().includes('rice')) return { key: cat, label: 'Pulao & Rice' };
        if (cat.toLowerCase().includes('beverage')) return { key: cat, label: 'Mocktails' };
        return { key: cat, label: cat.split(' ')[0] };
      }),
    ];
    return displayMap;
  }, [categories]);

  // Spotlight "Chef's Fire Pick" dish (first popular item or first available item)
  const spotlightItem = useMemo(
    () =>
      filteredMenu.find((m) => m.popular && m.available) ||
      filteredMenu[0] ||
      menu[0],
    [filteredMenu, menu]
  );

  const listItems = useMemo(() => {
    if (!spotlightItem) return filteredMenu;
    const rest = filteredMenu.filter((m) => m.id !== spotlightItem.id);
    return rest.length > 0 ? rest : filteredMenu;
  }, [filteredMenu, spotlightItem]);

  const getItemMinPrice = (item: MenuItem) => {
    const activePortions = featureFlags.enable_portions ? item.portions ?? [] : [];
    const prices =
      activePortions.length > 0
        ? activePortions.map((p) => getItemPrice(p))
        : [getItemPrice(item)];
    return Math.min(...prices);
  };

  const renderAmberButton = (item: MenuItem, size: 'md' | 'lg' = 'md') => {
    const customizable = hasOptions(item);
    const simpleKey = `${item.id}||`;
    const simpleLine = cart.find((c) => (c.lineKey ?? c.id) === simpleKey);
    const totalItemQty = cart
      .filter((c) => c.id === item.id)
      .reduce((sum, c) => sum + c.qty, 0);

    if (!item.available) {
      return (
        <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-zinc-800 text-zinc-500">
          Sold Out
        </span>
      );
    }

    if (totalItemQty > 0) {
      const targetLine = simpleLine || cart.find((c) => c.id === item.id);
      const targetKey = targetLine ? targetLine.lineKey ?? targetLine.id : simpleKey;

      return (
        <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#F59E0B] text-zinc-950 font-extrabold text-xs shadow-[0_0_15px_rgba(245,158,11,0.35)]">
          <button
            type="button"
            onClick={() => onUpdateItemQty(targetKey, -1)}
            aria-label={`Decrease ${item.name}`}
            className="w-5 h-5 rounded-lg hover:bg-black/15 flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5 stroke-[2.75]" />
          </button>
          <span className="min-w-[14px] text-center">{totalItemQty}</span>
          <button
            type="button"
            onClick={() =>
              customizable ? onCustomizeItem(item) : onUpdateItemQty(targetKey, 1)
            }
            aria-label={`Increase ${item.name}`}
            className="w-5 h-5 rounded-lg hover:bg-black/15 flex items-center justify-center"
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
        className={`inline-flex items-center justify-center gap-1 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-zinc-950 font-extrabold transition active:scale-95 shadow-[0_0_16px_rgba(245,158,11,0.3)] ${
          size === 'lg' ? 'px-4 py-2 text-xs sm:text-sm' : 'px-3.5 py-1.5 text-xs'
        }`}
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
        <span>Add</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-white rounded-3xl p-4 sm:p-6 pb-32 shadow-2xl border border-zinc-800/80">
      {/* Top Bar: Glowing Mode Badge + Dark Search + Bell/Cart */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 mb-6">
        {isTableQrMode ? (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#18181B] border border-[#F59E0B]/70 shadow-[0_0_20px_rgba(245,158,11,0.28)] shrink-0">
            <Flame className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
            <select
              aria-label="Select dining table"
              value={selectedTable}
              onChange={(e) => onSelectTable(e.target.value)}
              className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer"
            >
              {tables.map((t) => (
                <option key={t} value={t} className="bg-zinc-900 text-white">
                  {t} • Live BBQ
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
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#18181B] border border-[#F59E0B]/70 shadow-[0_0_20px_rgba(245,158,11,0.28)] text-xs font-extrabold shrink-0"
          >
            <Flame className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
            <span className="text-white">
              {onlineOrderMode === 'Delivery' ? 'Delivery' : 'Pickup'}
            </span>
            <span className="text-[#F59E0B]">• Live BBQ</span>
          </button>
        )}

        {/* Search Input */}
        <div className="relative flex-1 min-w-[160px]">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search menu..."
            aria-label="Search menu"
            className="w-full pl-9 pr-8 py-2 rounded-full bg-[#18181B] border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]/70"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Notification / Tray Button */}
        <button
          type="button"
          onClick={onOpenCart}
          aria-label="Open order tray"
          className="relative p-2.5 rounded-full bg-[#18181B] border border-zinc-800 hover:border-[#F59E0B]/60 text-zinc-300 transition shrink-0"
        >
          <Bell className="w-4 h-4" />
          {cartTotals.count > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#F59E0B] text-zinc-950 text-[10px] font-extrabold flex items-center justify-center">
              {cartTotals.count}
            </span>
          )}
        </button>
      </div>

      {/* Horizontal Circular Story-Style Category Icons with Active Glow Ring */}
      <div className="flex items-center justify-start sm:justify-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar py-2 mb-6">
        {storyItems.map((story) => {
          const active = selectedCategory === story.key;
          return (
            <button
              key={story.key}
              type="button"
              onClick={() => onSelectCategory(story.key)}
              aria-pressed={active}
              className="flex flex-col items-center gap-2 shrink-0 group focus:outline-none"
            >
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center transition-all p-1 ${
                  active
                    ? 'bg-gradient-to-b from-amber-500/25 to-zinc-900 border-2 border-[#F59E0B] shadow-[0_0_24px_rgba(245,158,11,0.55)] scale-105'
                    : 'bg-[#141418] border border-amber-700/40 hover:border-amber-500/70'
                }`}
              >
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center border ${
                    active ? 'border-amber-400/50 bg-[#18181B]' : 'border-zinc-800 bg-[#121215]'
                  }`}
                >
                  <StoryCategoryIcon label={story.label} active={active} />
                </div>
              </div>
              <span
                className={`text-xs tracking-wide transition ${
                  active ? 'font-extrabold text-white' : 'font-semibold text-zinc-400 group-hover:text-zinc-200'
                }`}
              >
                {story.label}
              </span>
            </button>
          );
        })}
      </div>

      {filteredMenu.length === 0 ? (
        <div className="text-center py-16 bg-[#141418] rounded-3xl border border-zinc-800">
          <SearchX className="w-10 h-10 mx-auto text-zinc-600 mb-2" />
          <p className="text-sm font-extrabold text-zinc-200">No smoky dishes match your search</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory('All');
            }}
            className="mt-2 text-xs font-extrabold text-[#F59E0B] underline"
          >
            Show all grill specials
          </button>
        </div>
      ) : (
        <>
          {/* Full-Width "Chef's Fire Pick" Spotlight Card */}
          {spotlightItem && (
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-b from-[#18181C] to-[#101013] border border-zinc-800/90 shadow-2xl mb-5">
              <div className="relative h-52 sm:h-64 w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={spotlightItem.image}
                  alt={spotlightItem.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_DISH_IMAGE;
                  }}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#101013] via-[#101013]/45 to-transparent" />

                {/* Chef's Fire Pick Badge */}
                <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/80 backdrop-blur-md border border-[#F59E0B]/50 text-[#FCD34D] text-xs font-extrabold shadow-md">
                  <Flame className="w-3.5 h-3.5 text-[#F59E0B] fill-[#F59E0B]" />
                  <span>Chef&apos;s Fire Pick</span>
                </div>
              </div>

              <div className="p-4 sm:p-5 -mt-12 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                    {spotlightItem.name}
                  </h2>
                  {urdu && spotlightItem.nameUrdu && (
                    <p dir="rtl" className="font-urdu text-sm text-amber-300/90 mt-0.5">
                      {spotlightItem.nameUrdu}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 line-clamp-1">
                    {spotlightItem.description || 'Slow-grilled over open coals'}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span className="text-base sm:text-lg font-extrabold text-[#F59E0B]">
                    {formatDisplayPrice(getItemMinPrice(spotlightItem))}
                  </span>
                  {renderAmberButton(spotlightItem, 'lg')}
                </div>
              </div>
            </div>
          )}

          {/* Dark Glassmorphic Menu List Rows */}
          <div className="space-y-3">
            {listItems.map((item) => {
              const minPrice = getItemMinPrice(item);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl bg-[#141418]/90 backdrop-blur-md border border-zinc-800/90 p-3 sm:p-3.5 flex items-center justify-between gap-3 shadow-lg hover:border-zinc-700 transition ${
                    !item.available ? 'opacity-55' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_DISH_IMAGE;
                      }}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 bg-zinc-900 border border-zinc-800"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-sm sm:text-base text-white truncate">
                        {item.name}
                      </h3>
                      {urdu && item.nameUrdu && (
                        <p dir="rtl" className="font-urdu text-xs text-amber-300/80">
                          {item.nameUrdu}
                        </p>
                      )}
                      <p className="text-xs text-zinc-400 line-clamp-1 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 sm:gap-3 pl-3 border-l border-zinc-800/90 shrink-0">
                    <span className="text-xs sm:text-sm font-extrabold text-[#F59E0B] whitespace-nowrap">
                      {formatDisplayPrice(minPrice)}
                    </span>
                    {renderAmberButton(item, 'md')}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Glowing Amber Checkout Pill */}
      {cartTotals.count > 0 && (
        <div className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-md z-40">
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full py-3.5 pl-6 pr-3.5 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B] text-zinc-950 font-extrabold text-sm sm:text-base shadow-[0_0_32px_rgba(245,158,11,0.55)] flex items-center justify-between hover:scale-[1.01] active:scale-[0.99] transition"
          >
            <span className="tracking-tight">
              Order Now &nbsp;•&nbsp; {cartTotals.count} {cartTotals.count === 1 ? 'Item' : 'Items'} &nbsp;•&nbsp;{' '}
              {formatDisplayPrice(cartTotals.total)}
            </span>
            <span className="w-9 h-9 rounded-full bg-amber-600/25 border border-amber-900/30 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-zinc-950 stroke-[2.5]" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
