'use client';

import React from 'react';
import { Search, UtensilsCrossed, ShoppingBag, Bike, LayoutGrid, CreditCard, X } from 'lucide-react';
import { BrandLogo, ThemeToggle, LanguageToggle } from '@/components/ui';
import type { TenantConfig } from '@/features/tenants';

export type PosOrderType = 'Dine-In' | 'Takeaway' | 'Delivery';
export type PosViewTab = 'terminal' | 'tables';

interface PosTopBarProps {
  tenant: TenantConfig;
  cashierName: string;
  orderType: PosOrderType;
  onOrderTypeChange: (type: PosOrderType) => void;
  activeTab: PosViewTab;
  onTabChange: (tab: PosViewTab) => void;
  query: string;
  onQueryChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  activeOrdersCount: number;
}

const ORDER_TYPES: Array<{ id: PosOrderType; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'Dine-In', label: 'Dine-In', icon: UtensilsCrossed },
  { id: 'Takeaway', label: 'Takeaway', icon: ShoppingBag },
  { id: 'Delivery', label: 'Delivery', icon: Bike },
];

export function PosTopBar({
  tenant,
  cashierName,
  orderType,
  onOrderTypeChange,
  activeTab,
  onTabChange,
  query,
  onQueryChange,
  searchInputRef,
  activeOrdersCount,
}: PosTopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-[#111A2E] border-b border-[#E2E8F0] dark:border-[#1E293B] shadow-sm">
      <div className="px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: BrandLogo + Cashier + Live status */}
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo
            logoUrl={tenant.logoUrl}
            tenantName={tenant.name || 'Karobar Jadeed POS'}
            size="sm"
          />
          <div className="hidden sm:flex flex-col leading-tight border-s border-[#E2E8F0] dark:border-[#1E293B] ps-3">
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[140px]">
              {cashierName}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#10B981]">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              Live • Online
            </span>
          </div>
        </div>

        {/* Center: View Tabs (mobile/quick switch) + Order Type Segmented Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label="POS workspace view"
            className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'terminal'}
              onClick={() => onTabChange('terminal')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[34px] ${
                activeTab === 'terminal'
                  ? 'bg-[#10B981] text-white shadow-sm'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Order</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tables'}
              onClick={() => onTabChange('tables')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[34px] ${
                activeTab === 'tables'
                  ? 'bg-[#10B981] text-white shadow-sm'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Tables</span>
              {activeOrdersCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums leading-none ${
                    activeTab === 'tables'
                      ? 'bg-white/25 text-white'
                      : 'bg-[#F59E0B] text-white'
                  }`}
                >
                  {activeOrdersCount}
                </span>
              )}
            </button>
          </div>

          <div
            role="group"
            aria-label="Order type"
            className="hidden xl:inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B]"
          >
            {ORDER_TYPES.map((t) => {
              const Icon = t.icon;
              const active = orderType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOrderTypeChange(t.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[34px] ${
                    active
                      ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Search (F1) + ThemeToggle + LanguageToggle */}
        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          {activeTab === 'terminal' && (
            <div className="relative flex-1 sm:w-56 md:w-64 max-w-xs">
              <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search dishes... (F1)"
                aria-label="Search menu dishes"
                className="w-full min-h-[38px] ps-9 pe-12 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B] text-xs font-medium text-slate-900 dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Clear search"
                  className="absolute end-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#64748B] hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="hidden md:inline-flex absolute end-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white dark:bg-[#111A2E] border border-[#E2E8F0] dark:border-[#1E293B] text-[10px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                  F1
                </kbd>
              )}
            </div>
          )}

          <ThemeToggle defaultTheme="light" compact />
          <LanguageToggle compact />
        </div>
      </div>

      {/* Compact order-type row for viewports narrower than xl */}
      <div className="xl:hidden px-3 sm:px-5 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {ORDER_TYPES.map((t) => {
          const Icon = t.icon;
          const active = orderType === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onOrderTypeChange(t.id)}
              aria-pressed={active}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[34px] border ${
                active
                  ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] border-transparent shadow-sm'
                  : 'bg-[#F8FAFC] dark:bg-[#0B1220] text-[#64748B] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#1E293B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
