'use client';

import React from 'react';
import { Plus, Search } from 'lucide-react';
import { MenuItem } from '@/features/menu';
import { TenantConfig } from '@/features/tenants';

interface PosCatalogGridProps {
  tenant: TenantConfig;
  posSelectedTable: string;
  query: string;
  onQueryChange: (q: string) => void;
  categories: string[];
  category: string;
  onCategoryChange: (c: string) => void;
  menuFiltered: MenuItem[];
  hasOptions: (item: MenuItem) => boolean;
  getItemPrice: (item: MenuItem) => number;
  formatMoney: (amount: number) => string;
  onSelectDish: (item: MenuItem) => void;
}

export function PosCatalogGrid({
  tenant,
  posSelectedTable,
  query,
  onQueryChange,
  categories,
  category,
  onCategoryChange,
  menuFiltered,
  hasOptions,
  getItemPrice,
  formatMoney,
  onSelectDish,
}: PosCatalogGridProps) {
  return (
    <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm">
      <h3 className="text-base font-extrabold text-slate-900 mb-1">
        2. Quick-Add Dishes to {posSelectedTable}
      </h3>
      <p className="text-xs text-slate-500 mb-3">
        Tap a dish to add it to the bill. Dishes with portions or add-ons open a picker.
      </p>

      <div className="flex flex-col sm:flex-row gap-2.5 mb-3.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search dishes..."
            aria-label="Search dishes"
            className="w-full pl-9 pr-3 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onCategoryChange(c)}
              className={`px-3 min-h-[44px] rounded-xl text-[11px] font-bold whitespace-nowrap border transition ${
                category === c
                  ? 'border-transparent'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              style={
                category === c
                  ? {
                      backgroundColor: 'var(--tenant-primary, #0B2559)',
                      color: 'var(--tenant-on-primary, #FFFFFF)',
                    }
                  : {}
              }
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {menuFiltered.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={!item.available}
            onClick={() => onSelectDish(item)}
            className={`min-h-[64px] p-3 rounded-2xl border text-left flex items-center justify-between gap-2.5 transition ${
              item.available
                ? 'bg-slate-50/60 hover:bg-white border-slate-200 hover:shadow-sm'
                : 'bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed'
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 truncate">{item.name}</p>
              <p
                className="text-xs font-bold mt-0.5 tabular-nums"
                style={{ color: tenant.accent }}
              >
                {formatMoney(getItemPrice(item))}
                {hasOptions(item) && (
                  <span className="ml-1.5 text-[10px] font-bold text-slate-400">• options</span>
                )}
                {!item.available && (
                  <span className="ml-1.5 text-[10px] text-rose-600">Sold out</span>
                )}
              </p>
            </div>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--tenant-primary, #0B2559)',
                color: 'var(--tenant-on-primary, #FFFFFF)',
              }}
            >
              <Plus className="w-4 h-4" />
            </div>
          </button>
        ))}
        {menuFiltered.length === 0 && (
          <p className="col-span-full text-center text-xs text-slate-400 py-6">
            No dishes match.
          </p>
        )}
      </div>
    </div>
  );
}
