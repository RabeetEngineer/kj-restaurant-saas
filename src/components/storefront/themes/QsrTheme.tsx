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
import type { OrderItem } from '@/features/orders/types';
import type { StorefrontMode, StorefrontThemeProps } from './types';

const MODE_META: Record<
  StorefrontMode,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  'Dine-In': { label: 'Dine-In', icon: UtensilsCrossed },
  Delivery: { label: 'Home Delivery', icon: Truck },
  Takeaway: { label: 'Self Pickup', icon: Package },
};

interface CompactDishCardProps {
  item: MenuItem;
  idx: number;
  minPrice: number;
  qtyInCart: number;
  simpleKey: string;
  targetKey: string;
  customizable: boolean;
  showUrdu: boolean;
  formatDisplayPrice: (amount: number) => string;
  onCustomizeItem: (item: MenuItem) => void;
  onAddItem: (item: MenuItem) => void;
  onUpdateItemQty: (lineKey: string, delta: number) => void;
}

const CompactDishCard = React.memo(function CompactDishCard({
  item,
  idx,
  minPrice,
  qtyInCart,
  targetKey,
  customizable,
  showUrdu,
  formatDisplayPrice,
  onCustomizeItem,
  onAddItem,
  onUpdateItemQty,
}: CompactDishCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(item.image && !imgFailed);
  const isSelected = qtyInCart > 0;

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
    <article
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
      className={`group flex flex-col rounded-[14px] border overflow-hidden transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
        !item.available
          ? 'bg-white border-[#DCE5DE] opacity-60 cursor-not-allowed'
          : isSelected
          ? 'bg-[#F9FCFA] border-[#0F6B4E] ring-1 ring-[#0F6B4E]/25 shadow-[0_6px_18px_-8px_rgba(15,107,78,0.28)] cursor-pointer'
          : 'bg-white border-[#DCE5DE] shadow-[0_2px_10px_-5px_rgba(14,31,24,0.12)] hover:border-[#9EC4B3] hover:shadow-[0_10px_22px_-12px_rgba(15,107,78,0.22)] cursor-pointer'
      }`}
    >
      {/* Compact Image */}
      <div className="relative aspect-[16/10] max-h-36 w-full overflow-hidden bg-[#E8ECE5]">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt={item.name}
            loading={idx < 6 ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#E3F0EA]">
            <UtensilsCrossed className="w-6 h-6 text-[#0F6B4E]/35" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/25 to-transparent" />

        {badge && (
          <span
            className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold backdrop-blur-sm shadow-sm ${badge.cls}`}
          >
            {badge.text}
          </span>
        )}

        {isSelected && (
          <span className="absolute top-1.5 right-1.5 min-w-[22px] h-5 px-1.5 rounded-full bg-[#0F6B4E] text-white text-[10.5px] font-extrabold tabular-nums inline-flex items-center justify-center shadow-sm ring-2 ring-white/90">
            {qtyInCart}
          </span>
        )}

        {item.prepTime && (
          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/92 backdrop-blur-sm text-[#0E1F18] text-[9.5px] font-bold shadow-sm">
            <Clock className="w-2.5 h-2.5 text-[#0F6B4E]" />
            {item.prepTime}
          </span>
        )}
      </div>

      {/* Compact Body */}
      <div className="p-2.5 flex flex-col flex-1 justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <h3 className="text-[13px] sm:text-[13.5px] font-bold text-[#0E1F18] leading-snug line-clamp-1">
            {item.name}
          </h3>

          {showUrdu && item.nameUrdu && (
            <p
              dir="rtl"
              className="font-urdu text-[15px] sm:text-[16px] leading-[1.65] text-[#1E3028] text-right truncate"
            >
              {item.nameUrdu}
            </p>
          )}

          {item.description && (
            <p className="text-[11px] text-[#64736B] leading-snug line-clamp-1">
              {item.description}
            </p>
          )}
        </div>

        {/* Footer: Price + Add / Stepper */}
        <div
          className="pt-1.5 border-t border-[#EDF1EC] flex items-center justify-between gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[13px] sm:text-[13.5px] font-extrabold text-[#0E1F18] tabular-nums truncate">
            {formatDisplayPrice(minPrice)}
          </span>

          {!item.available ? (
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-[#EDF1EA] text-[#8E9B93] shrink-0">
              Sold Out
            </span>
          ) : isSelected ? (
            <div className="inline-flex items-center gap-1 px-1 py-0.5 rounded-full bg-[#0F6B4E] text-white font-bold text-xs shadow-sm shrink-0">
              <button
                type="button"
                onClick={() => onUpdateItemQty(targetKey, -1)}
                aria-label={`Decrease ${item.name} quantity`}
                className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center transition"
              >
                <Minus className="w-3 h-3 stroke-[2.5]" />
              </button>
              <span className="min-w-[16px] text-center text-[11.5px] tabular-nums">
                {qtyInCart}
              </span>
              <button
                type="button"
                onClick={() =>
                  customizable ? onCustomizeItem(item) : onUpdateItemQty(targetKey, 1)
                }
                aria-label={`Increase ${item.name} quantity`}
                className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center transition"
              >
                <Plus className="w-3 h-3 stroke-[2.5]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddItem(item)}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#E6F1EB] hover:bg-[#0F6B4E] text-[#0F6B4E] hover:text-white border border-[#C5DDD1] hover:border-[#0F6B4E] text-[11px] sm:text-xs font-bold transition shrink-0"
            >
              <Plus className="w-3 h-3 stroke-[2.5]" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
});

export function QsrTheme({
  tenant,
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
  const [promoIdx, setPromoIdx] = useState(0);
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

  const cartStatsByItem = useMemo(() => {
    const map = new Map<string, { qty: number; targetKey: string }>();
    for (const line of cart as OrderItem[]) {
      const simpleKey = `${line.id}||`;
      const existing = map.get(line.id);
      const lineKey = line.lineKey ?? line.id;
      if (!existing) {
        map.set(line.id, { qty: line.qty, targetKey: lineKey });
      } else {
        existing.qty += line.qty;
        if (lineKey === simpleKey) existing.targetKey = simpleKey;
      }
    }
    return map;
  }, [cart]);

  const getItemMinPrice = (item: MenuItem) => {
    const activePortions = featureFlags.enable_portions ? item.portions ?? [] : [];
    const prices =
      activePortions.length > 0
        ? activePortions.map((p) => getItemPrice(p))
        : [getItemPrice(item)];
    return Math.min(...prices);
  };

  const groupedSections = useMemo(() => {
    if (selectedCategory !== 'All' || searchQuery.trim() !== '') {
      return null;
    }
    const order = categories.filter((c) => c !== 'All');
    const byCat = new Map<string, MenuItem[]>();
    for (const item of filteredMenu) {
      const list = byCat.get(item.category) || [];
      list.push(item);
      byCat.set(item.category, list);
    }
    const sections: Array<{ name: string; items: MenuItem[] }> = [];
    for (const cat of order) {
      const items = byCat.get(cat);
      if (items && items.length > 0) sections.push({ name: cat, items });
    }
    return sections;
  }, [selectedCategory, searchQuery, categories, filteredMenu]);

  const promos = tenant.promos && tenant.promos.length > 0 ? tenant.promos : [];
  const activePromo = promos.length > 0 ? promos[promoIdx % promos.length] : null;

  const renderGrid = (items: MenuItem[], offset = 0) => (
    <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
      {items.map((item, idx) => {
        const stats = cartStatsByItem.get(item.id);
        const simpleKey = `${item.id}||`;
        return (
          <CompactDishCard
            key={item.id}
            item={item}
            idx={offset + idx}
            minPrice={getItemMinPrice(item)}
            qtyInCart={stats?.qty ?? 0}
            simpleKey={simpleKey}
            targetKey={stats?.targetKey ?? simpleKey}
            customizable={hasOptions(item)}
            showUrdu={showUrdu}
            formatDisplayPrice={formatDisplayPrice}
            onCustomizeItem={onCustomizeItem}
            onAddItem={onAddItem}
            onUpdateItemQty={onUpdateItemQty}
          />
        );
      })}
    </div>
  );

  let runningOffset = 0;

  return (
    <div className="space-y-3">
      {/* Compact Sticky Top Control Bar: Search + Order Type + Category Pills */}
      <div className="sticky top-2 z-30 bg-[#F1F3EE]/95 backdrop-blur-md py-2 space-y-2 rounded-[14px]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#64736B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search menu..."
              aria-label="Search menu"
              className="w-full h-10 pl-10 pr-9 bg-white border border-[#CFDAD2] rounded-full text-xs sm:text-sm text-[#0E1F18] placeholder:text-[#7B8B82] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/25 focus:border-[#0F6B4E] shadow-[0_2px_8px_-4px_rgba(14,31,24,0.12)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64736B] hover:text-[#0E1F18]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {orderMode === 'Dine-In' && diningTables.length > 0 && (
            <select
              aria-label="Select dining table"
              value={selectedTable}
              onChange={(e) => onSelectTable(e.target.value)}
              className="h-9 px-3 rounded-full bg-[#E6F1EB] border border-[#BBDDC8] text-[11.5px] font-bold text-[#0F6B4E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/25 cursor-pointer shrink-0"
            >
              <option value="">Table...</option>
              {diningTables.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Scrollable Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            const urduCat = showUrdu && cat !== 'All' ? categoryUrduMap[cat] : undefined;
            const count = categoryCountMap[cat] ?? 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold whitespace-nowrap transition border shrink-0 ${
                  active
                    ? 'bg-[#0F6B4E] text-white border-[#0F6B4E] shadow-sm'
                    : 'bg-white text-[#42524A] border-[#CFDAD2] hover:border-[#0F6B4E]/45 hover:text-[#0F6B4E]'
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
                    active ? 'bg-white/20 text-white' : 'bg-[#EDF1EA] text-[#42524A]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tenant-Configured Promo Banner (rendered only when configured in DB) */}
      {activePromo && (
        <div>
          <div
            onClick={() => setPromoIdx((i) => (i + 1) % promos.length)}
            className="rounded-[16px] p-4 sm:p-5 text-white relative overflow-hidden shadow-card cursor-pointer select-none"
            style={{
              background: `linear-gradient(135deg, ${activePromo.bgFrom || '#0E2F24'} 0%, ${activePromo.bgTo || '#0F6B4E'} 100%)`,
            }}
          >
            <p className="text-[11px] font-semibold text-[#F7EFE1] tracking-wide">
              {activePromo.tag}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight mt-0.5 whitespace-pre-line">
              {activePromo.title}
            </h2>
            {activePromo.badge && (
              <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#F7EFE1] text-[#0E2F24]">
                {activePromo.badge}
              </span>
            )}
          </div>
          {promos.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-2">
              {promos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPromoIdx(idx)}
                  aria-label={`Promo slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === promoIdx ? 'w-5 bg-[#0F6B4E]' : 'w-1.5 bg-[#CFDAD2]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dish Catalog Grids */}
      {filteredMenu.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-[16px] border border-dashed border-[#B6C5BA]">
          <SearchX className="w-9 h-9 mx-auto text-[#8E9B93] mb-2" />
          <p className="text-sm font-bold text-[#0E1F18]">No dishes match your search</p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory('All');
            }}
            className="mt-2.5 px-4 py-1.5 rounded-full bg-[#0F6B4E] text-white text-xs font-bold hover:bg-[#0B523B] transition"
          >
            Reset Filters
          </button>
        </div>
      ) : groupedSections ? (
        <div className="space-y-5">
          {groupedSections.map((section) => {
            const offset = runningOffset;
            runningOffset += section.items.length;
            const sectionUrdu = showUrdu ? categoryUrduMap[section.name] : undefined;
            return (
              <section key={section.name} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-[15px] sm:text-base font-extrabold text-[#0E1F18] tracking-tight truncate">
                      {section.name}
                    </h2>
                    {sectionUrdu && (
                      <span
                        dir="rtl"
                        className="font-urdu text-[16px] leading-[1.4] text-[#0F6B4E]"
                      >
                        {sectionUrdu}
                      </span>
                    )}
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#E6F1EB] text-[#0F6B4E] text-[10.5px] font-bold tabular-nums shrink-0">
                    {section.items.length}
                  </span>
                </div>
                {renderGrid(section.items, offset)}
              </section>
            );
          })}
        </div>
      ) : (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[15px] sm:text-base font-extrabold text-[#0E1F18] tracking-tight">
              {selectedCategory === 'All' ? 'Search Results' : selectedCategory}
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F1EB] text-[#0F6B4E] text-[10.5px] font-bold tabular-nums">
              {filteredMenu.length}
            </span>
          </div>
          {renderGrid(filteredMenu, 0)}
        </section>
      )}
    </div>
  );
}
