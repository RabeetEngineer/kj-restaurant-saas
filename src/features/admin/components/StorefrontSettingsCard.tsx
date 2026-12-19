'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChefHat,
  CreditCard,
  Download,
  ExternalLink,
  Package,
  Palette,
  QrCode,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  MenuThemeId,
  STOREFRONT_THEMES,
  TenantConfig,
} from '@/features/tenants';
import { MenuItem } from '@/features/menu';
import { CsvMenuImporter } from '../CsvMenuImporter';
import { downloadTextFile } from '../csv';

interface StorefrontSettingsCardProps {
  tenant: TenantConfig;
  menu: MenuItem[];
  getItemPrice: (item: MenuItem) => number;
  onSetMenuTheme: (tenantId: string, theme: MenuThemeId) => void;
  onToggleTableQr: (tenantId: string) => void;
  onTogglePosKds: (tenantId: string) => void;
  onUpdateTenant: (tenantId: string, partial: Partial<TenantConfig>) => void;
  onTriggerToast: (title: string, subtitle: string) => void;
}

/** Neutralizes CSV formula injection (`=`, `+`, `-`, `@`) and escapes quotes. */
function safeCsvCell(raw: string | number): string {
  const s = String(raw ?? '');
  const neutralized = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function StorefrontSettingsCard({
  tenant,
  menu,
  getItemPrice,
  onSetMenuTheme,
  onToggleTableQr,
  onTogglePosKds,
  onUpdateTenant,
  onTriggerToast,
}: StorefrontSettingsCardProps) {
  const tableQrEnabled = Boolean(tenant.enableTableQr ?? tenant.enable_table_qr);
  const posKdsEnabled = Boolean(tenant.enablePosKds ?? tenant.enable_pos_kds);
  const activeTheme = tenant.menuTheme || tenant.menu_theme || 'qsr';

  const handleApplyPackagePreset = (preset: 'website_only' | 'complete_os') => {
    const isFull = preset === 'complete_os';
    onUpdateTenant(tenant.id, {
      enableTableQr: isFull,
      enablePosKds: isFull,
      enable_table_qr: isFull,
      enable_pos_kds: isFull,
    });
    onTriggerToast(
      isFull ? 'Complete Restaurant OS Enabled' : 'Online Ordering Website Only Enabled',
      isFull
        ? 'Table QR, Kitchen KDS, and Counter POS modules are now active.'
        : 'Switched to Online Delivery & Pickup storefront.'
    );
  };

  const handleExportMenuCsv = () => {
    const header = ['Category', 'Name', 'Price', 'Description', 'PrepTime', 'SpiceLevel'].join(',');
    const rows = menu.map((m) =>
      [
        safeCsvCell(m.category),
        safeCsvCell(m.name),
        safeCsvCell(getItemPrice(m)),
        safeCsvCell(m.description),
        safeCsvCell(m.prepTime),
        safeCsvCell(m.spice),
      ].join(',')
    );
    downloadTextFile(`${tenant.slug || 'menu'}-export.csv`, [header, ...rows].join('\n'));
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold mb-1.5">
              <Palette className="w-3.5 h-3.5" />
              <span>Modular Multi-Theme &amp; Commercial Package Control</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Storefront Theme &amp; Package Settings
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleApplyPackagePreset('website_only')}
              className={`px-3.5 min-h-[44px] rounded-xl text-xs font-extrabold border transition flex items-center gap-1.5 ${
                !tableQrEnabled && !posKdsEnabled
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Pkg 1: Online Website Only</span>
            </button>

            <button
              type="button"
              onClick={() => handleApplyPackagePreset('complete_os')}
              className={`px-3.5 min-h-[44px] rounded-xl text-xs font-extrabold border transition flex items-center gap-1.5 ${
                tableQrEnabled && posKdsEnabled
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>Pkg 2: Complete Restaurant OS</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {STOREFRONT_THEMES.map((themeOpt) => {
            const selected = activeTheme === themeOpt.id;
            return (
              <button
                key={themeOpt.id}
                type="button"
                onClick={() => {
                  onSetMenuTheme(tenant.id, themeOpt.id as MenuThemeId);
                  onTriggerToast(
                    `Storefront Theme: ${themeOpt.name}`,
                    `Live on /m/${tenant.slug}`
                  );
                }}
                aria-pressed={selected}
                className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                  selected
                    ? 'border-slate-900 ring-2 ring-slate-900/15 bg-slate-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="flex items-center gap-1.5">
                      {[themeOpt.bgPreview, themeOpt.accentPreview, themeOpt.secondaryPreview].map(
                        (hex) => (
                          <span
                            key={hex}
                            className="w-4 h-4 rounded-full border border-black/10"
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </span>
                    {selected && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                        <CheckCircle2 className="w-3 h-3" /> Active
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-extrabold text-slate-900">{themeOpt.name}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{themeOpt.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
          <button
            type="button"
            onClick={() => onToggleTableQr(tenant.id)}
            aria-pressed={tableQrEnabled}
            className="min-h-[56px] p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3">
              <QrCode className="w-5 h-5 text-slate-700" />
              <div>
                <p className="text-xs font-extrabold text-slate-900">Table QR Ordering</p>
                <p className="text-[11px] text-slate-500">
                  {tableQrEnabled ? 'Dine-in ?table= mode active' : 'Online Delivery & Pickup only'}
                </p>
              </div>
            </div>
            {tableQrEnabled ? (
              <ToggleRight className="w-6 h-6 text-emerald-600 shrink-0" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-slate-400 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onTogglePosKds(tenant.id)}
            aria-pressed={posKdsEnabled}
            className="min-h-[56px] p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-slate-700" />
              <div>
                <p className="text-xs font-extrabold text-slate-900">POS &amp; Kitchen KDS</p>
                <p className="text-[11px] text-slate-500">
                  {posKdsEnabled ? 'POS & KDS terminals enabled' : 'Simplified Online Orders queue'}
                </p>
              </div>
            </div>
            {posKdsEnabled ? (
              <ToggleRight className="w-6 h-6 text-emerald-600 shrink-0" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-slate-400 shrink-0" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          {tenant.slug && (
            <Link
              href={`/m/${tenant.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl text-xs font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Live Storefront (/m/{tenant.slug})</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleExportMenuCsv}
            className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-800 transition"
          >
            <Download className="w-4 h-4" />
            <span>Export Menu CSV</span>
          </button>
        </div>
      </div>

      <CsvMenuImporter />
    </div>
  );
}
