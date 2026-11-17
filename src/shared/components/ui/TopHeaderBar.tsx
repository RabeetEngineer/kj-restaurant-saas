'use client';

import React from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Building2,
  Smartphone,
  ChefHat,
  CreditCard,
  BarChart3,
  ShieldCheck,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders } from '@/features/orders';

export type ActiveModuleTab = 'customer' | 'kitchen' | 'pos' | 'admin';

interface TopHeaderBarProps {
  activeTab: ActiveModuleTab;
  onSelectTab: (tab: ActiveModuleTab) => void;
}

export function TopHeaderBar({ activeTab, onSelectTab }: TopHeaderBarProps) {
  const { tenants, tenantId, tenant, setTenantId } = useTenant();
  const { cartTotals, activeKitchenCount, openBillsCount } = useOrders();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* Left: Brand Identity + Live White-Label Switcher */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-base shadow-sm shrink-0 transition-colors overflow-hidden"
                style={{ backgroundColor: tenant.primary }}
              >
                {tenant.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={tenant.logoUrl}
                    alt={`${tenant.name} logo`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  tenant.logoText
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900">
                    {tenant.name}
                  </h1>
                  <span
                    className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: tenant.accent }}
                  >
                    <Sparkles className="w-3 h-3" /> Live SaaS
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">{tenant.tagline}</p>
              </div>
            </div>

            {/* White-Label Client Demo Switcher Dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <Building2 className="w-3.5 h-3.5 text-slate-500 ml-1.5 hidden sm:block" />
              <select
                aria-label="Switch White-Label Brand Demo"
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-700 pr-2 py-1 focus:outline-none cursor-pointer"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    Demo: {t.name} ({t.currency})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right: Connected App Modules Navigation Pills */}
          <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
            <button
              onClick={() => onSelectTab('customer')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'customer'
                  ? 'text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
              style={activeTab === 'customer' ? { backgroundColor: tenant.primary } : {}}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>1. QR Menu</span>
              {cartTotals.count > 0 && (
                <span
                  className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: tenant.accent }}
                >
                  {cartTotals.count}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab('kitchen')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'kitchen'
                  ? 'text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
              style={activeTab === 'kitchen' ? { backgroundColor: tenant.primary } : {}}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>2. Kitchen KDS</span>
              {activeKitchenCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                  {activeKitchenCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab('pos')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'pos'
                  ? 'text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
              style={activeTab === 'pos' ? { backgroundColor: tenant.primary } : {}}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>3. Counter POS</span>
              {openBillsCount > 0 && (
                <span
                  className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: tenant.accent }}
                >
                  {openBillsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab('admin')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'admin'
                  ? 'text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
              style={activeTab === 'admin' ? { backgroundColor: tenant.primary } : {}}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>4. Owner & QR</span>
            </button>

            <Link
              href="/agency"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-slate-900 text-white hover:bg-slate-800 transition-all"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Agency Hub</span>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
