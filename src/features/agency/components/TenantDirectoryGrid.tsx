'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Check,
  ChefHat,
  ChevronDown,
  Copy,
  CreditCard,
  ExternalLink,
  LayoutGrid,
  List,
  PauseCircle,
  Pencil,
  PlayCircle,
  Search,
  Settings,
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
type ViewMode = 'card' | 'list';

interface TenantDirectoryGridProps {
  tenants: TenantConfig[];
  onSelectTenant?: (t: TenantConfig) => void;
  onEdit: (t: TenantConfig) => void;
  onRequestSuspendToggle: (t: TenantConfig) => void;
  onRequestDelete: (t: TenantConfig) => void;
  onRequestClearOrders?: (t: TenantConfig) => void;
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

function OnOffPill({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shrink-0 transition ${
        enabled
          ? 'bg-[#0F6B4E] text-white shadow-sm'
          : 'bg-[#E2E8F0] dark:bg-[#25372E] text-[#475569] dark:text-[#9AA89F]'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${enabled ? 'bg-[#A7F3D0]' : 'bg-[#64748B]'}`}
      />
      {enabled ? 'ON' : 'OFF'}
    </span>
  );
}

function CopySlugButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      await navigator.clipboard.writeText(`${origin}/m/${slug}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title={copied ? 'Copied!' : `Copy /m/${slug} link`}
      aria-label={`Copy storefront link for ${slug}`}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-semibold transition shrink-0 ${
        copied
          ? 'bg-[#E7F3EC] border-[#BBDDC8] text-[#1B6B46]'
          : 'bg-white dark:bg-[#0D1512] border-[#DCE5DE] dark:border-[#25372E] text-[#64736B] hover:text-[#0F6B4E] hover:border-[#C5DDD1]'
      }`}
    >
      {copied ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
      <span>{copied ? 'Copied' : 'Copy Link'}</span>
    </button>
  );
}

interface DangerMoreMenuProps {
  tenant: TenantConfig;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onRequestClearOrders?: (t: TenantConfig) => void;
  onRequestDelete: (t: TenantConfig) => void;
}

function DangerMoreMenu({
  tenant,
  isOpen,
  onToggle,
  onClose,
  onRequestClearOrders,
  onRequestDelete,
}: DangerMoreMenuProps) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`More actions for ${tenant.name}`}
        className="h-8 px-2.5 rounded-[8px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] text-[#42524A] dark:text-[#C5D1C9] hover:border-[#B94848]/40 hover:text-[#B94848] text-[11px] font-semibold inline-flex items-center gap-1 transition"
      >
        <span>More</span>
        <ChevronDown className={`w-3 h-3 transition ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 bottom-full mb-1.5 w-44 rounded-[12px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_16px_36px_-10px_rgba(16,58,45,0.28)] py-1 z-30"
        >
          <p className="px-3 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#9AA89F]">
            Danger Zone
          </p>
          {onRequestClearOrders && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onRequestClearOrders(tenant);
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
              onClose();
              onRequestDelete(tenant);
            }}
            className="w-full px-3 py-2 text-left text-xs font-bold text-[#9B2C2C] dark:text-[#FCA5A5] hover:bg-[#FBEAEA] dark:hover:bg-[#3A1F1F] inline-flex items-center gap-2 transition"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Delete Restaurant</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function TenantDirectoryGrid({
  tenants,
  onSelectTenant,
  onEdit,
  onRequestSuspendToggle,
  onRequestDelete,
  onRequestClearOrders,
  onSetMenuTheme,
  onToggleTableQr,
  onTogglePosKds,
  onToggleFeatureFlag,
}: TenantDirectoryGridProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const close = () => setOpenMenuId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [openMenuId]);

  const counts = useMemo(() => {
    const active = tenants.filter((t) => t.isActive).length;
    return {
      all: tenants.length,
      active,
      suspended: tenants.length - active,
    };
  }, [tenants]);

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

  const isSingleFeatured = viewMode === 'card' && filtered.length === 1;

  return (
    <div className="space-y-3.5">
      {/* Compact Filter & Toolbar Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 bg-white dark:bg-[#14201B] rounded-[13px] border border-[#DCE5DE] dark:border-[#25372E] px-3 py-2 shadow-[0_2px_8px_-4px_rgba(16,58,45,0.08)]">
        <div
          role="tablist"
          aria-label="Filter restaurants by status"
          className="inline-flex items-center p-0.5 rounded-[9px] bg-[#EDF1EA] dark:bg-[#1B2A23] border border-[#E3E8DF] dark:border-[#25372E] self-start"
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
                className={`px-3 h-7 rounded-[7px] text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-white dark:bg-[#14201B] text-[#0F6B4E] dark:text-[#E6F1EB] shadow-tab-active'
                    : 'text-[#64736B] dark:text-[#9AA89F] hover:text-[#0E1F18]'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums leading-none ${
                    active
                      ? 'bg-[#E6F1EB] text-[#0F6B4E]'
                      : 'bg-[#E3E8DF] dark:bg-[#14201B] text-[#64736B] dark:text-[#9AA89F]'
                  }`}
                >
                  {counts[st]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, slug, or city..."
              aria-label="Search restaurants"
              className="w-full h-8 pl-8 pr-3 text-xs bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] rounded-[9px] text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E] focus:bg-white transition"
            />
          </div>

          <div
            role="group"
            aria-label="Layout view toggle"
            className="hidden sm:inline-flex items-center p-0.5 rounded-[9px] bg-[#EDF1EA] dark:bg-[#1B2A23] border border-[#E3E8DF] dark:border-[#25372E] shrink-0"
          >
            <button
              type="button"
              onClick={() => setViewMode('card')}
              aria-label="Card view"
              title="Card view"
              className={`w-7 h-7 rounded-[7px] flex items-center justify-center transition ${
                viewMode === 'card'
                  ? 'bg-white dark:bg-[#14201B] text-[#0F6B4E] shadow-tab-active'
                  : 'text-[#64736B] hover:text-[#0E1F18]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              title="List view"
              className={`w-7 h-7 rounded-[7px] flex items-center justify-center transition ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#14201B] text-[#0F6B4E] shadow-tab-active'
                  : 'text-[#64736B] hover:text-[#0E1F18]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title="No matching client restaurants"
          description="Try clearing your search filter or add a new client restaurant."
        />
      ) : viewMode === 'list' ? (
        /* Full-width Compact List View */
        <div className="w-full bg-white dark:bg-[#14201B] rounded-[14px] border border-[#DCE5DE] dark:border-[#25372E] overflow-visible shadow-card divide-y divide-[#E3EAE5] dark:divide-[#25372E]">
          {filtered.map((t) => {
            const key = t.id || t.slug;
            const tableQr = Boolean(t.enableTableQr ?? t.enable_table_qr);
            const posKds = Boolean(t.enablePosKds ?? t.enable_pos_kds);
            return (
              <article
                key={key}
                className="px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3 hover:bg-[#F6F9F6]/70 dark:hover:bg-[#1B2A23]/40 transition"
              >
                {/* Identity */}
                <div className="flex items-center gap-3 min-w-0 xl:w-[28%]">
                  <div className="w-10 h-10 rounded-[10px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#0F6B4E] font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                    {t.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.logoUrl} alt={t.name} className="w-full h-full object-cover" />
                    ) : (
                      t.logoText || 'KJ'
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#0E1F18] dark:text-[#F2F5F0] truncate">
                        {t.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                          t.isActive
                            ? 'bg-[#E7F3EC] text-[#1B6B46]'
                            : 'bg-[#FAF1E2] text-[#9A6619]'
                        }`}
                      >
                        {t.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-[#64736B] dark:text-[#9AA89F] tabular-nums">
                      <Link
                        href={`/m/${t.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#0F6B4E] hover:underline"
                      >
                        /m/{t.slug}
                      </Link>
                      <CopySlugButton slug={t.slug} />
                      <span>· {t.currency}</span>
                      {t.city && <span>· {t.city}</span>}
                      <span>· Tax {t.taxRate}%</span>
                    </div>
                  </div>
                </div>

                {/* Theme + High-Contrast ON/OFF Toggles */}
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <select
                    value={t.menuTheme}
                    onChange={(e) => onSetMenuTheme(key, e.target.value as MenuThemeId)}
                    aria-label={`Theme for ${t.name}`}
                    className="h-8 px-2.5 text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] border border-[#DCE5DE] dark:border-[#25372E] rounded-[8px] bg-[#F6F7F3] dark:bg-[#0D1512] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E]"
                  >
                    {STOREFRONT_THEMES.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onToggleTableQr(key)}
                    title="Dine-in scan ordering"
                    className="h-8 px-2.5 rounded-[8px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center gap-2 hover:border-[#0F6B4E]/40 transition"
                  >
                    <span>QR</span>
                    <OnOffPill enabled={tableQr} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePosKds(key)}
                    title="Billing & live kitchen"
                    className="h-8 px-2.5 rounded-[8px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center gap-2 hover:border-[#0F6B4E]/40 transition"
                  >
                    <span>POS/KDS</span>
                    <OnOffPill enabled={posKds} />
                  </button>
                </div>

                {/* Quick Launch & Safe Actions */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Link
                    href={`/pos?tenant=${encodeURIComponent(t.slug)}`}
                    onClick={() => onSelectTenant?.(t)}
                    className="h-8 px-2.5 rounded-[8px] border border-[#CFDAD2] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] hover:border-[#0F6B4E]/40 hover:text-[#0F6B4E] inline-flex items-center"
                  >
                    POS
                  </Link>
                  <Link
                    href={`/kitchen?tenant=${encodeURIComponent(t.slug)}`}
                    onClick={() => onSelectTenant?.(t)}
                    className="h-8 px-2.5 rounded-[8px] border border-[#CFDAD2] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] hover:border-[#0F6B4E]/40 hover:text-[#0F6B4E] inline-flex items-center"
                  >
                    Kitchen
                  </Link>
                  <Link
                    href={`/admin?tenant=${encodeURIComponent(t.slug)}`}
                    onClick={() => onSelectTenant?.(t)}
                    className="h-8 px-2.5 rounded-[8px] border border-[#CFDAD2] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] hover:border-[#0F6B4E]/40 hover:text-[#0F6B4E] inline-flex items-center"
                  >
                    Admin
                  </Link>
                  <Link
                    href={`/m/${t.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-2.5 rounded-[8px] bg-[#0F6B4E] text-xs font-semibold text-white hover:bg-[#0B523B] inline-flex items-center gap-1 transition"
                  >
                    Menu
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  <span className="w-px h-5 bg-[#DCE5DE] dark:bg-[#25372E] mx-0.5 hidden sm:inline-block" />
                  <button
                    type="button"
                    onClick={() => onEdit(t)}
                    aria-label={`Edit ${t.name}`}
                    title="Edit restaurant"
                    className="h-8 px-2.5 rounded-[8px] border border-[#DCE5DE] bg-white dark:bg-[#0D1512] text-[#42524A] hover:text-[#0F6B4E] hover:border-[#C5DDD1] text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestSuspendToggle(t)}
                    aria-label={t.isActive ? `Suspend ${t.name}` : `Reactivate ${t.name}`}
                    title={t.isActive ? 'Suspend restaurant' : 'Reactivate restaurant'}
                    className={`h-8 px-2.5 rounded-[8px] border text-[11px] font-semibold inline-flex items-center gap-1 ${
                      t.isActive
                        ? 'bg-white dark:bg-[#0D1512] border-[#EAD3AC] text-[#9A6619] hover:bg-[#FAF1E2]'
                        : 'bg-white dark:bg-[#0D1512] border-[#C3E2CF] text-[#1B6B46] hover:bg-[#E7F3EC]'
                    }`}
                  >
                    {t.isActive ? (
                      <>
                        <PauseCircle className="w-3 h-3" /> Suspend
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3 h-3" /> Reactivate
                      </>
                    )}
                  </button>
                  <DangerMoreMenu
                    tenant={t}
                    isOpen={openMenuId === key}
                    onToggle={() => setOpenMenuId((prev) => (prev === key ? null : key))}
                    onClose={() => setOpenMenuId(null)}
                    onRequestClearOrders={onRequestClearOrders}
                    onRequestDelete={onRequestDelete}
                  />
                </div>
              </article>
            );
          })}
        </div>
      ) : isSingleFeatured ? (
        /* Full-Width Featured Card (no awkward right-side empty gap) */
        filtered.map((t) => {
          const key = t.id || t.slug;
          const tableQr = Boolean(t.enableTableQr ?? t.enable_table_qr);
          const posKds = Boolean(t.enablePosKds ?? t.enable_pos_kds);
          return (
            <article
              key={key}
              className={`w-full bg-white dark:bg-[#14201B] rounded-[16px] border overflow-visible shadow-card ${
                t.isActive ? 'border-[#DCE5DE] dark:border-[#25372E]' : 'border-[#EAD3AC]'
              }`}
            >
              <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Column: Identity, Metadata & Storefront Controls */}
                <div className="lg:col-span-6 space-y-4 lg:pr-5 lg:border-r lg:border-[#E3EAE5] dark:lg:border-[#25372E]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-[12px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#0F6B4E] font-extrabold text-base flex items-center justify-center shrink-0 overflow-hidden">
                        {t.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={t.logoUrl} alt={t.name} className="w-full h-full object-cover" />
                        ) : (
                          t.logoText || 'KJ'
                        )}
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] leading-tight truncate">
                            {t.name}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wide shrink-0 border ${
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
                            {t.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/m/${t.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-[#0F6B4E] hover:underline"
                          >
                            /m/{t.slug}
                          </Link>
                          <CopySlugButton slug={t.slug} />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#42524A] dark:text-[#C5D1C9] tabular-nums">
                          {t.city && (
                            <span className="px-2 py-0.5 rounded-md bg-[#F1F5F2] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E]">
                              {t.city}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-[#F1F5F2] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E]">
                            {t.currency}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[#F1F5F2] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E]">
                            Tax Rate: {t.taxRate}%
                          </span>
                          {t.serviceChargeRate > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-[#F1F5F2] dark:bg-[#1B2A23] border border-[#E3EAE5] dark:border-[#25372E]">
                              Service: {t.serviceChargeRate}%
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`theme-${key}`}
                        className="block text-[10.5px] font-bold uppercase tracking-wider text-[#64736B] mb-1"
                      >
                        Storefront Theme
                      </label>
                      <select
                        id={`theme-${key}`}
                        value={t.menuTheme}
                        onChange={(e) => onSetMenuTheme(key, e.target.value as MenuThemeId)}
                        aria-label={`Theme for ${t.name}`}
                        className="w-full px-3 h-10 text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] border border-[#CFDAD2] dark:border-[#25372E] rounded-[10px] bg-[#F6F9F6] dark:bg-[#0D1512] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E]"
                      >
                        {STOREFRONT_THEMES.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-7 grid grid-cols-2 gap-2.5">
                      <div>
                        <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#64736B] mb-1">
                          Table QR
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleTableQr(key)}
                          title="Dine-in scan ordering"
                          className={`w-full h-10 px-3 rounded-[10px] border text-left flex items-center justify-between gap-2 transition ${
                            tableQr
                              ? 'bg-[#E6F1EB]/70 border-[#BBDDC8] dark:bg-[#173025] dark:border-[#24523E]'
                              : 'bg-[#F8FAFC] border-[#CBD5E1] dark:bg-[#0D1512] dark:border-[#25372E]'
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] leading-none truncate">
                              Scan Menu
                            </span>
                            <span className="block text-[9.5px] text-[#64736B] dark:text-[#9AA89F] mt-0.5 truncate">
                              Dine-in orders
                            </span>
                          </span>
                          <OnOffPill enabled={tableQr} />
                        </button>
                      </div>

                      <div>
                        <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#64736B] mb-1">
                          POS &amp; KDS
                        </span>
                        <button
                          type="button"
                          onClick={() => onTogglePosKds(key)}
                          title="Billing & live kitchen"
                          className={`w-full h-10 px-3 rounded-[10px] border text-left flex items-center justify-between gap-2 transition ${
                            posKds
                              ? 'bg-[#E6F1EB]/70 border-[#BBDDC8] dark:bg-[#173025] dark:border-[#24523E]'
                              : 'bg-[#F8FAFC] border-[#CBD5E1] dark:bg-[#0D1512] dark:border-[#25372E]'
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] leading-none truncate">
                              Counter Ops
                            </span>
                            <span className="block text-[9.5px] text-[#64736B] dark:text-[#9AA89F] mt-0.5 truncate">
                              Billing &amp; kitchen
                            </span>
                          </span>
                          <OnOffPill enabled={posKds} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Enabled Modules + Quick Launch */}
                <div className="lg:col-span-6 space-y-4">
                  <div>
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#64736B] mb-2">
                      Enabled Modules
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {FLAG_LABELS.map((f) => {
                        const on = t.featureFlags[f.key];
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => onToggleFeatureFlag(key, f.key)}
                            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold border transition ${
                              on
                                ? 'bg-[#E6F1EB] text-[#0F6B4E] border-[#BBDDC8] hover:bg-[#D7E9DF]'
                                : 'bg-[#F6F7F3] dark:bg-[#0D1512] text-[#64736B] border-[#DCE5DE] dark:border-[#25372E] hover:border-[#B6C5BA]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                on ? 'bg-[#1E7A50]' : 'bg-[#94A3B8]'
                              }`}
                            />
                            <span>{f.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#64736B] mb-2">
                      Quick Launch
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <Link
                        href={`/pos?tenant=${encodeURIComponent(t.slug)}`}
                        onClick={() => onSelectTenant?.(t)}
                        className="h-10 rounded-[10px] bg-white dark:bg-[#0D1512] border border-[#CFDAD2] dark:border-[#25372E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center justify-center gap-1.5 hover:border-[#0F6B4E]/50 hover:text-[#0F6B4E] hover:bg-[#E6F1EB]/50 transition"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        POS
                      </Link>
                      <Link
                        href={`/kitchen?tenant=${encodeURIComponent(t.slug)}`}
                        onClick={() => onSelectTenant?.(t)}
                        className="h-10 rounded-[10px] bg-white dark:bg-[#0D1512] border border-[#CFDAD2] dark:border-[#25372E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center justify-center gap-1.5 hover:border-[#0F6B4E]/50 hover:text-[#0F6B4E] hover:bg-[#E6F1EB]/50 transition"
                      >
                        <ChefHat className="w-3.5 h-3.5" />
                        Kitchen
                      </Link>
                      <Link
                        href={`/admin?tenant=${encodeURIComponent(t.slug)}`}
                        onClick={() => onSelectTenant?.(t)}
                        className="h-10 rounded-[10px] bg-white dark:bg-[#0D1512] border border-[#CFDAD2] dark:border-[#25372E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center justify-center gap-1.5 hover:border-[#0F6B4E]/50 hover:text-[#0F6B4E] hover:bg-[#E6F1EB]/50 transition"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Admin
                      </Link>
                      <Link
                        href={`/m/${t.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-10 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                      >
                        <span>Menu</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Footer Action Bar with separated Danger Menu */}
              <div className="px-5 py-2.5 bg-[#F4F8F5] dark:bg-[#0D1512] border-t border-[#E3EAE5] dark:border-[#25372E] rounded-b-[16px] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(t)}
                    className="h-8 px-3 rounded-[8px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] hover:border-[#0F6B4E]/40 hover:text-[#0F6B4E] inline-flex items-center gap-1.5 transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestSuspendToggle(t)}
                    className={`h-8 px-3 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                      t.isActive
                        ? 'bg-white dark:bg-[#14201B] border-[#EAD3AC] text-[#9A6619] hover:bg-[#FAF1E2]'
                        : 'bg-white dark:bg-[#14201B] border-[#C3E2CF] text-[#1B6B46] hover:bg-[#E7F3EC]'
                    }`}
                  >
                    {t.isActive ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" />
                        Suspend
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3.5 h-3.5" />
                        Reactivate
                      </>
                    )}
                  </button>
                </div>

                <DangerMoreMenu
                  tenant={t}
                  isOpen={openMenuId === key}
                  onToggle={() => setOpenMenuId((prev) => (prev === key ? null : key))}
                  onClose={() => setOpenMenuId(null)}
                  onRequestClearOrders={onRequestClearOrders}
                  onRequestDelete={onRequestDelete}
                />
              </div>
            </article>
          );
        })
      ) : (
        /* Clean 2-Column Responsive Multi-Tenant Card Grid */
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((t) => {
            const key = t.id || t.slug;
            const tableQr = Boolean(t.enableTableQr ?? t.enable_table_qr);
            const posKds = Boolean(t.enablePosKds ?? t.enable_pos_kds);

            return (
              <article
                key={key}
                className={`bg-white dark:bg-[#14201B] rounded-[15px] border overflow-visible shadow-card flex flex-col justify-between ${
                  t.isActive ? 'border-[#DCE5DE] dark:border-[#25372E]' : 'border-[#EAD3AC]'
                }`}
              >
                <div className="p-4 space-y-3.5">
                  {/* Identity Header */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E3EAE5] dark:border-[#25372E]">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-[11px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#0F6B4E] font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                        {t.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={t.logoUrl} alt={t.name} className="w-full h-full object-cover" />
                        ) : (
                          t.logoText || 'KJ'
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-[15px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] truncate">
                          {t.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/m/${t.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-[#0F6B4E] hover:underline truncate"
                          >
                            /m/{t.slug}
                          </Link>
                          <CopySlugButton slug={t.slug} />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-[#64736B] dark:text-[#9AA89F] tabular-nums">
                          {t.city && <span>{t.city}</span>}
                          {t.city && <span>·</span>}
                          <span>{t.currency}</span>
                          <span>·</span>
                          <span>Tax Rate: {t.taxRate}%</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 border ${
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
                      {t.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>

                  {/* Theme & Toggles */}
                  <div className="space-y-2.5">
                    <div>
                      <label
                        htmlFor={`theme-${key}`}
                        className="block text-[10px] font-bold uppercase tracking-wider text-[#64736B] mb-1"
                      >
                        Storefront Theme
                      </label>
                      <select
                        id={`theme-${key}`}
                        value={t.menuTheme}
                        onChange={(e) => onSetMenuTheme(key, e.target.value as MenuThemeId)}
                        aria-label={`Theme for ${t.name}`}
                        className="w-full px-3 h-9 text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] border border-[#CFDAD2] dark:border-[#25372E] rounded-[9px] bg-[#F6F9F6] dark:bg-[#0D1512] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E]"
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
                        onClick={() => onToggleTableQr(key)}
                        title="Dine-in scan ordering"
                        className={`h-10 px-2.5 rounded-[9px] border text-left flex items-center justify-between gap-2 transition ${
                          tableQr
                            ? 'bg-[#E6F1EB]/70 border-[#BBDDC8] dark:bg-[#173025] dark:border-[#24523E]'
                            : 'bg-[#F8FAFC] border-[#CBD5E1] dark:bg-[#0D1512] dark:border-[#25372E]'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] leading-none truncate">
                            Table QR
                          </span>
                          <span className="block text-[9.5px] text-[#64736B] dark:text-[#9AA89F] mt-0.5 truncate">
                            Scan ordering
                          </span>
                        </span>
                        <OnOffPill enabled={tableQr} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePosKds(key)}
                        title="Billing & live kitchen"
                        className={`h-10 px-2.5 rounded-[9px] border text-left flex items-center justify-between gap-2 transition ${
                          posKds
                            ? 'bg-[#E6F1EB]/70 border-[#BBDDC8] dark:bg-[#173025] dark:border-[#24523E]'
                            : 'bg-[#F8FAFC] border-[#CBD5E1] dark:bg-[#0D1512] dark:border-[#25372E]'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block text-[11px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] leading-none truncate">
                            POS &amp; KDS
                          </span>
                          <span className="block text-[9.5px] text-[#64736B] dark:text-[#9AA89F] mt-0.5 truncate">
                            Billing &amp; kitchen
                          </span>
                        </span>
                        <OnOffPill enabled={posKds} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {FLAG_LABELS.map((f) => {
                        const on = t.featureFlags[f.key];
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => onToggleFeatureFlag(key, f.key)}
                            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11px] font-semibold border transition ${
                              on
                                ? 'bg-[#E6F1EB] text-[#0F6B4E] border-[#BBDDC8]'
                                : 'bg-[#F6F7F3] dark:bg-[#0D1512] text-[#64736B] border-[#DCE5DE] dark:border-[#25372E]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                on ? 'bg-[#1E7A50]' : 'bg-[#94A3B8]'
                              }`}
                            />
                            <span>{f.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Quick Launch & Safe Actions Footer */}
                <div className="px-4 py-3 bg-[#F4F8F5] dark:bg-[#0D1512] border-t border-[#E3EAE5] dark:border-[#25372E] rounded-b-[15px] space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    <Link
                      href={`/pos?tenant=${encodeURIComponent(t.slug)}`}
                      onClick={() => onSelectTenant?.(t)}
                      className="h-9 px-2.5 rounded-[9px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center justify-center gap-1 hover:border-[#0F6B4E]/50 hover:text-[#0F6B4E] transition"
                    >
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      <span>POS</span>
                    </Link>
                    <Link
                      href={`/kitchen?tenant=${encodeURIComponent(t.slug)}`}
                      onClick={() => onSelectTenant?.(t)}
                      className="h-9 px-2.5 rounded-[9px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center justify-center gap-1 hover:border-[#0F6B4E]/50 hover:text-[#0F6B4E] transition"
                    >
                      <ChefHat className="w-3.5 h-3.5 shrink-0" />
                      <span>Kitchen</span>
                    </Link>
                    <Link
                      href={`/admin?tenant=${encodeURIComponent(t.slug)}`}
                      onClick={() => onSelectTenant?.(t)}
                      className="h-9 px-2.5 rounded-[9px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] inline-flex items-center justify-center gap-1 hover:border-[#0F6B4E]/50 hover:text-[#0F6B4E] transition"
                    >
                      <Settings className="w-3.5 h-3.5 shrink-0" />
                      <span>Admin</span>
                    </Link>
                    <Link
                      href={`/m/${t.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-2.5 rounded-[9px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition"
                    >
                      <span>Menu</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(t)}
                        aria-label={`Edit ${t.name}`}
                        title="Edit restaurant"
                        className="h-8 px-2.5 rounded-[8px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] text-[#0E1F18] dark:text-[#F2F5F0] hover:border-[#0F6B4E]/40 hover:text-[#0F6B4E] text-[11px] font-semibold inline-flex items-center gap-1 transition"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestSuspendToggle(t)}
                        aria-label={t.isActive ? `Suspend ${t.name}` : `Reactivate ${t.name}`}
                        title={t.isActive ? 'Suspend restaurant' : 'Reactivate restaurant'}
                        className={`h-8 px-2.5 rounded-[8px] border text-[11px] font-semibold inline-flex items-center gap-1 transition ${
                          t.isActive
                            ? 'bg-white dark:bg-[#14201B] border-[#EAD3AC] text-[#9A6619] hover:bg-[#FAF1E2]'
                            : 'bg-white dark:bg-[#14201B] border-[#C3E2CF] text-[#1B6B46] hover:bg-[#E7F3EC]'
                        }`}
                      >
                        {t.isActive ? (
                          <>
                            <PauseCircle className="w-3 h-3" /> Suspend
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3 h-3" /> Reactivate
                          </>
                        )}
                      </button>
                    </div>

                    <DangerMoreMenu
                      tenant={t}
                      isOpen={openMenuId === key}
                      onToggle={() => setOpenMenuId((prev) => (prev === key ? null : key))}
                      onClose={() => setOpenMenuId(null)}
                      onRequestClearOrders={onRequestClearOrders}
                      onRequestDelete={onRequestDelete}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
