'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
} from 'lucide-react';
import type { CategoryRecord, MenuItem } from '@/features/menu';
import type { TenantConfig } from '@/features/tenants';

type DietaryType = 'veg' | 'non-veg' | 'egg';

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
  onChangeDishQty?: (item: MenuItem, delta: number) => void;
  onRefresh?: () => void;
}

function inferDietary(item: MenuItem): DietaryType {
  const hay = `${item.name} ${item.category} ${item.description || ''}`.toLowerCase();
  if (hay.includes('egg') || hay.includes('omelet')) return 'egg';
  if (
    hay.includes('chicken') ||
    hay.includes('beef') ||
    hay.includes('mutton') ||
    hay.includes('fish') ||
    hay.includes('prawn') ||
    hay.includes('tikka') ||
    hay.includes('karahi') ||
    hay.includes('kebab') ||
    hay.includes('bbq') ||
    hay.includes('biryani') ||
    hay.includes('burger') ||
    hay.includes('steak')
  ) {
    return 'non-veg';
  }
  return 'veg';
}

function DietaryDot({ type, showLabel = false }: { type: DietaryType; showLabel?: boolean }) {
  const color =
    type === 'veg' ? '#16A34A' : type === 'egg' ? '#F59E0B' : '#EF4444';
  const label = type === 'veg' ? 'Veg' : type === 'egg' ? 'Egg' : 'Non Veg';

  return (
    <span className="inline-flex items-center gap-1 shrink-0">
      <span
        className="w-3 h-3 rounded-[3px] border flex items-center justify-center shrink-0"
        style={{ borderColor: color }}
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
      </span>
      {showLabel && (
        <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
          {label}
        </span>
      )}
    </span>
  );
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
  onChangeDishQty,
  onQueryChange,
  query,
  onRefresh,
}: PosCatalogGridProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [dietaryFilters, setDietaryFilters] = useState<Record<DietaryType, boolean>>({
    veg: false,
    'non-veg': false,
    egg: false,
  });
  const [catPage, setCatPage] = useState(0);

  const categoryCountMap = useMemo(() => {
    const map: Record<string, number> = { All: allMenu.length };
    for (const item of allMenu) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [allMenu]);

  const categoryUrduMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const rec of categoryRecords) {
      if (rec.nameUrdu) map[rec.name] = rec.nameUrdu;
    }
    return map;
  }, [categoryRecords]);

  const categoryImageMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of allMenu) {
      if (item.image && !map[item.category]) {
        map[item.category] = item.image;
      }
      if (item.image && !map.All) {
        map.All = item.image;
      }
    }
    return map;
  }, [allMenu]);

  const catPageSize = 4;
  const maxCatPage = Math.max(0, Math.ceil(categories.length / catPageSize) - 1);
  const safeCatPage = Math.min(catPage, maxCatPage);
  const visibleCategories = categories.slice(
    safeCatPage * catPageSize,
    safeCatPage * catPageSize + catPageSize
  );

  const activeDietary = useMemo(
    () =>
      (Object.keys(dietaryFilters) as DietaryType[]).filter((k) => dietaryFilters[k]),
    [dietaryFilters]
  );

  const displayedItems = useMemo(() => {
    if (activeDietary.length === 0) return menuFiltered;
    return menuFiltered.filter((item) => activeDietary.includes(inferDietary(item)));
  }, [menuFiltered, activeDietary]);

  const toggleDietary = (key: DietaryType) => {
    setDietaryFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-5">
      {/* Menu Categories Row */}
      <section aria-label="Menu Categories" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <h2 className="text-[18px] font-bold text-[#111827] dark:text-white tracking-[-0.01em] shrink-0">
              Menu Categories
            </h2>

            {/* Compact dietary checkboxes */}
            <div className="flex items-center gap-2.5">
              {(['veg', 'non-veg', 'egg'] as DietaryType[]).map((key) => {
                const checked = dietaryFilters[key];
                const label = key === 'veg' ? 'Veg' : key === 'egg' ? 'Egg' : 'Non Veg';
                return (
                  <label
                    key={key}
                    className="inline-flex items-center gap-1.5 cursor-pointer select-none text-xs font-medium text-[#111827] dark:text-slate-200"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDietary(key)}
                      className="w-3.5 h-3.5 rounded border-[#E5E7EB] accent-[#0D6EFD]"
                    />
                    <DietaryDot type={key} />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Search + Refresh + Filter + Arrows */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search menus..."
                aria-label="Search menus"
                className="w-40 sm:w-48 h-9 pl-8 pr-3 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs text-[#111827] dark:text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 focus:border-[#0D6EFD]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                onCategoryChange('All');
                setDietaryFilters({ veg: false, 'non-veg': false, egg: false });
                onRefresh?.();
              }}
              title="Refresh menu"
              aria-label="Refresh menu"
              className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#0D6EFD] hover:border-[#BFDBFE] flex items-center justify-center transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                const anyChecked = activeDietary.length > 0;
                setDietaryFilters({
                  veg: !anyChecked,
                  'non-veg': false,
                  egg: false,
                });
              }}
              title="Toggle quick filter"
              aria-label="Toggle quick filter"
              className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#0D6EFD] hover:border-[#BFDBFE] flex items-center justify-center transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeCatPage === 0}
                onClick={() => setCatPage((p) => Math.max(0, p - 1))}
                aria-label="Previous categories"
                className="w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#111827] dark:text-slate-200 flex items-center justify-center hover:border-[#0D6EFD] hover:text-[#0D6EFD] disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={safeCatPage >= maxCatPage}
                onClick={() => setCatPage((p) => Math.min(maxCatPage, p + 1))}
                aria-label="Next categories"
                className="w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#111827] dark:text-slate-200 flex items-center justify-center hover:border-[#0D6EFD] hover:text-[#0D6EFD] disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 4-Column Horizontal Strip of Category Cards */}
        <div
          role="tablist"
          aria-label="Menu categories"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {visibleCategories.map((cat) => {
            const active = category === cat;
            const count = categoryCountMap[cat] ?? 0;
            const urduLabel = categoryUrduMap[cat];
            const displayLabel = isUrdu && urduLabel ? urduLabel : cat;
            const catImg = categoryImageMap[cat];

            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(cat)}
                className={`rounded-xl bg-white dark:bg-[#111A2E] p-2.5 flex items-center gap-3 border text-left transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 ${
                  active
                    ? 'border-[#0D6EFD] shadow-sm ring-1 ring-[#0D6EFD]/15'
                    : 'border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE]'
                }`}
              >
                {catImg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={catImg}
                    alt={cat}
                    className="w-11 h-11 rounded-full object-cover shrink-0 border border-[#EDF2F7]"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center shrink-0 border border-[#BFDBFE]">
                    <UtensilsCrossed className="w-4 h-4" />
                  </div>
                )}

                <div className="min-w-0">
                  <p
                    className={`text-[13px] font-bold text-[#111827] dark:text-white truncate ${
                      isUrdu && urduLabel ? 'font-urdu text-sm leading-tight' : ''
                    }`}
                  >
                    {displayLabel}
                  </p>
                  <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8] tabular-nums truncate">
                    {count} {count === 1 ? 'Menu' : 'Menus'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Menu Items Grid */}
      {displayedItems.length === 0 ? (
        <div className="bg-white dark:bg-[#111A2E] rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#0D6EFD] flex items-center justify-center mx-auto mb-3">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-[#111827] dark:text-white">No dishes match</p>
          <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1">
            {query ? `No results for "${query}".` : 'No items found for the selected filter.'}
          </p>
          {(query || category !== 'All' || activeDietary.length > 0) && (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                onCategoryChange('All');
                setDietaryFilters({ veg: false, 'non-veg': false, egg: false });
              }}
              className="mt-3 px-4 py-2 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {displayedItems.map((item, idx) => {
            const customizable = hasOptions(item);
            const qtyInCart = itemQuantities[item.id] || 0;
            const urduName = item.nameUrdu;
            const displayName = isUrdu && urduName ? urduName : item.name;
            const urduCat = categoryUrduMap[item.category];
            const displayCat = isUrdu && urduCat ? urduCat : item.category;
            const showImage = Boolean(item.image && !failedImages[item.id]);
            const dietary = inferDietary(item);
            const badge =
              !item.available
                ? { text: 'Sold Out', cls: 'bg-[#EF4444] text-white' }
                : idx === 0
                ? { text: 'Trending', cls: 'bg-[#EF4444] text-white' }
                : customizable
                ? { text: 'Must Try', cls: 'bg-[#0D6EFD] text-white' }
                : null;

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (item.available) onSelectDish(item);
                }}
                role="button"
                tabIndex={item.available ? 0 : -1}
                onKeyDown={(e) => {
                  if (item.available && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onSelectDish(item);
                  }
                }}
                className={`group flex flex-col bg-white dark:bg-[#111A2E] rounded-xl border overflow-hidden transition shadow-card focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 ${
                  item.available
                    ? qtyInCart > 0
                      ? 'border-[#0D6EFD] ring-1 ring-[#0D6EFD]/20 cursor-pointer'
                      : 'border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE] cursor-pointer'
                    : 'border-[#E5E7EB] dark:border-[#1E293B] opacity-60 cursor-not-allowed'
                }`}
              >
                {/* Top image (16:10) */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3F4F6] dark:bg-slate-800">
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
                    <div className="w-full h-full flex items-center justify-center bg-[#EFF6FF] dark:bg-slate-800">
                      <UtensilsCrossed className="w-7 h-7 text-[#0D6EFD]/40" />
                    </div>
                  )}

                  {badge && (
                    <span
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm ${badge.cls}`}
                    >
                      {badge.text}
                    </span>
                  )}
                </div>

                {/* Card body */}
                <div className="p-3 flex flex-col gap-2">
                  {/* Meta row */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8] truncate ${
                        isUrdu && urduCat ? 'font-urdu leading-tight' : ''
                      }`}
                    >
                      {displayCat}
                    </span>
                    <DietaryDot type={dietary} showLabel />
                  </div>

                  {/* Single-line bold dish title */}
                  <h3
                    className={`text-[13px] font-bold text-[#111827] dark:text-white truncate ${
                      isUrdu && urduName ? 'font-urdu text-sm leading-tight' : ''
                    }`}
                  >
                    {displayName}
                  </h3>

                  {/* Footer: price + pill stepper */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[14px] font-bold text-[#111827] dark:text-white tabular-nums truncate">
                      {formatMoney(getItemPrice(item))}
                    </span>

                    <div
                      className="inline-flex items-center gap-1 bg-[#F3F4F6] dark:bg-slate-800 rounded-full p-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={!item.available || qtyInCart <= 0}
                        onClick={() => onChangeDishQty?.(item, -1)}
                        aria-label={`Remove one ${item.name}`}
                        className="w-6 h-6 rounded-full bg-white dark:bg-[#111A2E] border border-[#E5E7EB] dark:border-[#1E293B] text-[#111827] dark:text-white flex items-center justify-center hover:border-[#0D6EFD] disabled:opacity-40 disabled:cursor-not-allowed transition"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="min-w-[18px] text-center text-xs font-bold text-[#111827] dark:text-white tabular-nums">
                        {qtyInCart}
                      </span>
                      <button
                        type="button"
                        disabled={!item.available}
                        onClick={() => {
                          if (qtyInCart > 0 && !customizable && onChangeDishQty) {
                            onChangeDishQty(item, 1);
                          } else {
                            onSelectDish(item);
                          }
                        }}
                        aria-label={`Add one ${item.name}`}
                        className="w-6 h-6 rounded-full bg-white dark:bg-[#111A2E] border border-[#E5E7EB] dark:border-[#1E293B] text-[#111827] dark:text-white flex items-center justify-center hover:border-[#0D6EFD] hover:text-[#0D6EFD] disabled:opacity-40 disabled:cursor-not-allowed transition"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
