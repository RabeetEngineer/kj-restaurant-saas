'use client';

import React, { useMemo, useState } from 'react';
import {
  Clock,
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

export function DesiSpotlightTheme({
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
        <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-400">
          Sold Out
        </span>
      );
    }

    if (totalQty > 0) {
      const targetLine = simpleLine || cart.find((c) => c.id === item.id);
      const targetKey = targetLine ? targetLine.lineKey ?? targetLine.id : simpleKey;
      return (
        <div className="inline-flex items-center gap-1 px-1 py-0.5 rounded-full bg-[#E11D48] text-white font-bold text-xs shadow-sm shrink-0">
          <button
            type="button"
            onClick={() => onUpdateItemQty(targetKey, -1)}
            aria-label={`Decrease ${item.name}`}
            className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center"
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
            className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center"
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
        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFE4E6] hover:bg-[#E11D48] text-[#BE123C] hover:text-white border border-[#FECDD3] text-[11px] sm:text-xs font-bold transition shrink-0"
      >
        <Plus className="w-3 h-3 stroke-[2.5]" />
        <span>Add</span>
      </button>
    );
  };

  return (
    <div className="bg-white text-[#1E1B4B] rounded-[18px] p-3 sm:p-4 border border-slate-200 space-y-3">
      {/* Compact Sticky Control Bar */}
      <div className="sticky top-2 z-30 bg-white/95 backdrop-blur-md py-1.5 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search menu..."
              aria-label="Search menu"
              className="w-full h-10 pl-10 pr-9 bg-slate-100 rounded-full text-xs sm:text-sm text-[#1E1B4B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {availableModes.length > 1 && (
              <div className="inline-flex items-center p-0.5 rounded-full bg-slate-100 border border-slate-200">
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
                          ? 'bg-[#1E1B4B] text-white font-bold shadow-sm'
                          : 'text-slate-600 hover:text-[#1E1B4B]'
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
                className="h-9 px-3 rounded-full bg-[#1E1B4B] text-[11.5px] font-bold text-white focus:outline-none cursor-pointer shrink-0"
              >
                <option value="">Table...</option>
                {diningTables.map((t) => (
                  <option key={t} value={t} className="bg-[#1E1B4B] text-white">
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
                    ? 'bg-[#E11D48] text-white border-[#E11D48]'
                    : 'bg-slate-50 text-[#1E1B4B] border-slate-200 hover:border-[#E11D48]/50'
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
                    active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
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
        <div className="text-center py-14 bg-slate-50 rounded-[16px] border border-slate-200">
          <SearchX className="w-9 h-9 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-[#1E1B4B]">No dishes match your search</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory('All');
            }}
            className="mt-2.5 text-xs font-bold text-[#E11D48] underline"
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
                    ? 'bg-white border-slate-200 opacity-55 cursor-not-allowed'
                    : qty > 0
                    ? 'bg-rose-50/40 border-[#E11D48] ring-1 ring-[#E11D48]/25'
                    : 'bg-white border-slate-200 hover:border-[#E11D48]/40'
                }`}
              >
                <div className="relative aspect-[16/10] max-h-36 w-full bg-slate-100 overflow-hidden">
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
                      <UtensilsCrossed className="w-6 h-6 text-[#1E1B4B]/25" />
                    </div>
                  )}
                  {item.prepTime && (
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/92 text-[#1E1B4B] text-[9.5px] font-bold">
                      <Clock className="w-2.5 h-2.5 text-[#E11D48]" />
                      {item.prepTime}
                    </span>
                  )}
                  {qty > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[22px] h-5 px-1.5 rounded-full bg-[#E11D48] text-white text-[10.5px] font-extrabold tabular-nums inline-flex items-center justify-center">
                      {qty}
                    </span>
                  )}
                </div>

                <div className="p-2.5 flex flex-col flex-1 justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="text-[13px] font-bold text-[#1E1B4B] leading-snug line-clamp-1">
                      {item.name}
                    </h3>
                    {showUrdu && item.nameUrdu && (
                      <p
                        dir="rtl"
                        className="font-urdu text-[15px] leading-[1.65] text-slate-700 text-right truncate"
                      >
                        {item.nameUrdu}
                      </p>
                    )}
                    {item.description && (
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div
                    className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[13px] font-extrabold text-[#1E1B4B] tabular-nums truncate">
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
