'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  ChefHat,
  CreditCard,
  ExternalLink,
  PauseCircle,
  Pencil,
  PlayCircle,
  Search,
  Settings,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from 'lucide-react';
import {
  FeatureFlags,
  MenuThemeId,
  STOREFRONT_THEMES,
  TenantConfig,
} from '@/features/tenants';
import { EmptyState } from '@/shared/components/ui/states';

type StatusFilter = 'all' | 'active' | 'suspended';

interface TenantDirectoryGridProps {
  tenants: TenantConfig[];
  onEdit: (t: TenantConfig) => void;
  onRequestSuspendToggle: (t: TenantConfig) => void;
  onRequestDelete: (t: TenantConfig) => void;
  onSetMenuTheme: (tenantId: string, theme: MenuThemeId) => void;
  onToggleTableQr: (tenantId: string) => void;
  onTogglePosKds: (tenantId: string) => void;
  onToggleFeatureFlag: (tenantId: string, flag: keyof FeatureFlags) => void;
}

const FLAG_LABELS: Array<{ key: keyof FeatureFlags; label: string }> = [
  { key: 'enable_portions', label: 'Portions' },
  { key: 'enable_addons', label: 'Add-Ons' },
  { key: 'enable_delivery', label: 'Delivery' },
  { key: 'enable_split_bill', label: 'Split Bill' },
  { key: 'dual_language_urdu', label: 'Urdu' },
];

export function TenantDirectoryGrid({
  tenants,
  onEdit,
  onRequestSuspendToggle,
  onRequestDelete,
  onSetMenuTheme,
  onToggleTableQr,
  onTogglePosKds,
  onToggleFeatureFlag,
}: TenantDirectoryGridProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' ? t.isActive : !t.isActive);
      const matchesQuery =
        q === '' ||
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [tenants, query, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Search & Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'active', 'suspended'] as StatusFilter[]).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 h-9 rounded-lg text-xs font-semibold capitalize border transition ${
                  active
                    ? 'bg-[#0D6EFD] text-white border-[#0D6EFD] shadow-card'
                    : 'bg-white dark:bg-[#111A2E] text-[#374151] dark:text-slate-200 border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE] hover:text-[#0D6EFD]'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search restaurants by name, slug, or city..."
            aria-label="Search restaurants"
            className="w-full h-9 pl-9 pr-3 text-xs bg-white dark:bg-[#111A2E] border border-[#E5E7EB] dark:border-[#1E293B] rounded-lg text-[#111827] dark:text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 focus:border-[#0D6EFD]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title="No matching client restaurants"
          description="Try clearing your search filter or add a new client restaurant."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((t) => {
            const tableQr = Boolean(t.enableTableQr ?? t.enable_table_qr);
            const posKds = Boolean(t.enablePosKds ?? t.enable_pos_kds);
            return (
              <div
                key={t.id || t.slug}
                className={`bg-white dark:bg-[#111A2E] rounded-xl border overflow-hidden flex flex-col justify-between shadow-card ${
                  t.isActive
                    ? 'border-[#E5E7EB] dark:border-[#1E293B]'
                    : 'border-[#FDE68A]'
                }`}
              >
                <div>
                  {/* Clean White Card Header (NO dark navy bar, NO bright green box) */}
                  <div className="p-4 border-b border-[#F3F4F6] dark:border-[#1E293B] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D6EFD] font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                        {t.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={t.logoUrl}
                            alt={t.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          t.logoText || 'KJ'
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#111827] dark:text-white truncate">
                          {t.name}
                        </h3>
                        <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] truncate">
                          /m/{t.slug} · {t.currency}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase shrink-0 ${
                        t.isActive
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEF3C7] text-[#D97706]'
                      }`}
                    >
                      {t.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-3">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wide text-[#6B7280] mb-1">
                        Storefront Theme
                      </label>
                      <select
                        value={t.menuTheme}
                        onChange={(e) =>
                          onSetMenuTheme(t.id || t.slug, e.target.value as MenuThemeId)
                        }
                        aria-label={`Theme for ${t.name}`}
                        className="w-full px-3 h-9 text-xs font-medium text-[#111827] dark:text-white border border-[#E5E7EB] dark:border-[#1E293B] rounded-lg bg-[#F8FAFC] dark:bg-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
                      >
                        {STOREFRONT_THEMES.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleTableQr(t.id || t.slug)}
                        className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs font-medium text-[#111827] dark:text-slate-200 flex items-center justify-between hover:border-[#BFDBFE] transition"
                      >
                        <span>Table QR</span>
                        {tableQr ? (
                          <ToggleRight className="w-5 h-5 text-[#0D6EFD]" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-[#9CA3AF]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePosKds(t.id || t.slug)}
                        className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#0B1220] text-xs font-medium text-[#111827] dark:text-slate-200 flex items-center justify-between hover:border-[#BFDBFE] transition"
                      >
                        <span>POS &amp; KDS</span>
                        {posKds ? (
                          <ToggleRight className="w-5 h-5 text-[#0D6EFD]" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-[#9CA3AF]" />
                        )}
                      </button>
                    </div>

                    {/* Feature Flag Pills — clean #0D6EFD / #EFF6FF active state */}
                    <div className="flex flex-wrap gap-1.5">
                      {FLAG_LABELS.map((f) => {
                        const on = t.featureFlags[f.key];
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => onToggleFeatureFlag(t.id || t.slug, f.key)}
                            className={`px-2 py-1 rounded-md text-[10px] font-semibold border transition ${
                              on
                                ? 'bg-[#EFF6FF] text-[#0D6EFD] border-[#BFDBFE]'
                                : 'bg-[#F8FAFC] text-[#6B7280] border-[#E5E7EB]'
                            }`}
                          >
                            {f.label}: {on ? 'ON' : 'OFF'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Footer Action Row: Open POS | Kitchen | Admin | Menu + Edit/Pause/Delete */}
                <div className="p-3 bg-[#F8FAFC] dark:bg-[#0B1220] border-t border-[#F3F4F6] dark:border-[#1E293B] space-y-2">
                  <div className="grid grid-cols-4 gap-1.5">
                    <Link
                      href="/pos"
                      className="h-8 rounded-lg bg-white border border-[#E5E7EB] text-[10.5px] font-semibold text-[#111827] inline-flex items-center justify-center gap-1 hover:border-[#BFDBFE] hover:text-[#0D6EFD] transition"
                    >
                      <CreditCard className="w-3 h-3 shrink-0" />
                      <span className="truncate">POS</span>
                    </Link>
                    <Link
                      href="/kitchen"
                      className="h-8 rounded-lg bg-white border border-[#E5E7EB] text-[10.5px] font-semibold text-[#111827] inline-flex items-center justify-center gap-1 hover:border-[#BFDBFE] hover:text-[#0D6EFD] transition"
                    >
                      <ChefHat className="w-3 h-3 shrink-0" />
                      <span className="truncate">Kitchen</span>
                    </Link>
                    <Link
                      href="/admin"
                      className="h-8 rounded-lg bg-white border border-[#E5E7EB] text-[10.5px] font-semibold text-[#111827] inline-flex items-center justify-center gap-1 hover:border-[#BFDBFE] hover:text-[#0D6EFD] transition"
                    >
                      <Settings className="w-3 h-3 shrink-0" />
                      <span className="truncate">Admin</span>
                    </Link>
                    <Link
                      href={`/m/${t.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 rounded-lg bg-white border border-[#E5E7EB] text-[10.5px] font-semibold text-[#0D6EFD] inline-flex items-center justify-center gap-1 hover:border-[#0D6EFD] hover:bg-[#EFF6FF] transition"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span className="truncate">Menu</span>
                    </Link>
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(t)}
                      aria-label={`Edit ${t.name}`}
                      title="Edit restaurant"
                      className="w-8 h-8 rounded-full bg-white border border-[#E5E7EB] text-[#6B7280] flex items-center justify-center hover:border-[#BFDBFE] hover:text-[#0D6EFD] transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestSuspendToggle(t)}
                      aria-label={t.isActive ? `Suspend ${t.name}` : `Reactivate ${t.name}`}
                      title={t.isActive ? 'Suspend' : 'Reactivate'}
                      className={`w-8 h-8 rounded-full border flex items-center justify-center transition ${
                        t.isActive
                          ? 'bg-white border-[#FDE68A] text-[#D97706] hover:bg-[#FEF3C7]/60'
                          : 'bg-white border-[#BBF7D0] text-[#15803D] hover:bg-[#DCFCE7]/60'
                      }`}
                    >
                      {t.isActive ? (
                        <PauseCircle className="w-3.5 h-3.5" />
                      ) : (
                        <PlayCircle className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(t)}
                      aria-label={`Delete ${t.name}`}
                      title="Delete restaurant"
                      className="w-8 h-8 rounded-full bg-white border border-[#FEE2E2] text-[#EF4444] flex items-center justify-center hover:bg-[#FEE2E2]/50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
