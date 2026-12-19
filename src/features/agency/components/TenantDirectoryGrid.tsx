'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  ExternalLink,
  PauseCircle,
  Pencil,
  PlayCircle,
  Search,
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
      {/* Search & Status Filter */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search restaurants by name, slug, or city..."
            aria-label="Search restaurants"
            className="w-full pl-10 pr-3.5 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl">
          {(['all', 'active', 'suspended'] as StatusFilter[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 min-h-[40px] rounded-xl text-xs font-extrabold capitalize transition ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title="No matching client restaurants"
          description="Try clearing your search filter or onboard a new client restaurant."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {filtered.map((t) => {
            const tableQr = Boolean(t.enableTableQr ?? t.enable_table_qr);
            const posKds = Boolean(t.enablePosKds ?? t.enable_pos_kds);
            return (
              <div
                key={t.id || t.slug}
                className={`bg-white rounded-3xl border shadow-sm overflow-hidden flex flex-col justify-between ${
                  t.isActive ? 'border-slate-200' : 'border-rose-200 opacity-90'
                }`}
              >
                <div>
                  <div
                    className="p-4 text-white flex items-center justify-between gap-2"
                    style={{ backgroundColor: t.primary }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 overflow-hidden"
                        style={{ backgroundColor: t.accent }}
                      >
                        {t.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={t.logoUrl}
                            alt={t.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          t.logoText
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold truncate">{t.name}</h3>
                        <p className="text-[11px] opacity-80 truncate">
                          /m/{t.slug} • {t.currency}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                        t.isActive
                          ? 'bg-emerald-500 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {t.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>

                  <div className="p-4 space-y-3.5">
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase text-slate-400 mb-1">
                        Storefront Theme
                      </label>
                      <select
                        value={t.menuTheme}
                        onChange={(e) =>
                          onSetMenuTheme(t.id || t.slug, e.target.value as MenuThemeId)
                        }
                        aria-label={`Theme for ${t.name}`}
                        className="w-full px-3 min-h-[40px] text-xs font-bold border border-slate-200 rounded-xl bg-slate-50"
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
                        className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-bold flex items-center justify-between"
                      >
                        <span>Table QR</span>
                        {tableQr ? (
                          <ToggleRight className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePosKds(t.id || t.slug)}
                        className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-bold flex items-center justify-between"
                      >
                        <span>POS &amp; KDS</span>
                        {posKds ? (
                          <ToggleRight className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-slate-400" />
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {FLAG_LABELS.map((f) => {
                        const on = t.featureFlags[f.key];
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => onToggleFeatureFlag(t.id || t.slug, f.key)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border transition ${
                              on
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {f.label}: {on ? 'ON' : 'OFF'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-1.5">
                  <Link
                    href={`/m/${t.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700 inline-flex items-center gap-1 hover:bg-slate-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Menu</span>
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(t)}
                      aria-label={`Edit ${t.name}`}
                      className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-100"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestSuspendToggle(t)}
                      aria-label={t.isActive ? `Suspend ${t.name}` : `Reactivate ${t.name}`}
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                        t.isActive
                          ? 'bg-amber-50 border-amber-200 text-amber-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      }`}
                    >
                      {t.isActive ? (
                        <PauseCircle className="w-4 h-4" />
                      ) : (
                        <PlayCircle className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(t)}
                      aria-label={`Delete ${t.name}`}
                      className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center hover:bg-rose-100"
                    >
                      <Trash2 className="w-4 h-4" />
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
