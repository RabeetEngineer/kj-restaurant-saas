'use client';

import React from 'react';
import { Plus, SlidersHorizontal, UtensilsCrossed } from 'lucide-react';
import type { CategoryRecord, MenuItem } from '@/features/menu';
import type { TenantConfig } from '@/features/tenants';

interface PosCatalogGridProps {
  tenant: TenantConfig;
  posSelectedTable: string;
  query: string;
  onQueryChange: (value: string) => void;
  allMenu: MenuItem[];
  categories: string[];
  categoryRecords: CategoryRecord[];
  category: string;
  onCategoryChange: (value: string) => void;
  menuFiltered: MenuItem[];
  itemQuantities: Record<string, number>;
  isUrdu: boolean;
  hasOptions: (item: MenuItem) => boolean;
  getItemPrice: (item: { price?: number; pricePKR: number; priceAED: number }) => number;
  formatMoney: (amount: number) => string;
  onSelectDish: (item: MenuItem) => void;
}

const PLACEHOLDER_GRADIENTS = [
  'from-emerald-500/20 via-teal-500/10 to-slate-200 dark:from-emerald-500/20 dark:via-teal-900/20 dark:to-slate-800',
  'from-amber-500/20 via-orange-500/10 to-slate-200 dark:from-amber-500/20 dark:via-orange-900/20 dark:to-slate-800',
  'from-sky-500/20 via-indigo-500/10 to-slate-200 dark:from-sky-500/20 dark:via-indigo-900/20 dark:to-slate-800',
  'from-rose-500/20 via-amber-500/10 to-slate-200 dark:from-rose-500/20 dark:via-amber-900/20 dark:to-slate-800',
];

function gradientForDish(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return PLACEHOLDER_GRADIENTS[sum % PLACEHOLDER_GRADIENTS.length];
}

export function PosCatalogGrid({
  allMenu,
  categories,
  categoryRecords,
  category,
  onCategoryChange,
  menuFiltered,
  itemQuantities,
  isUrdu,
  hasOptions,
  getItemPrice,
  formatMoney,
  onSelectDish,
  onQueryChange,
  query,
}: PosCatalogGridProps) {
  const [failedImages, setFailedImages] = React.useState<Record<string, boolean>>({});

  const categoryCountMap = React.useMemo(() => {
    const map: Record<string, number> = { All: allMenu.length };
    for (const item of allMenu) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [allMenu]);

  const categoryUrduMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    for (const rec of categoryRecords) {
      if (rec.nameUrdu) map[rec.name] = rec.nameUrdu;
    }
    return map;
  }, [categoryRecords]);

  return (
    <div className="space-y-4">
      {/* Horizontal scrollable category pills with live counts */}
      <div
        role="tablist"
        aria-label="Menu categories"
        className="flex gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {categories.map((cat) => {
          const active = category === cat;
          const count = categoryCountMap[cat] ?? 0;
          const urduLabel = categoryUrduMap[cat];
          const displayLabel = isUrdu && urduLabel ? urduLabel : cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat)}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border transition min-h-[40px] ${
                active
                  ? 'bg-[#10B981] text-white border-[#10B981] shadow-sm'
                  : 'bg-white dark:bg-[#111A2E] text-slate-700 dark:text-slate-200 border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#10B981]/60'
              }`}
            >
              <span className={isUrdu && urduLabel ? 'font-urdu text-sm leading-none' : ''}>
                {displayLabel}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                  active
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Menu Photo Card Grid: 2 cols compact, 3 cols desktop/tablet landscape */}
      {menuFiltered.length === 0 ? (
        <div className="bg-white dark:bg-[#111A2E] rounded-2xl border border-dashed border-[#E2E8F0] dark:border-[#1E293B] p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center mx-auto mb-3">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">No dishes match</p>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            {query ? `No results for "${query}".` : 'No items found in this category yet.'}
          </p>
          {(query || category !== 'All') && (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                onCategoryChange('All');
              }}
              className="mt-3 px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {menuFiltered.map((item) => {
            const customizable = hasOptions(item);
            const qtyInCart = itemQuantities[item.id] || 0;
            const urduName = item.nameUrdu;
            const displayName = isUrdu && urduName ? urduName : item.name;
            const urduCat = categoryUrduMap[item.category];
            const displayCat = isUrdu && urduCat ? urduCat : item.category;
            const showImage = Boolean(item.image && !failedImages[item.id]);

            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.available}
                onClick={() => onSelectDish(item)}
                className={`group text-start flex flex-col bg-white dark:bg-[#111A2E] rounded-2xl border overflow-hidden transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/50 ${
                  item.available
                    ? qtyInCart > 0
                      ? 'border-[#10B981] ring-1 ring-[#10B981]/30 hover:shadow-md active:scale-[0.99]'
                      : 'border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-md active:scale-[0.99]'
                    : 'border-slate-200 dark:border-slate-800 opacity-55 cursor-not-allowed'
                }`}
              >
                {/* Edge-to-edge 16:10 dish thumbnail with clean gradient fallback */}
                <div
                  className={`relative aspect-[16/10] w-full overflow-hidden rounded-t-2xl bg-slate-100 dark:bg-slate-800 ${
                    showImage ? '' : `bg-gradient-to-br ${gradientForDish(item.name)}`
                  }`}
                >
                  {showImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <UtensilsCrossed className="w-8 h-8 text-emerald-600/40 dark:text-emerald-400/40" />
                    </div>
                  )}

                  {!item.available && (
                    <span className="absolute top-2.5 start-2.5 px-2.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[10px] font-bold shadow-sm">
                      Sold Out
                    </span>
                  )}

                  {customizable && item.available && (
                    <span
                      title="Has portions / add-ons"
                      className="absolute top-2.5 end-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F172A]/80 text-white text-[10px] font-semibold backdrop-blur-sm"
                    >
                      <SlidersHorizontal className="w-2.5 h-2.5" />
                      Options
                    </span>
                  )}
                </div>

                {/* Card body */}
                <div className="flex-1 p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <p
                      className={`text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400 truncate ${
                        isUrdu && urduCat ? 'font-urdu leading-tight' : 'uppercase'
                      }`}
                    >
                      {displayCat}
                    </p>
                    <p
                      className={`mt-1 text-[15px] font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug ${
                        isUrdu && urduName ? 'font-urdu text-base' : 'capitalize'
                      }`}
                    >
                      {displayName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-base font-bold tabular-nums text-slate-900 dark:text-emerald-400">
                      {formatMoney(getItemPrice(item))}
                    </span>

                    {qtyInCart > 0 ? (
                      <span className="inline-flex items-center justify-center min-w-[36px] h-8 px-2.5 rounded-xl bg-[#0F172A] dark:bg-emerald-500 text-white text-xs font-bold tabular-nums shadow-sm">
                        {qtyInCart}
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 h-8 px-3 rounded-xl text-xs font-semibold transition shadow-sm ${
                          item.available
                            ? 'bg-[#10B981] group-hover:bg-[#059669] text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 shadow-none'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
