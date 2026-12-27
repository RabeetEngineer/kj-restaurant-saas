'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, Link2, Smartphone, AlertTriangle, QrCode } from 'lucide-react';
import { useTenant } from '@/features/tenants';
import type { TenantConfig } from '@/features/tenants';
import { useMenu } from '@/features/menu';
import { getPrintAdapter } from '@/shared/lib/print';
import { EmptyState } from '@/shared/components/ui/states';

interface QrStandeeGeneratorProps {
  onTestScan: (table: string) => void;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function buildMenuUrl(base: string, slug: string, table: string): string {
  return `${base.replace(/\/+$/, '')}/m/${encodeURIComponent(slug)}?table=${encodeURIComponent(table)}`;
}

function makeQr(url: string, dark: string): Promise<string> {
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 600,
    color: { dark, light: '#FFFFFF' },
  });
}

interface StandeeCard {
  table: string;
  url: string;
  qr: string;
}

function buildStandeesHtml(tenant: TenantConfig, cards: StandeeCard[]): string {
  const logo = esc(tenant.logoText);
  const items = cards
    .map(
      (c) => `<section class="card">
  <div class="top"><div class="logo">${logo}</div><h1>${esc(tenant.name)}</h1><p>${esc(tenant.tagline)}</p></div>
  <div class="scan">Scan to Order</div>
  <div class="qr"><img src="${c.qr}" alt="QR code for ${esc(c.table)}"/></div>
  <h2>${esc(c.table)}</h2>
  <p class="hint">Point your phone camera at the code to view the menu &amp; order from your table. No app needed.</p>
  <p class="url">${esc(c.url)}</p>
  <p class="foot">Powered by Karobar Jadeed &middot; www.karobar-jadeed.com</p>
</section>`
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(tenant.name)} - Table QR Standees</title>
<style>
@page { size: A4; margin: 10mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #111827; }
.sheet { display: flex; flex-wrap: wrap; gap: 8mm; justify-content: center; }
.card { width: 88mm; height: 128mm; border: 1.5px solid ${tenant.primary}; border-radius: 6mm; overflow: hidden; text-align: center; page-break-inside: avoid; break-inside: avoid; display: flex; flex-direction: column; align-items: center; }
.top { width: 100%; background: ${tenant.primary}; color: #fff; padding: 5mm 4mm 4mm; }
.logo { width: 11mm; height: 11mm; border-radius: 3mm; background: ${tenant.accent}; color: #fff; font-weight: 800; display: flex; align-items: center; justify-content: center; margin: 0 auto 2mm; font-size: 13px; }
h1 { font-size: 15px; margin: 0; } .top p { font-size: 9px; margin: 1mm 0 0; opacity: .8; }
.scan { margin-top: 4mm; background: ${tenant.accent}; color: #fff; font-size: 9px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; padding: 1.2mm 4mm; border-radius: 99px; }
.qr { margin-top: 3mm; padding: 2mm; border: 1px solid #e2e8f0; border-radius: 3mm; } .qr img { width: 50mm; height: 50mm; display: block; }
h2 { font-size: 20px; margin: 3mm 0 0; color: ${tenant.primary}; }
.hint { font-size: 8.5px; color: #475569; margin: 2mm 6mm 0; }
.url { font-size: 6.5px; color: #94a3b8; word-break: break-all; margin: 2mm 6mm 0; }
.foot { font-size: 7px; color: #64748b; margin: auto 0 3mm; }
</style></head><body><div class="sheet">${items}</div></body></html>`;
}

export function QrStandeeGenerator({ onTestScan }: QrStandeeGeneratorProps) {
  const { tenant, triggerToast } = useTenant();
  const { tables } = useMenu();

  const [table, setTable] = useState<string>(tables[4] ?? tables[0] ?? '');
  const [baseUrl, setBaseUrl] = useState<string>('');
  const [qr, setQr] = useState<string>('');
  const [qrError, setQrError] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  // Keep selected table valid as tables load asynchronously or are added/removed.
  useEffect(() => {
    if (tables.length === 0) {
      if (table !== '') setTable('');
    } else if (!tables.includes(table)) {
      setTable(tables[4] ?? tables[0]);
    }
  }, [tables, table]);

  // Default to the origin the owner is browsing from (editable for production domains).
  useEffect(() => {
    setBaseUrl(window.location.origin);
  }, []);

  const hasTables = tables.length > 0 && table.trim().length > 0;
  const safeBase = baseUrl.trim();
  const url = hasTables && safeBase ? buildMenuUrl(safeBase, tenant.slug, table) : '';
  const isLocal = /^https?:\/\/(localhost|127\.|192\.168\.|10\.)/i.test(safeBase);

  useEffect(() => {
    if (!url) {
      setQr('');
      return;
    }
    let cancelled = false;
    makeQr(url, tenant.primary)
      .then((data) => {
        if (!cancelled) {
          setQr(data);
          setQrError('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQr('');
          setQrError('Could not generate the QR code. Check the base URL.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [url, tenant.primary]);

  const printSelected = () => {
    if (!qr) return;
    void getPrintAdapter().printHtml(
      buildStandeesHtml(tenant, [{ table, url, qr }]),
      `${tenant.name}-${table}-QR`
    );
  };

  const printAll = async () => {
    if (!safeBase) return;
    setBusy(true);
    try {
      const cards = await Promise.all(
        tables.map(async (t) => {
          const u = buildMenuUrl(safeBase, tenant.slug, t);
          return { table: t, url: u, qr: await makeQr(u, tenant.primary) };
        })
      );
      void getPrintAdapter().printHtml(
        buildStandeesHtml(tenant, cards),
        `${tenant.name}-All-QR-Standees`
      );
    } catch {
      setQrError('Could not generate the print sheet.');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      triggerToast('Link Copied', `${table} menu link copied to clipboard.`);
    } catch {
      triggerToast('Copy Failed', 'Select the link below and copy it manually.', 'warning');
    }
  };

  const safeTableSlug = (table || 'table-1').replace(/\s+/g, '-').toLowerCase();
  const fileName = `${tenant.slug || 'menu'}-${safeTableSlug}-qr.png`;

  if (tables.length === 0) {
    return (
      <div className="bg-white rounded-[14px] p-5 border border-[#E3E8DF] shadow-card flex flex-col">
        <h3 className="text-base font-bold text-[#202C26]">Table QR Standee Generator</h3>
        <p className="text-xs text-[#68736C] mt-0.5 mb-4">
          Real, scannable QR codes that open this restaurant&apos;s menu pre-set to the table.
        </p>
        <EmptyState
          icon={<QrCode className="w-6 h-6" />}
          title="No tables configured yet"
          description="Add your first dining table in Table Management to generate scannable QR standees and printable table cards."
          className="py-10"
        />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[14px] p-5 border border-[#E3E8DF] shadow-card flex flex-col">
      <h3 className="text-base font-bold text-[#202C26]">Table QR Standee Generator</h3>
      <p className="text-xs text-[#68736C] mt-0.5 mb-4">
        Real, scannable QR codes that open this restaurant&apos;s menu pre-set to the table.
      </p>

      <label htmlFor="qr-table" className="block text-xs font-bold text-slate-700 mb-1.5">
        Select Table
      </label>
      <select
        id="qr-table"
        value={table}
        onChange={(e) => setTable(e.target.value)}
        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D2DAD0] text-xs font-semibold text-[#202C26] mb-3 focus:outline-none focus:border-[#176B52]"
      >
        {tables.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>

      <label htmlFor="qr-base" className="block text-xs font-bold text-slate-700 mb-1.5">
        Public site address
      </label>
      <input
        id="qr-base"
        type="url"
        value={baseUrl}
        onChange={(e) => setBaseUrl(e.target.value)}
        placeholder="https://menu.yourrestaurant.com"
        className="w-full px-3.5 py-2 rounded-[10px] border border-[#D2DAD0] text-xs mb-2 focus:outline-none focus:border-[#176B52]"
      />
      {isLocal && (
        <p className="flex items-start gap-1.5 text-[11px] font-semibold text-[#C48A32] bg-[#FAF1E2] border border-[#EAD3AC] rounded-[10px] px-2.5 py-2 mb-3">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          This is a local address — phones can&apos;t open it. Enter your live domain before printing.
        </p>
      )}

      {/* Standee preview */}
      <div
        className="rounded-3xl p-5 text-center text-white shadow-lg mx-auto w-full max-w-xs mt-2"
        style={{ backgroundColor: tenant.primary }}
      >
        <span
          className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-2"
          style={{ backgroundColor: tenant.accent }}
        >
          Scan to Order
        </span>
        <h4 className="text-lg font-extrabold">{tenant.name}</h4>
        <p className="text-sm font-bold text-white/85 mb-3">{table}</p>
        <div className="bg-white p-3 rounded-2xl inline-block shadow-inner">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR code for ${table}`} className="w-40 h-40" />
          ) : (
            <div className="w-40 h-40 flex items-center justify-center text-[11px] text-slate-400">
              {qrError || 'Generating…'}
            </div>
          )}
        </div>
        <p className="text-[11px] text-white/80 mt-3 font-medium">Point your camera here to view the menu &amp; order</p>
      </div>

      {url && <p className="text-[10px] text-slate-400 mt-2 break-all select-all text-center">{url}</p>}

      <div className="grid grid-cols-2 gap-2 mt-4">
        <button
          onClick={printSelected}
          disabled={!qr}
          className="py-2.5 rounded-xl text-white font-extrabold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
          style={{ backgroundColor: tenant.primary }}
        >
          <Printer className="w-3.5 h-3.5" /> Print Standee
        </button>
        <button
          onClick={() => void printAll()}
          disabled={busy || !safeBase}
          className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Printer className="w-3.5 h-3.5" /> {busy ? 'Preparing…' : `Print All (${tables.length})`}
        </button>
        <a
          href={qr || undefined}
          download={fileName}
          aria-disabled={!qr}
          className={`py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 ${
            qr ? '' : 'pointer-events-none opacity-50'
          }`}
        >
          <Download className="w-3.5 h-3.5" /> Download PNG
        </a>
        <button
          onClick={() => void copyLink()}
          disabled={!url}
          className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Link2 className="w-3.5 h-3.5" /> Copy Link
        </button>
      </div>

      <button
        onClick={() => onTestScan(table)}
        className="mt-2 w-full py-3 rounded-2xl text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition hover:opacity-95"
        style={{ backgroundColor: tenant.accent }}
      >
        <Smartphone className="w-4 h-4" />
        <span>Test {table} Scan Live</span>
      </button>
    </div>
  );
}
