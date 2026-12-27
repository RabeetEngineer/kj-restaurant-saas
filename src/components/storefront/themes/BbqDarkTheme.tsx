'use client';

import React, { useMemo, useState } from 'react';
import {
  Clock,
  Flame,
  Minus,
  Package,
  Plus,
  Search,
  SearchX,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { MenuItem } from '@/features/menu/types';
import type { StorefrontMode, StorefrontThemeProps } from './types';

const MODE_META: Record<
  StorefrontMode,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  'Dine-In': { label: 'Dine-In', icon: UtensilsCrossed },
  Delivery: { label: 'Home Delivery', icon: Truck },
  Takeaway: { label: 'Self Pickup', icon: Package },
};

export function BbqDarkTheme({
  featureFlags,
  menu,
  filteredMenu,
  categories,
  categoryRecords = [],
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  orderMode,
  availableModes,
  onSelectOrderMode,
  diningTables,
  selectedTable,
  onSelectTable,
  cart,
  onAddItem,
  onCustomizeItem,
  onUpdateItemQty,
  hasOptions,
  getItemPrice,
  formatDisplayPrice,
}: StorefrontThemeProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const showUrdu = featureFlags.dual_language_urdu;

  const categoryCountMap = useMemo(() => {
    const map: Record<string, number> = { All: menu.length };
    for (const item of menu) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [menu]);

  const categoryUrduMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const rec of categoryRecords) {
      if (rec.nameUrdu) map[rec.name] = rec.nameUrdu;
    }
    return map;
  }, [categoryRecords]);

  const getItemMinPrice = (item: MenuItem) => {
    const activePortions = featureFlags.enable_portions ? item.portions ?? [] : [];
    const prices =
      activePortions.length > 0
        ? activePortions.map((p) => getItemPrice(p))
        : [getItemPrice(item)];
    return Math.min(...prices);
  };

  const renderControl = (item: MenuItem) => {
    const customizable = hasOptions(item);
    const simpleKey = `${item.id}||`;
    const simpleLine = cart.find((c) => (c.lineKey ?? c.id) === simpleKey);
    const totalQty = cart
      .filter((c) => c.id === item.id)
      .reduce((sum, c) => sum + c.qty, 0);

    if (!item.available) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-zinc-800 text-zinc-500">
          Sold Out
        </span>
      );
    }

    if (totalQty > 0) {
      const targetLine = simpleLine || cart.find((c) => c.id === item.id);
      const targetKey = targetLine ? targetLine.lineKey ?? targetLine.id : simpleKey;
      return (
        <div className="inline-flex items-center gap-1 px-1 py-0.5 rounded-full bg-[#F59E0B] text-zinc-950 font-extrabold text-xs shadow-sm shrink-0">
          <button
            type="button"
            onClick={() => onUpdateItemQty(targetKey, -1)}
            aria-label={`Decrease ${item.name}`}
            className="w-6 h-6 rounded-full hover:bg-black/15 flex items-center justify-center"
          >
            <Minus className="w-3 h-3 stroke-[2.5]" />
          </button>
          <span className="min-w-[16px] text-center text-[11.5px] tabular-nums">{totalQty}</span>
          <button
            type="button"
            onClick={() =>
              customizable ? onCustomizeItem(item) : onUpdateItemQty(targetKey, 1)
            }
            aria-label={`Increase ${item.name}`}
            className="w-6 h-6 rounded-full hover:bg-black/15 flex items-center justify-center"
          >
            <Plus className="w-3 h-3 stroke-[2.5]" />
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onAddItem(item)}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F59E0B] hover:bg-amber-400 text-zinc-950 font-extrabold text-[11px] sm:text-xs transition shrink-0"
      >
        <Plus className="w-3 h-3 stroke-[2.75]" />
        <span>Add</span>
      </button>
    );
  };

  return (
    <div className="bg-[#09090B] text-white rounded-[18px] p-3 sm:p-4 border border-zinc-800 space-y-3">
      {/* Compact Sticky Control Bar */}
      <div className="sticky top-2 z-30 bg-[#09090B]/95 backdrop-blur-md py-1.5 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search menu..."
              aria-label="Search menu"
              className="w-full h-10 pl-10 pr-9 rounded-full bg-[#18181B] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {availableModes.length > 1 && (
              <div className="inline-flex items-center p-0.5 rounded-full bg-[#18181B] border border-zinc-800">
                {availableModes.map((mode) => {
                  const meta = MODE_META[mode];
                  const Icon = meta.icon;
                  const active = orderMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSelectOrderMode(mode)}
                      className={`h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition ${
                        active
                          ? 'bg-[#F59E0B] text-zinc-950 font-extrabold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {orderMode === 'Dine-In' && diningTables.length > 0 && (
              <select
                aria-label="Select dining table"
                value={selectedTable}
                onChange={(e) => onSelectTable(e.target.value)}
                className="h-9 px-3 rounded-full bg-[#18181B] border border-[#F59E0B]/60 text-[11.5px] font-bold text-[#FCD34D] focus:outline-none cursor-pointer shrink-0"
              >
                <option value="" className="bg-zinc-900">
                  Table...
                </option>
                {diningTables.map((t) => (
                  <option key={t} value={t} className="bg-zinc-900 text-white">
                    {t}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Real Categories from Supabase */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            const urduCat = showUrdu && cat !== 'All' ? categoryUrduMap[cat] : undefined;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold whitespace-nowrap border transition shrink-0 ${
                  active
                    ? 'bg-[#F59E0B] text-zinc-950 border-[#F59E0B] font-extrabold'
                    : 'bg-[#18181B] text-zinc-300 border-zinc-800 hover:border-[#F59E0B]/50'
                }`}
              >
                <span>{cat}</span>
                {urduCat && (
                  <span dir="rtl" className="font-urdu text-[13px] leading-none font-normal">
                    {urduCat}
                  </span>
                )}
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                    active ? 'bg-black/15 text-zinc-950' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {categoryCountMap[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredMenu.length === 0 ? (
        <div className="text-center py-14 bg-[#141418] rounded-[16px] border border-zinc-800">
          <SearchX className="w-9 h-9 mx-auto text-zinc-600 mb-2" />
          <p className="text-sm font-bold text-zinc-200">No dishes match your search</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory('All');
            }}
            className="mt-2.5 text-xs font-bold text-[#F59E0B] underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
          {filteredMenu.map((item, idx) => {
            const qty = cart
              .filter((c) => c.id === item.id)
              .reduce((s, c) => s + c.qty, 0);
            const showImage = Boolean(item.image && !failedImages[item.id]);
            return (
              <article
                key={item.id}
                role="button"
                tabIndex={item.available ? 0 : -1}
                onClick={() => {
                  if (item.available) onCustomizeItem(item);
                }}
                onKeyDown={(e) => {
                  if (item.available && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onCustomizeItem(item);
                  }
                }}
                className={`rounded-[14px] overflow-hidden border flex flex-col transition cursor-pointer ${
                  !item.available
                    ? 'bg-[#141418] border-zinc-800 opacity-55 cursor-not-allowed'
                    : qty > 0
                    ? 'bg-[#1A1812] border-[#F59E0B] ring-1 ring-[#F59E0B]/30'
                    : 'bg-[#141418] border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="relative aspect-[16/10] max-h-36 w-full bg-zinc-900 overflow-hidden">
                  {showImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.name}
                      loading={idx < 6 ? 'eager' : 'lazy'}
                      decoding="async"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Flame className="w-6 h-6 text-[#F59E0B]/35" />
                    </div>
                  )}
                  {item.prepTime && (
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/75 text-zinc-100 text-[9.5px] font-bold">
                      <Clock className="w-2.5 h-2.5 text-[#F59E0B]" />
                      {item.prepTime}
                    </span>
                  )}
                  {qty > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[22px] h-5 px-1.5 rounded-full bg-[#F59E0B] text-zinc-950 text-[10.5px] font-extrabold tabular-nums inline-flex items-center justify-center">
                      {qty}
                    </span>
                  )}
                </div>

                <div className="p-2.5 flex flex-col flex-1 justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="text-[13px] font-bold text-white leading-snug line-clamp-1">
                      {item.name}
                    </h3>
                    {showUrdu && item.nameUrdu && (
                      <p
                        dir="rtl"
                        className="font-urdu text-[15px] leading-[1.65] text-amber-200 text-right truncate"
                      >
                        {item.nameUrdu}
                      </p>
                    )}
                    {item.description && (
                      <p className="text-[11px] text-zinc-400 line-clamp-1">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div
                    className="pt-1.5 border-t border-zinc-800 flex items-center justify-between gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[13px] font-extrabold text-[#F59E0B] tabular-nums truncate">
                      {formatDisplayPrice(getItemMinPrice(item))}
                    </span>
                    {renderControl(item)}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
