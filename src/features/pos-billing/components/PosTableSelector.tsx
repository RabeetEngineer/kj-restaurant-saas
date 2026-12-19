'use client';

import React from 'react';
import { TenantConfig } from '@/features/tenants';
import { Order } from '@/features/orders';

export interface FloorTableInfo {
  tbl: string;
  open: Order[];
  total: number;
  state: 'available' | 'cooking' | 'ready';
}

interface PosTableSelectorProps {
  tenant: TenantConfig;
  floor: FloorTableInfo[];
  posSelectedTable: string;
  onSelectTable: (tbl: string) => void;
  formatMoney: (amount: number) => string;
}

export function PosTableSelector({
  tenant,
  floor,
  posSelectedTable,
  onSelectTable,
  formatMoney,
}: PosTableSelectorProps) {
  const diningTables = floor.filter((f) => f.tbl !== 'Takeaway');
  const occupiedCount = diningTables.filter((f) => f.state !== 'available').length;

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">1. Table Floor Map</h2>
          <p className="text-xs text-slate-500">
            {occupiedCount} of {diningTables.length} tables occupied • tap a table to open or edit its bill
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> In kitchen
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Ready to bill
          </span>
        </div>
      </div>

      {floor.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">
          No active tables configured for this restaurant. Add tables in Owner Admin.
        </p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
          {floor.map(({ tbl, open, total, state }) => {
            const selected = posSelectedTable === tbl;
            const dot =
              state === 'cooking'
                ? 'bg-amber-500'
                : state === 'ready'
                ? 'bg-sky-500'
                : 'bg-emerald-500';
            return (
              <button
                key={tbl}
                type="button"
                onClick={() => onSelectTable(tbl)}
                aria-pressed={selected}
                className={`min-h-[64px] p-2.5 rounded-2xl border text-left transition-all ${
                  selected
                    ? 'ring-2 shadow-sm bg-white'
                    : state === 'cooking'
                    ? 'bg-amber-50/70 border-amber-300'
                    : state === 'ready'
                    ? 'bg-sky-50/70 border-sky-300'
                    : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                }`}
                style={
                  selected
                    ? ({
                        borderColor: tenant.primary,
                        '--tw-ring-color': tenant.primary,
                      } as React.CSSProperties)
                    : {}
                }
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 truncate">{tbl}</span>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                </div>
                <p className="text-[11px] font-bold mt-1 text-slate-600 tabular-nums">
                  {open.length > 0 ? formatMoney(total) : 'Available'}
                </p>
                {open.length > 0 && (
                  <p className="text-[10px] font-semibold text-slate-400 tabular-nums">
                    {open.reduce((s, o) => s + o.items.reduce((n, i) => n + i.qty, 0), 0)} items
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
