'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Check,
  ChefHat,
  ChevronDown,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  MapPin,
  Palette,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  QrCode,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Utensils,
} from 'lucide-react';
import {
  FeatureFlags,
  MenuThemeId,
  STOREFRONT_THEMES,
  TenantConfig,
} from '@/features/tenants';
import { EmptyState } from '@/shared/components/ui/states';

type StatusFilter = 'all' | 'active' | 'suspended';

interface AgencyWorkbenchProps {
  tenants: TenantConfig[];
  selectedTenantId: string | null;
  globalSearch: string;
  onSelectTenantId: (id: string) => void;
  onEnterSupportMode: (tenant: TenantConfig) => void;
  onAddNew: () => void;
  onEdit: (tenant: TenantConfig, tab?: 'brand' | 'account') => void;
  onRequestSuspendToggle: (tenant: TenantConfig) => void;
  onRequestDelete: (tenant: TenantConfig) => void;
  onRequestClearOrders?: (tenant: TenantConfig) => void;
  onSetMenuTheme: (tenant: TenantConfig, theme: MenuThemeId) => Promise<void> | void;
  onToggleTableQr: (tenant: TenantConfig) => Promise<void> | void;
  onTogglePosKds: (tenant: TenantConfig) => Promise<void> | void;
  onToggleFeatureFlag: (
    tenant: TenantConfig,
    flag: keyof FeatureFlags,
    label: string
  ) => Promise<void> | void;
}

const FEATURE_FLAG_DEFS: Array<{
  key: keyof FeatureFlags;
  label: string;
  description: string;
  icon: typeof Utensils;
}> = [
  {
    key: 'enable_portions',
    label: 'Portions',
    description: 'Half / Full / Family sizing',
    icon: Utensils,
  },
  {
    key: 'enable_addons',
    label: 'Add-Ons',
    description: 'Extras, sauces & toppings',
    icon: Layers,
  },
  {
    key: 'enable_delivery',
    label: 'Delivery',
    description: 'Online delivery checkout',
    icon: Truck,
  },
  {
    key: 'enable_split_bill',
    label: 'Split Bill',
    description: 'Multi-tender POS settlement',
    icon: Receipt,
  },
  {
    key: 'dual_language_urdu',
    label: 'Urdu (Nastaleeq)',
    description: 'Bilingual dish names & labels',
    icon: Globe,
  },
];

function countActiveModules(t: TenantConfig): number {
  let count = 0;
  if (t.enableTableQr ?? t.enable_table_qr) count += 1;
  if (t.enablePosKds ?? t.enable_pos_kds) count += 1;
  if (t.featureFlags.enable_portions) count += 1;
  if (t.featureFlags.enable_addons) count += 1;
  if (t.featureFlags.enable_delivery) count += 1;
  if (t.featureFlags.enable_split_bill) count += 1;
  if (t.featureFlags.dual_language_urdu) count += 1;
  return count;
}

const TOTAL_MODULES = 7;

function TenantAvatar({
  tenant,
  size = 'md',
}: {
  tenant: TenantConfig;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeCls =
    size === 'lg'
      ? 'w-14 h-14 rounded-[14px] text-lg'
      : size === 'sm'
      ? 'w-9 h-9 rounded-[9px] text-xs'
      : 'w-11 h-11 rounded-[11px] text-sm';

  return (
    <div
      className={`${sizeCls} bg-[#E6F1EB] dark:bg-[#173025] border border-[#C5DDD1] dark:border-[#2C5542] text-[#0F6B4E] dark:text-[#A7DEC4] font-extrabold flex items-center justify-center shrink-0 overflow-hidden shadow-sm`}
    >
      {tenant.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tenant.logoUrl}
          alt={tenant.name}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{tenant.logoText || tenant.name.slice(0, 2).toUpperCase() || 'KJ'}</span>
      )}
    </div>
  );
}

function CopySlugPill({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      await navigator.clipboard.writeText(`${origin}/m/${slug}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={`Copy storefront link for ${slug}`}
      className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
        copied
          ? 'bg-[#E7F3EC] border-[#BBDDC8] text-[#1B6B46]'
          : 'bg-[#F4F8F5] dark:bg-[#1B2A23] border-[#D4E0D8] dark:border-[#25372E] text-[#0F6B4E] dark:text-[#A7DEC4] hover:border-[#0F6B4E]/50'
      }`}
    >
      <span className="truncate max-w-[180px]">/m/{slug}</span>
      {copied ? (
        <>
          <Check className="w-3 h-3 shrink-0" />
          <span>Copied!</span>
        </>
      ) : (
        <Copy className="w-3 h-3 shrink-0 opacity-75" />
      )}
    </button>
  );
}

function ToggleSwitch({
  enabled,
  label,
}: {
  enabled: boolean;
  label: string;
}) {
  return (
    <span
      aria-hidden="true"
      title={`${label}: ${enabled ? 'ON' : 'OFF'}`}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
        enabled
          ? 'bg-[#0F6B4E] border-[#0F6B4E]'
          : 'bg-[#E2E8F0] dark:bg-[#25372E] border-[#CBD5E1] dark:border-[#334B3F]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
          enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
        }`}
      />
    </span>
  );
}

export function AgencyWorkbench({
  tenants,
  selectedTenantId,
  globalSearch,
  onSelectTenantId,
  onEnterSupportMode,
  onAddNew,
  onEdit,
  onRequestSuspendToggle,
  onRequestDelete,
  onRequestClearOrders,
  onSetMenuTheme,
  onToggleTableQr,
  onTogglePosKds,
  onToggleFeatureFlag,
}: AgencyWorkbenchProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [localFilter, setLocalFilter] = useState('');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [dangerMenuOpen, setDangerMenuOpen] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    if (!dangerMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target;
      if (target instanceof Element && target.closest('[data-danger-menu="true"]')) return;
      setDangerMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDangerMenuOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [dangerMenuOpen]);

  const counts = useMemo(() => {
    const active = tenants.filter((t) => t.isActive).length;
    return {
      all: tenants.length,
      active,
      suspended: tenants.length - active,
    };
  }, [tenants]);

  const combinedQuery = (localFilter || globalSearch).trim().toLowerCase();

  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' ? t.isActive : !t.isActive);
      const matchesQuery =
        combinedQuery === '' ||
        t.name.toLowerCase().includes(combinedQuery) ||
        t.slug.toLowerCase().includes(combinedQuery) ||
        t.city.toLowerCase().includes(combinedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [tenants, statusFilter, combinedQuery]);

  // Auto-select first matching tenant if current selection is missing/filtered out
  const selectedTenant = useMemo(() => {
    if (selectedTenantId) {
      const exact = filteredTenants.find((t) => t.id === selectedTenantId);
      if (exact) return exact;
    }
    return filteredTenants[0] ?? null;
  }, [filteredTenants, selectedTenantId]);

  useEffect(() => {
    if (!selectedTenantId && filteredTenants.length > 0) {
      onSelectTenantId(filteredTenants[0].id);
    }
  }, [selectedTenantId, filteredTenants, onSelectTenantId]);

  useEffect(() => {
    setDangerMenuOpen(false);
  }, [selectedTenant?.id]);

  const runModuleAction = async (key: string, fn: () => Promise<void> | void) => {
    if (busyKey === key) return;
    setBusyKey(key);
    try {
      await fn();
    } finally {
      setBusyKey(null);
    }
  };

  if (tenants.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <EmptyState
          icon={<Building2 className="w-7 h-7" />}
          title="No client restaurants yet"
          description="Onboard your first restaurant client to configure branding, themes, owner login, and live POS/KDS modules."
          action={
            <button
              type="button"
              onClick={onAddNew}
              className="h-10 px-4 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Onboard First Restaurant</span>
            </button>
          }
        />
      </div>
    );
  }

  const activeThemeMeta = selectedTenant
    ? STOREFRONT_THEMES.find((opt) => opt.id === selectedTenant.menuTheme) ?? STOREFRONT_THEMES[0]
    : null;
  const tableQrEnabled = Boolean(
    selectedTenant && (selectedTenant.enableTableQr ?? selectedTenant.enable_table_qr)
  );
  const posKdsEnabled = Boolean(
    selectedTenant && (selectedTenant.enablePosKds ?? selectedTenant.enable_pos_kds)
  );

  return (
    <div className="flex flex-col lg:flex-row lg:h-full min-h-0 bg-[#F1F3EE] dark:bg-[#0D1512]">
      {/* ================================================================
          LEFT PANE: Restaurants & Clients Master List (~33–35%)
         ================================================================ */}
      <section
        aria-label="Restaurants and clients list"
        className={`${
          mobileShowDetail ? 'hidden lg:flex' : 'flex'
        } flex-col lg:w-[34%] xl:w-[33%] lg:max-w-[440px] lg:min-w-[320px] shrink-0 bg-white dark:bg-[#14201B] lg:border-r border-[#DCE5DE] dark:border-[#25372E] min-h-0`}
      >
        {/* Left Pane Header + Status Pills + Inline Filter */}
        <div className="px-4 pt-4 pb-3 border-b border-[#E3EAE5] dark:border-[#25372E] space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] tracking-tight leading-tight">
                Restaurants &amp; Clients
              </h2>
              <p className="text-[11px] font-medium text-[#64736B] dark:text-[#9AA89F] mt-0.5 tabular-nums">
                {counts.active} active · {counts.suspended} suspended
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F1EB] dark:bg-[#173025] text-[#0F6B4E] dark:text-[#A7DEC4] text-[11px] font-extrabold tabular-nums">
              {counts.all}
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Filter restaurants by status"
            className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-[#F1F4F0] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E]"
          >
            {(['all', 'active', 'suspended'] as StatusFilter[]).map((st) => {
              const active = statusFilter === st;
              const label =
                st === 'all' ? 'All' : st === 'active' ? 'Active' : 'Suspended';
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(st)}
                  className={`h-8 rounded-[8px] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
                    active
                      ? 'bg-white dark:bg-[#14201B] text-[#0F6B4E] dark:text-[#E6F1EB] shadow-sm border border-[#DCE5DE] dark:border-[#2C4639]'
                      : 'text-[#64736B] dark:text-[#9AA89F] hover:text-[#0E1F18] dark:hover:text-[#F2F5F0]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-md leading-none ${
                      active
                        ? 'bg-[#E6F1EB] text-[#0F6B4E]'
                        : 'bg-[#E3E8DF] dark:bg-[#0D1512] text-[#64736B] dark:text-[#9AA89F]'
                    }`}
                  >
                    {counts[st]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localFilter}
              onChange={(e) => setLocalFilter(e.target.value)}
              placeholder="Quick filter list..."
              aria-label="Quick filter restaurants list"
              className="w-full h-9 pl-8 pr-3 rounded-[9px] bg-[#F6F8F5] dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] text-xs text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E] focus:bg-white transition"
            />
          </div>
        </div>

        {/* Scrollable Master Card List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
          {filteredTenants.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#CFDAD2] dark:border-[#25372E] p-6 text-center space-y-2 my-4">
              <p className="text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0]">
                No matching restaurants
              </p>
              <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F]">
                Try clearing your search or switching the status tab.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLocalFilter('');
                  setStatusFilter('all');
                }}
                className="mt-1 h-8 px-3 rounded-[8px] bg-[#E6F1EB] text-[#0F6B4E] text-[11px] font-bold hover:bg-[#D5E9DE] transition"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredTenants.map((t) => {
              const isSelected = selectedTenant?.id === t.id;
              const activeMods = countActiveModules(t);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onSelectTenantId(t.id);
                    setMobileShowDetail(true);
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full text-left rounded-[13px] border p-3 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35 ${
                    isSelected
                      ? 'bg-[#F0F7F3] dark:bg-[#173025] border-[#0F6B4E] shadow-[0_2px_10px_-4px_rgba(15,107,78,0.28)]'
                      : 'bg-white dark:bg-[#14201B] border-[#E3EAE5] dark:border-[#25372E] hover:border-[#A9C6B7] hover:bg-[#F8FAF8] dark:hover:bg-[#1A2922]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <TenantAvatar tenant={t} size="md" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13.5px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] truncate leading-tight">
                          {t.name}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 border ${
                            t.isActive
                              ? 'bg-[#E7F3EC] text-[#1B6B46] border-[#BBDDC8]'
                              : 'bg-[#FAF1E2] text-[#9A6619] border-[#EAD3AC]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              t.isActive ? 'bg-[#1E7A50]' : 'bg-[#C48A32]'
                            }`}
                          />
                          {t.isActive ? 'Active' : 'Paused'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64736B] dark:text-[#9AA89F]">
                        {t.city && (
                          <span className="inline-flex items-center gap-0.5 truncate max-w-[140px]">
                            <MapPin className="w-3 h-3 shrink-0 opacity-75" />
                            <span className="truncate">{t.city}</span>
                          </span>
                        )}
                        <span className="font-semibold text-[#0F6B4E] dark:text-[#A7DEC4] truncate">
                          /m/{t.slug}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 text-[10.5px] font-semibold text-[#55665E] dark:text-[#9AA89F] tabular-nums">
                        <span>
                          {activeMods}/{TOTAL_MODULES} modules active
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md bg-[#F1F5F2] dark:bg-[#0D1512] border border-[#E3EAE5] dark:border-[#25372E] text-[10px]">
                          {t.currency} · {t.taxRate}%
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Pinned Bottom Onboard Button */}
        <div className="p-3 border-t border-[#E3EAE5] dark:border-[#25372E] bg-[#FAFBF9] dark:bg-[#111C17] shrink-0">
          <button
            type="button"
            onClick={onAddNew}
            className="w-full h-10 rounded-[11px] border border-dashed border-[#8DB8A4] dark:border-[#34644E] bg-[#F4F8F5] dark:bg-[#173025]/50 hover:bg-[#E6F1EB] dark:hover:bg-[#173025] text-[#0F6B4E] dark:text-[#A7DEC4] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30"
          >
            <Plus className="w-4 h-4" />
            <span>Onboard New Client</span>
          </button>
        </div>
      </section>

      {/* ================================================================
          RIGHT PANE: Selected Tenant Detail Workbench (~65–67%)
         ================================================================ */}
      <section
        aria-label="Selected restaurant details"
        className={`${
          mobileShowDetail ? 'flex' : 'hidden lg:flex'
        } flex-1 flex-col min-w-0 min-h-0 p-3 sm:p-5`}
      >
        {!selectedTenant ? (
          <div className="flex-1 bg-white dark:bg-[#14201B] rounded-[18px] border border-[#DCE5DE] dark:border-[#25372E] flex items-center justify-center p-8 shadow-card">
            <EmptyState
              icon={<Building2 className="w-6 h-6" />}
              title="Select a restaurant"
              description="Choose a client restaurant from the left list to manage modules, themes, owner logins, and support access."
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-[#14201B] rounded-[18px] border border-[#DCE5DE] dark:border-[#25372E] shadow-card overflow-hidden">
            {/* Mobile Back Button */}
            <div className="lg:hidden px-4 py-2.5 border-b border-[#E3EAE5] dark:border-[#25372E] bg-[#F7FAF8] dark:bg-[#111C17] flex items-center">
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F6B4E] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Restaurants</span>
              </button>
            </div>

            {/* Scrollable Detail Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 min-h-0">
              {/* 1. Tenant Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E3EAE5] dark:border-[#25372E]">
                <div className="flex items-start gap-4 min-w-0">
                  <TenantAvatar tenant={selectedTenant} size="lg" />
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] tracking-[-0.02em] leading-tight">
                        {selectedTenant.name}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border ${
                          selectedTenant.isActive
                            ? 'bg-[#E7F3EC] text-[#1B6B46] border-[#BBDDC8]'
                            : 'bg-[#FAF1E2] text-[#9A6619] border-[#EAD3AC]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            selectedTenant.isActive ? 'bg-[#1E7A50]' : 'bg-[#C48A32]'
                          }`}
                        />
                        {selectedTenant.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <CopySlugPill slug={selectedTenant.slug} />
                      {selectedTenant.city && (
                        <span className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[#F4F8F5] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E] text-[11px] font-semibold text-[#42524A] dark:text-[#C5D1C9]">
                          <MapPin className="w-3 h-3 text-[#64736B]" />
                          {selectedTenant.city}
                        </span>
                      )}
                      <span className="inline-flex items-center h-7 px-2.5 rounded-full bg-[#F4F8F5] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E] text-[11px] font-semibold text-[#42524A] dark:text-[#C5D1C9] tabular-nums">
                        {selectedTenant.currency}
                      </span>
                      <span className="inline-flex items-center h-7 px-2.5 rounded-full bg-[#F4F8F5] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E] text-[11px] font-semibold text-[#42524A] dark:text-[#C5D1C9] tabular-nums">
                        Tax Rate: {selectedTenant.taxRate}%
                      </span>
                      {selectedTenant.serviceChargeRate > 0 && (
                        <span className="inline-flex items-center h-7 px-2.5 rounded-full bg-[#F4F8F5] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E] text-[11px] font-semibold text-[#42524A] dark:text-[#C5D1C9] tabular-nums">
                          Service: {selectedTenant.serviceChargeRate}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Quick Launch Grid (4 prominent cards) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64736B] dark:text-[#9AA89F]">
                    Quick Launch (Support Mode)
                  </p>
                  <span className="text-[11px] text-[#64736B] dark:text-[#9AA89F] hidden sm:inline">
                    Opens locked to <strong>{selectedTenant.name}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                  <Link
                    href={`/pos?tenant=${encodeURIComponent(selectedTenant.id)}`}
                    onClick={() => onEnterSupportMode(selectedTenant)}
                    className="group rounded-[13px] border border-[#CFDAD2] dark:border-[#25372E] bg-[#FAFBF9] dark:bg-[#0D1512] hover:bg-[#E6F1EB]/70 dark:hover:bg-[#173025] hover:border-[#0F6B4E] p-3.5 flex items-center gap-3 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35"
                  >
                    <span className="w-10 h-10 rounded-[10px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] group-hover:border-[#0F6B4E]/40 text-[#0F6B4E] flex items-center justify-center shrink-0 shadow-sm">
                      <CreditCard className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] leading-tight">
                        POS
                      </p>
                      <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] truncate">
                        Billing terminal
                      </p>
                    </div>
                  </Link>

                  <Link
                    href={`/kitchen?tenant=${encodeURIComponent(selectedTenant.id)}`}
                    onClick={() => onEnterSupportMode(selectedTenant)}
                    className="group rounded-[13px] border border-[#CFDAD2] dark:border-[#25372E] bg-[#FAFBF9] dark:bg-[#0D1512] hover:bg-[#E6F1EB]/70 dark:hover:bg-[#173025] hover:border-[#0F6B4E] p-3.5 flex items-center gap-3 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35"
                  >
                    <span className="w-10 h-10 rounded-[10px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] group-hover:border-[#0F6B4E]/40 text-[#0F6B4E] flex items-center justify-center shrink-0 shadow-sm">
                      <ChefHat className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] leading-tight truncate">
                        Kitchen (KDS)
                      </p>
                      <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] truncate">
                        Live tickets
                      </p>
                    </div>
                  </Link>

                  <Link
                    href={`/admin?tenant=${encodeURIComponent(selectedTenant.id)}`}
                    onClick={() => onEnterSupportMode(selectedTenant)}
                    className="group rounded-[13px] border border-[#CFDAD2] dark:border-[#25372E] bg-[#FAFBF9] dark:bg-[#0D1512] hover:bg-[#E6F1EB]/70 dark:hover:bg-[#173025] hover:border-[#0F6B4E] p-3.5 flex items-center gap-3 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35"
                  >
                    <span className="w-10 h-10 rounded-[10px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] group-hover:border-[#0F6B4E]/40 text-[#0F6B4E] flex items-center justify-center shrink-0 shadow-sm">
                      <Settings className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] leading-tight">
                        Admin
                      </p>
                      <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] truncate">
                        Menu &amp; staff
                      </p>
                    </div>
                  </Link>

                  <Link
                    href={`/m/${selectedTenant.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-[13px] bg-[#0F6B4E] hover:bg-[#0B523B] border border-[#0F6B4E] p-3.5 flex items-center gap-3 text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/40"
                  >
                    <span className="w-10 h-10 rounded-[10px] bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0">
                      <ExternalLink className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold leading-tight">
                        Live Menu
                      </p>
                      <p className="text-[11px] text-[#DCEAE3] truncate">
                        Open storefront
                      </p>
                    </div>
                  </Link>
                </div>
              </div>

              {/* 3. Active Storefront Theme Card */}
              <div className="rounded-[14px] border border-[#DCE5DE] dark:border-[#25372E] bg-[#F7FAF8] dark:bg-[#0D1512] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[10px] bg-[#E6F1EB] dark:bg-[#173025] border border-[#C5DDD1] dark:border-[#2C5542] text-[#0F6B4E] flex items-center justify-center shrink-0">
                    <Palette className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] flex items-center gap-1.5">
                      <span>Active Storefront Theme</span>
                      {activeThemeMeta && (
                        <span className="inline-flex items-center gap-1 ml-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/10"
                            style={{ backgroundColor: activeThemeMeta.bgPreview }}
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/10"
                            style={{ backgroundColor: activeThemeMeta.accentPreview }}
                          />
                        </span>
                      )}
                    </p>
                    <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F] mt-0.5 truncate">
                      {activeThemeMeta?.subtitle || 'Choose the live visual style for customer QR menus.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  <select
                    value={selectedTenant.menuTheme}
                    disabled={busyKey === `theme:${selectedTenant.id}`}
                    onChange={(e) =>
                      void runModuleAction(`theme:${selectedTenant.id}`, () =>
                        onSetMenuTheme(selectedTenant, e.target.value as MenuThemeId)
                      )
                    }
                    aria-label={`Storefront theme for ${selectedTenant.name}`}
                    className="h-10 px-3 min-w-[200px] rounded-[10px] border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/25 focus:border-[#0F6B4E] disabled:opacity-60"
                  >
                    {STOREFRONT_THEMES.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}
                      </option>
                    ))}
                  </select>

                  <Link
                    href={`/m/${selectedTenant.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-3.5 rounded-[10px] border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] hover:border-[#0F6B4E] hover:text-[#0F6B4E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center gap-1.5 whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30"
                  >
                    <span>Preview Live</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* 4. Feature Modules & Toggles (2-column grid) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64736B] dark:text-[#9AA89F]">
                    Feature Modules &amp; Toggles
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F6B4E] dark:text-[#A7DEC4] tabular-nums">
                    <Sparkles className="w-3 h-3" />
                    {countActiveModules(selectedTenant)} of {TOTAL_MODULES} enabled
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {/* Table QR */}
                  <button
                    type="button"
                    disabled={busyKey === `qr:${selectedTenant.id}`}
                    onClick={() =>
                      void runModuleAction(`qr:${selectedTenant.id}`, () =>
                        onToggleTableQr(selectedTenant)
                      )
                    }
                    className={`rounded-[12px] border p-3.5 flex items-center justify-between gap-3 text-left transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 disabled:opacity-60 ${
                      tableQrEnabled
                        ? 'bg-[#F2F8F4] dark:bg-[#173025]/70 border-[#BBDDC8] dark:border-[#2C5542]'
                        : 'bg-white dark:bg-[#14201B] border-[#E3EAE5] dark:border-[#25372E] hover:border-[#CFDAD2]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-[9px] flex items-center justify-center shrink-0 ${
                          tableQrEnabled
                            ? 'bg-[#0F6B4E] text-white'
                            : 'bg-[#F1F4F0] dark:bg-[#1B2A23] text-[#64736B]'
                        }`}
                      >
                        <QrCode className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] truncate">
                          Table QR
                        </p>
                        <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] truncate">
                          Dine-in scan ordering &amp; badges
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch enabled={tableQrEnabled} label="Table QR" />
                  </button>

                  {/* POS & KDS */}
                  <button
                    type="button"
                    disabled={busyKey === `pos:${selectedTenant.id}`}
                    onClick={() =>
                      void runModuleAction(`pos:${selectedTenant.id}`, () =>
                        onTogglePosKds(selectedTenant)
                      )
                    }
                    className={`rounded-[12px] border p-3.5 flex items-center justify-between gap-3 text-left transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 disabled:opacity-60 ${
                      posKdsEnabled
                        ? 'bg-[#F2F8F4] dark:bg-[#173025]/70 border-[#BBDDC8] dark:border-[#2C5542]'
                        : 'bg-white dark:bg-[#14201B] border-[#E3EAE5] dark:border-[#25372E] hover:border-[#CFDAD2]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-[9px] flex items-center justify-center shrink-0 ${
                          posKdsEnabled
                            ? 'bg-[#0F6B4E] text-white'
                            : 'bg-[#F1F4F0] dark:bg-[#1B2A23] text-[#64736B]'
                        }`}
                      >
                        <ShoppingBag className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] truncate">
                          POS &amp; KDS
                        </p>
                        <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] truncate">
                          Counter billing &amp; live kitchen display
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch enabled={posKdsEnabled} label="POS & KDS" />
                  </button>

                  {/* Feature Flags */}
                  {FEATURE_FLAG_DEFS.map((def) => {
                    const Icon = def.icon;
                    const enabled = Boolean(selectedTenant.featureFlags[def.key]);
                    const actionKey = `flag:${selectedTenant.id}:${def.key}`;
                    return (
                      <button
                        key={def.key}
                        type="button"
                        disabled={busyKey === actionKey}
                        onClick={() =>
                          void runModuleAction(actionKey, () =>
                            onToggleFeatureFlag(selectedTenant, def.key, def.label)
                          )
                        }
                        className={`rounded-[12px] border p-3.5 flex items-center justify-between gap-3 text-left transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 disabled:opacity-60 ${
                          enabled
                            ? 'bg-[#F2F8F4] dark:bg-[#173025]/70 border-[#BBDDC8] dark:border-[#2C5542]'
                            : 'bg-white dark:bg-[#14201B] border-[#E3EAE5] dark:border-[#25372E] hover:border-[#CFDAD2]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-[9px] flex items-center justify-center shrink-0 ${
                              enabled
                                ? 'bg-[#0F6B4E] text-white'
                                : 'bg-[#F1F4F0] dark:bg-[#1B2A23] text-[#64736B]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] truncate">
                              {def.label}
                            </p>
                            <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] truncate">
                              {def.description}
                            </p>
                          </div>
                        </div>
                        <ToggleSwitch enabled={enabled} label={def.label} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 5. Pinned Bottom Action Bar */}
            <div className="px-5 py-3.5 border-t border-[#E3EAE5] dark:border-[#25372E] bg-[#F7FAF8] dark:bg-[#111C17] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(selectedTenant, 'brand')}
                  className="h-9 px-3.5 rounded-[10px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] hover:border-[#0F6B4E] hover:text-[#0F6B4E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </button>

                <button
                  type="button"
                  onClick={() => onEdit(selectedTenant, 'account')}
                  className="h-9 px-3.5 rounded-[10px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] hover:border-[#0F6B4E] hover:text-[#0F6B4E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Manage Owner Login</span>
                </button>

                <div className="relative" data-danger-menu="true">
                  <button
                    type="button"
                    onClick={() => setDangerMenuOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={dangerMenuOpen}
                    className="h-9 px-3 rounded-[10px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] hover:border-[#B94848]/40 hover:text-[#B94848] text-xs font-semibold text-[#42524A] dark:text-[#C5D1C9] inline-flex items-center gap-1 transition"
                  >
                    <span>More</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition ${dangerMenuOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {dangerMenuOpen && (
                    <div
                      role="menu"
                      onMouseDown={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="absolute left-0 bottom-full mb-2 w-48 rounded-[12px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] shadow-dropdown py-1 z-30"
                    >
                      <p className="px-3 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#9AA89F]">
                        Danger Zone
                      </p>
                      {onRequestClearOrders && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setDangerMenuOpen(false);
                            onRequestClearOrders(selectedTenant);
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-semibold text-[#B94848] hover:bg-[#F9EAEA] dark:hover:bg-[#3A1F1F] inline-flex items-center gap-2 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Clear All Orders</span>
                        </button>
                      )}
                      <div className="my-1 border-t border-[#EDF1EC] dark:border-[#25372E]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setDangerMenuOpen(false);
                          onRequestDelete(selectedTenant);
                        }}
                        className="w-full px-3 py-2 text-left text-xs font-bold text-[#9B2C2C] dark:text-[#FCA5A5] hover:bg-[#FBEAEA] dark:hover:bg-[#3A1F1F] inline-flex items-center gap-2 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Delete Restaurant</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onRequestSuspendToggle(selectedTenant)}
                className={`h-9 px-4 rounded-[10px] border text-xs font-bold inline-flex items-center gap-1.5 transition focus:outline-none focus:ring-2 ${
                  selectedTenant.isActive
                    ? 'bg-white dark:bg-[#14201B] border-[#EAD3AC] text-[#9A6619] hover:bg-[#FAF1E2] focus:ring-[#C48A32]/30'
                    : 'bg-[#0F6B4E] hover:bg-[#0B523B] border-[#0F6B4E] text-white focus:ring-[#0F6B4E]/35'
                }`}
              >
                {selectedTenant.isActive ? (
                  <>
                    <PauseCircle className="w-4 h-4" />
                    <span>Suspend Tenant</span>
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4" />
                    <span>Reactivate Tenant</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
