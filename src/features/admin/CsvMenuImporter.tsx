'use client';

import React, { useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, Upload, Download, CheckCircle2, AlertTriangle, XCircle, Trash2 } from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useMenu, priceFromCurrency, FALLBACK_DISH_IMAGE } from '@/features/menu';
import type { ImportMode, ImportResult, MenuItem } from '@/features/menu';
import {
  MAX_CSV_BYTES,
  SAMPLE_CSV,
  ParsedMenuRow,
  downloadTextFile,
  parseMenuCsv,
} from './csv';

const PREVIEW_LIMIT = 100;

export function CsvMenuImporter() {
  const { tenant, formatMoney, getItemPrice } = useTenant();
  const { menu, importMenuItems } = useMenu();

  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [rows, setRows] = useState<ParsedMenuRow[]>([]);
  const [fatal, setFatal] = useState<string>('');
  const [mode, setMode] = useState<ImportMode>('skip');
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const existingKeys = useMemo(
    () => new Set(menu.map((m) => `${m.name.trim().toLowerCase()}|${m.category.trim().toLowerCase()}`)),
    [menu]
  );

  const analysis = useMemo(() => {
    const valid = rows.filter((r) => r.errors.length === 0);
    const invalid = rows.length - valid.length;
    const existing = valid.filter((r) =>
      existingKeys.has(`${r.name.toLowerCase()}|${r.category.toLowerCase()}`)
    ).length;
    return { valid, invalid, existing, fresh: valid.length - existing };
  }, [rows, existingKeys]);

  const reset = () => {
    setRows([]);
    setFatal('');
    setFileName('');
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const loadText = (text: string, name: string) => {
    const parsed = parseMenuCsv(text);
    setFileName(name);
    setResult(null);
    setFatal(parsed.fatal ?? '');
    setRows(parsed.rows);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.(csv|txt)$/i.test(file.name) && file.type !== 'text/csv') {
      reset();
      setFatal('Please upload a .csv file. In Excel use File → Save As → CSV (Comma delimited).');
      return;
    }
    if (file.size > MAX_CSV_BYTES) {
      reset();
      setFatal('File is larger than 2 MB.');
      return;
    }
    loadText(await file.text(), file.name);
  };

  const toItem = (r: ParsedMenuRow): Omit<MenuItem, 'id'> => {
    const { pricePKR, priceAED } = priceFromCurrency(r.price, tenant.currency);
    return {
      name: r.name,
      category: r.category,
      pricePKR,
      priceAED,
      prepTime: r.prepTime,
      spice: r.spice,
      popular: false,
      available: true,
      description: r.description || 'Freshly prepared in our kitchen.',
      image: FALLBACK_DISH_IMAGE,
    };
  };

  const runImport = () => {
    if (analysis.valid.length === 0) return;
    const res = importMenuItems(analysis.valid.map(toItem), mode);
    setResult(res);
    setRows([]);
    setFileName('');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: tenant.primary }}
          >
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Bulk Menu Importer (CSV)</h3>
            <p className="text-xs text-slate-500">
              Columns: <span className="font-bold">Category, Name, Price, Description, PrepTime, SpiceLevel</span>.
              Prices are read in {tenant.currency}. Excel: File → Save As → CSV.
            </p>
          </div>
        </div>
        <button
          onClick={() => downloadTextFile('menu-import-sample.csv', SAMPLE_CSV)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700 self-start"
        >
          <Download className="w-3.5 h-3.5" /> Sample CSV
        </button>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
          dragging ? 'bg-slate-50' : 'bg-white'
        }`}
        style={{ borderColor: dragging ? tenant.accent : '#CBD5E1' }}
      >
        <Upload className="w-7 h-7 mx-auto text-slate-400 mb-2" />
        <p className="text-xs font-bold text-slate-700">
          Drag &amp; drop a CSV file here, or{' '}
          <button
            onClick={() => fileRef.current?.click()}
            className="underline font-extrabold"
            style={{ color: tenant.primary }}
          >
            browse
          </button>
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv,.txt"
          className="hidden"
          aria-label="Upload menu CSV"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        {fileName && <p className="text-[11px] text-slate-500 mt-1.5">Loaded: {fileName}</p>}
      </div>

      {fatal && (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" /> {fatal}
        </div>
      )}

      {result && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          Import complete: {result.added} added, {result.updated} updated, {result.skipped} skipped. New dishes are live on
          the QR menu now.
        </div>
      )}

      {rows.length > 0 && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {analysis.fresh} new
            </span>
            <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
              {analysis.existing} already on menu
            </span>
            <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              {analysis.invalid} with errors
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 max-h-72 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500 sticky top-0">
                <tr>
                  <th className="text-left px-3 py-2 font-bold">Line</th>
                  <th className="text-left px-3 py-2 font-bold">Category</th>
                  <th className="text-left px-3 py-2 font-bold">Name</th>
                  <th className="text-right px-3 py-2 font-bold">Price</th>
                  <th className="text-left px-3 py-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.slice(0, PREVIEW_LIMIT).map((r) => {
                  const bad = r.errors.length > 0;
                  const exists =
                    !bad && existingKeys.has(`${r.name.toLowerCase()}|${r.category.toLowerCase()}`);
                  return (
                    <tr key={r.line} className={bad ? 'bg-rose-50/50' : ''}>
                      <td className="px-3 py-2 text-slate-400">{r.line}</td>
                      <td className="px-3 py-2 text-slate-600">{r.category}</td>
                      <td className="px-3 py-2 font-bold text-slate-800">{r.name || '—'}</td>
                      <td className="px-3 py-2 text-right font-bold">
                        {r.price > 0 ? formatMoney(getItemPrice(priceFromCurrency(r.price, tenant.currency))) : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {bad ? (
                          <span className="flex items-center gap-1 text-rose-700 font-bold">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {r.errors.join('; ')}
                          </span>
                        ) : exists ? (
                          <span className="text-sky-700 font-bold">
                            {mode === 'update' ? 'Will update' : 'Will skip (exists)'}
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-bold">Will add</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.length > PREVIEW_LIMIT && (
            <p className="text-[11px] text-slate-500">
              Showing first {PREVIEW_LIMIT} of {rows.length} rows. All valid rows will be imported.
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              If a dish already exists:
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as ImportMode)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-extrabold"
              >
                <option value="skip">Skip it</option>
                <option value="update">Update price, prep time &amp; spice</option>
              </select>
            </label>
            <div className="flex items-center gap-2">
              <button
                onClick={reset}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
              <button
                onClick={runImport}
                disabled={analysis.valid.length === 0}
                className="px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-95"
                style={{ backgroundColor: tenant.accent }}
              >
                Import {analysis.valid.length} valid dish{analysis.valid.length === 1 ? '' : 'es'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
