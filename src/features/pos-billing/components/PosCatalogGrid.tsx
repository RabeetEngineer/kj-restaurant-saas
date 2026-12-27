'use client';

import React, { useMemo, useState } from 'react';
import {
  LayoutGrid,
  Minus,
  Plus,
  RefreshCw,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import { getCategoryVisual, type CategoryRecord, type MenuItem } from '@/features/menu';
import type { TenantConfig } from '@/features/tenants';

export interface PosCategorySidebarProps {
  allMenu: MenuItem[];
  categories: string[];
  categoryRecords: CategoryRecord[];
  category: string;
  onCategoryChange: (value: string) => void;
}

export const PosCategorySidebar = React.memo(function PosCategorySidebar({
  allMenu,
  categories,
  categoryRecords,
  category,
  onCategoryChange,
}: PosCategorySidebarProps) {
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

  return (
    <aside
      aria-label="Category sidebar"
      className="hidden lg:flex flex-col w-[180px] xl:w-[196px] shrink-0 bg-white dark:bg-[#14201B] border-r border-[#DCE5DE] dark:border-[#25372E] lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)]"
    >
      <div className="px-2.5 py-2 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E1E8E3] dark:border-[#25372E] flex items-center justify-between gap-2 shrink-0">
        <h2 className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#14231C] dark:text-[#F2F5F0]">
          Categories
        </h2>
        <span className="px-1.5 py-0.5 rounded-full bg-[#E6F1EB] text-[#0F6B4E] text-[10px] font-bold tabular-nums leading-none">
          {categories.length}
        </span>
      </div>

      <div
        role="tablist"
        aria-orientation="vertical"
        aria-label="Menu categories"
        className="p-1 space-y-0.5 overflow-y-auto flex-1 min-h-0"
      >
        {categories.map((cat) => {
          const active = category === cat;
          const count = categoryCountMap[cat] ?? 0;
          const urduLabel = categoryUrduMap[cat];
          const isAll = cat === 'All';
          const catVisual = !isAll ? getCategoryVisual(cat) : null;
          const CatIcon = catVisual?.Icon;

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat)}
              className={`w-full px-2 py-1.5 flex flex-col gap-0.5 rounded-[10px] border text-left transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
                active
                  ? 'bg-[#E6F1EB] dark:bg-[#1B2A23] border-[#0F6B4E]/35 border-l-[3px] border-l-[#0F6B4E] text-[#0E2F24] dark:text-[#F2F5F0] shadow-[0_2px_6px_-4px_rgba(15,107,78,0.28)]'
                  : 'bg-transparent border-transparent text-[#14231C] dark:text-[#F2F5F0] hover:bg-[#F3F6F3] dark:hover:bg-[#1B2A23]/60'
              }`}
            >
              <div className="flex items-center gap-1.5 w-full min-w-0">
                {isAll ? (
                  <div
                    className={`w-6 h-6 rounded-[8px] flex items-center justify-center shrink-0 border ${
                      active
                        ? 'bg-[#0F6B4E] border-[#0F6B4E] text-white'
                        : 'bg-[#E6F1EB] border-[#D1DDD5] text-[#0F6B4E]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </div>
                ) : catVisual && CatIcon ? (
                  <div
                    className={`w-6 h-6 rounded-[8px] border flex items-center justify-center shrink-0 ${catVisual.cls}`}
                  >
                    <CatIcon className="w-3.5 h-3.5" />
                  </div>
                ) : null}

                <p
                  className={`text-[11.5px] font-bold leading-tight truncate flex-1 min-w-0 ${
                    active
                      ? 'text-[#0E2F24] dark:text-[#E6F1EB]'
                      : 'text-[#14231C] dark:text-[#F2F5F0]'
                  }`}
                >
                  {cat}
                </p>

                <span
                  className={`text-[10px] font-bold tabular-nums px-1.5 py-0.5 min-w-[18px] text-center rounded-full shrink-0 leading-none ${
                    active
                      ? 'bg-[#0F6B4E] text-white'
                      : 'bg-[#EBF0EB] dark:bg-[#1B2A23] text-[#4C5E55] dark:text-[#9AA89F]'
                  }`}
                >
                  {count}
                </span>
              </div>

              {urduLabel && (
                <p
                  dir="rtl"
                  className="w-full font-urdu text-[12px] leading-[1.45] text-[#2D4238] dark:text-[#C7D4CC] break-words overflow-visible text-right pr-0.5"
                >
                  {urduLabel}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
});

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
  /** When true, parent renders PosCategorySidebar directly as a full-height column. */
  hideDesktopSidebar?: boolean;
}

export const PosCatalogGrid = React.memo(function PosCatalogGrid({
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
  hideDesktopSidebar = false,
}: PosCatalogGridProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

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

  return (
    <div className="space-y-3">
      {/* Mobile & Tablet (< lg): Horizontally Scrollable Compact Category Pills */}
      <nav
        role="tablist"
        aria-label="Menu categories"
        className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {categories.map((cat) => {
          const active = category === cat;
          const count = categoryCountMap[cat] ?? 0;
          const urduLabel = categoryUrduMap[cat];
          const displayLabel = isUrdu && urduLabel ? urduLabel : cat;
          const isAll = cat === 'All';
          const CatIcon = !isAll ? getCategoryVisual(cat).Icon : LayoutGrid;

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
                active
                  ? 'bg-[#0F6B4E] text-white border-[#0F6B4E] shadow-card'
                  : 'bg-white dark:bg-[#14201B] text-[#42524A] dark:text-[#9AA89F] border-[#CFDAD2] dark:border-[#25372E] hover:border-[#0F6B4E]/40'
              }`}
            >
              <CatIcon className="w-3.5 h-3.5 shrink-0" />
              <span
                className={
                  isUrdu && urduLabel
                    ? 'font-urdu text-[15px] leading-[1.55] font-normal overflow-visible'
                    : ''
                }
              >
                {displayLabel}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[#E8ECE5] dark:bg-[#1B2A23] text-[#42524A] dark:text-[#9AA89F]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      <div className={hideDesktopSidebar ? '' : 'flex flex-col lg:flex-row lg:items-start gap-4'}>
        {!hideDesktopSidebar && (
          <PosCategorySidebar
            allMenu={allMenu}
            categories={categories}
            categoryRecords={categoryRecords}
            category={category}
            onCategoryChange={onCategoryChange}
          />
        )}

        {/* Right Dish Catalog Area */}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Compact Toolbar: Active Category Title + Search + Refresh */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              {category !== 'All' && (() => {
                const activeVisual = getCategoryVisual(category);
                const ActiveIcon = activeVisual.Icon;
                return (
                  <span
                    className={`w-7 h-7 rounded-[8px] border flex items-center justify-center shrink-0 ${activeVisual.cls}`}
                  >
                    <ActiveIcon className="w-3.5 h-3.5" />
                  </span>
                );
              })()}
              <h2 className="text-[16px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] tracking-[-0.01em] truncate">
                {category === 'All' ? 'All Menu' : category}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-[#E6F1EB] text-[#0F6B4E] text-[11px] font-bold tabular-nums shrink-0 leading-none">
                {menuFiltered.length}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#4E6157] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="Search menus..."
                  aria-label="Search menus"
                  className="w-44 sm:w-56 h-8.5 py-1.5 pl-8 pr-3 rounded-full border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-medium text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#6C7B72] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/25 focus:border-[#0F6B4E]"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onQueryChange('');
                  onCategoryChange('All');
                  onRefresh?.();
                }}
                title="Refresh menu"
                aria-label="Refresh menu"
                className="w-8 h-8 rounded-full border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#42524A] hover:text-[#0F6B4E] hover:border-[#0F6B4E]/50 flex items-center justify-center transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Menu Items Grid */}
          {menuFiltered.length === 0 ? (
            <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-dashed border-[#B6C5BA] dark:border-[#25372E] p-8 text-center shadow-card">
              <div className="w-10 h-10 rounded-[10px] bg-[#E6F1EB] text-[#0F6B4E] flex items-center justify-center mx-auto mb-2">
                <UtensilsCrossed className="w-4 h-4" />
              </div>
              <p className="text-sm font-bold text-[#0E1F18] dark:text-[#F2F5F0]">
                No dishes match
              </p>
              <p className="text-xs text-[#42524A] dark:text-[#9AA89F] mt-1">
                {query ? `No results for "${query}".` : 'No items found in this category.'}
              </p>
              {(query || category !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange('');
                    onCategoryChange('All');
                  }}
                  className="mt-3 px-4 py-1.5 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-semibold transition"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {menuFiltered.map((item, idx) => {
                const customizable = hasOptions(item);
                const qtyInCart = itemQuantities[item.id] || 0;
                const urduName = item.nameUrdu?.trim();
                const urduCat = categoryUrduMap[item.category];
                const displayCat = isUrdu && urduCat ? urduCat : item.category;
                const showImage = Boolean(item.image && !failedImages[item.id]);
                const badge = !item.available
                  ? { text: 'Sold Out', cls: 'bg-[#B94848]/95 text-white' }
                  : item.badge
                  ? {
                      text: item.badge,
                      cls:
                        item.badge === 'Hot'
                          ? 'bg-[#B94848]/95 text-white'
                          : item.badge === 'Trending' || item.badge === 'Best Seller'
                          ? 'bg-[#C69749]/95 text-white'
                          : 'bg-[#0F6B4E]/95 text-white',
                    }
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
                    className={`group flex flex-col bg-white dark:bg-[#14201B] rounded-[14px] border overflow-visible transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
                      item.available
                        ? qtyInCart > 0
                          ? 'border-[#0F6B4E] ring-1 ring-[#0F6B4E]/20 shadow-[0_6px_18px_-8px_rgba(15,107,78,0.28)] cursor-pointer'
                          : 'border-[#DCE5DE] dark:border-[#25372E] shadow-[0_2px_10px_-4px_rgba(16,58,45,0.10)] hover:-translate-y-[1px] hover:border-[#9EC4B3] hover:shadow-[0_10px_24px_-10px_rgba(15,107,78,0.22)] cursor-pointer'
                        : 'border-[#DCE5DE] dark:border-[#25372E] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    {/* Top image (16:10) */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-[13px] bg-[#E8ECE5] dark:bg-[#1B2A23]">
                      {showImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt={item.name}
                          loading={idx < 8 ? 'eager' : 'lazy'}
                          decoding="async"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#E3F0EA] dark:bg-[#1B2A23]">
                          <UtensilsCrossed className="w-6 h-6 text-[#0F6B4E]/40" />
                        </div>
                      )}

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/20 to-transparent" />

                      {badge && (
                        <span
                          className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold backdrop-blur-sm shadow-sm tracking-wide ${badge.cls}`}
                        >
                          {badge.text}
                        </span>
                      )}

                      {qtyInCart > 0 && (
                        <span className="absolute top-1.5 right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#0F6B4E] text-white text-[10px] font-extrabold tabular-nums inline-flex items-center justify-center shadow-sm ring-2 ring-white/85">
                          {qtyInCart}
                        </span>
                      )}
                    </div>

                    {/* Card body */}
                    <div className="p-2 flex flex-col gap-1 flex-1 justify-between overflow-visible">
                      <div className="overflow-visible">
                        <p
                          dir={isUrdu && urduCat ? 'rtl' : undefined}
                          className={`text-[#5B7065] dark:text-[#9AA89F] ${
                            isUrdu && urduCat
                              ? 'font-urdu text-[12.5px] leading-[1.45] font-normal overflow-visible text-right'
                              : 'text-[10px] font-semibold uppercase tracking-[0.03em] truncate'
                          }`}
                        >
                          {displayCat}
                        </p>

                        <h3 className="text-[12.5px] font-bold text-[#14231C] dark:text-[#F2F5F0] leading-snug truncate mt-0.5">
                          {item.name}
                        </h3>

                        {urduName && (
                          <p
                            dir="rtl"
                            className="font-urdu text-[14.5px] leading-[1.55] text-[#1E3028] dark:text-[#DCE6DF] break-words overflow-visible text-right"
                          >
                            {urduName}
                          </p>
                        )}
                      </div>

                      {/* Footer: price + pill stepper */}
                      <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#EDF1EC] dark:border-[#203028]">
                        <span className="text-[13px] font-extrabold text-[#14231C] dark:text-[#F2F5F0] tabular-nums truncate">
                          {formatMoney(getItemPrice(item))}
                        </span>

                        <div
                          className="inline-flex items-center gap-0.5 bg-[#EDF2EE] dark:bg-[#1B2A23] rounded-full p-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={!item.available || qtyInCart <= 0}
                            onClick={() => onChangeDishQty?.(item, -1)}
                            aria-label={`Remove one ${item.name}`}
                            className="w-5 h-5 rounded-full bg-white dark:bg-[#14201B] border border-[#D4DFD7] dark:border-[#25372E] text-[#14231C] dark:text-[#F2F5F0] flex items-center justify-center hover:border-[#0F6B4E] disabled:opacity-40 disabled:cursor-not-allowed transition"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <span className="min-w-[16px] text-center text-[11px] font-bold text-[#14231C] dark:text-[#F2F5F0] tabular-nums">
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
                            className="w-5 h-5 rounded-full bg-[#0F6B4E] hover:bg-[#0B523B] text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
                          >
                            <Plus className="w-2.5 h-2.5" />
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
      </div>
    </div>
  );
});
