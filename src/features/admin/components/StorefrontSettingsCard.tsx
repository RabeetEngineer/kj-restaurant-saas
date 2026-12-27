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
    <div className="space-y-3.5">
      <div className="bg-white dark:bg-[#14201B] rounded-[14px] p-4 sm:p-5 border border-[#E3E8DF] dark:border-[#25372E] shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E3E8DF] dark:border-[#25372E] pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E6F1EB] text-[#176B52] border border-[#C5DDD1] text-[11px] font-semibold mb-1.5">
              <Palette className="w-3.5 h-3.5" />
              <span>Modular Multi-Theme &amp; Commercial Package Control</span>
            </div>
            <h2 className="text-lg font-bold text-[#202C26] dark:text-[#F2F5F0]">
              Storefront Theme &amp; Package Settings
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleApplyPackagePreset('website_only')}
              className={`px-3.5 min-h-[42px] rounded-[10px] text-xs font-semibold border transition flex items-center gap-1.5 ${
                !tableQrEnabled && !posKdsEnabled
                  ? 'bg-[#176B52] text-white border-[#176B52] shadow-card'
                  : 'bg-[#F6F7F3] text-[#202C26] border-[#E3E8DF] hover:bg-[#EDF1EA]'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Pkg 1: Online Website Only</span>
            </button>

            <button
              type="button"
              onClick={() => handleApplyPackagePreset('complete_os')}
              className={`px-3.5 min-h-[42px] rounded-[10px] text-xs font-semibold border transition flex items-center gap-1.5 ${
                tableQrEnabled && posKdsEnabled
                  ? 'bg-[#103A2D] text-white border-[#103A2D] shadow-card'
                  : 'bg-[#F6F7F3] text-[#202C26] border-[#E3E8DF] hover:bg-[#EDF1EA]'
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
                className={`p-4 rounded-[14px] border text-left transition-all flex flex-col justify-between ${
                  selected
                    ? 'border-[#176B52] ring-2 ring-[#176B52]/15 bg-[#E6F1EB]/40'
                    : 'border-[#E3E8DF] bg-white hover:border-[#C5DDD1]'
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
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#176B52] text-white text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Active
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#202C26]">{themeOpt.name}</p>
                  <p className="text-[11px] text-[#68736C] mt-1">{themeOpt.subtitle}</p>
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
            className="min-h-[56px] p-4 rounded-[12px] border border-[#E3E8DF] bg-[#F6F7F3] flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3">
              <QrCode className="w-5 h-5 text-[#176B52]" />
              <div>
                <p className="text-xs font-bold text-[#202C26]">Table QR Ordering</p>
                <p className="text-[11px] text-[#68736C]">
                  {tableQrEnabled ? 'Dine-in ?table= mode active' : 'Online Delivery & Pickup only'}
                </p>
              </div>
            </div>
            {tableQrEnabled ? (
              <ToggleRight className="w-6 h-6 text-[#176B52] shrink-0" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-[#A1AAA2] shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onTogglePosKds(tenant.id)}
            aria-pressed={posKdsEnabled}
            className="min-h-[56px] p-4 rounded-[12px] border border-[#E3E8DF] bg-[#F6F7F3] flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-[#176B52]" />
              <div>
                <p className="text-xs font-bold text-[#202C26]">POS &amp; Kitchen KDS</p>
                <p className="text-[11px] text-[#68736C]">
                  {posKdsEnabled ? 'POS & KDS terminals enabled' : 'Simplified Online Orders queue'}
                </p>
              </div>
            </div>
            {posKdsEnabled ? (
              <ToggleRight className="w-6 h-6 text-[#176B52] shrink-0" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-[#A1AAA2] shrink-0" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E3E8DF]">
          {tenant.slug && (
            <Link
              href={`/m/${tenant.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-[10px] text-xs font-semibold bg-[#176B52] text-white hover:bg-[#125640] transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Live Storefront (/m/{tenant.slug})</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleExportMenuCsv}
            className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-[10px] text-xs font-semibold bg-[#EDF1EA] hover:bg-[#E3E8DF] text-[#202C26] transition"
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
