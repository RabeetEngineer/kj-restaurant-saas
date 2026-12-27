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
    <div className="bg-white rounded-[14px] p-4 sm:p-5 border border-[#E3E8DF] shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div>
          <h2 className="text-base font-bold text-[#202C26]">1. Table Floor Map</h2>
          <p className="text-xs text-[#68736C]">
            {occupiedCount} of {diningTables.length} tables occupied • tap a table to open or edit its bill
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-[#68736C]">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#26845B]" /> Available
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C48A32]" /> In kitchen
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#176B52]" /> Ready to bill
          </span>
        </div>
      </div>

      {floor.length === 0 ? (
        <p className="text-xs text-[#A1AAA2] py-6 text-center">
          No active tables configured for this restaurant. Add tables in Owner Admin.
        </p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
          {floor.map(({ tbl, open, total, state }) => {
            const selected = posSelectedTable === tbl;
            const dot =
              state === 'cooking'
                ? 'bg-[#C48A32]'
                : state === 'ready'
                ? 'bg-[#176B52]'
                : 'bg-[#26845B]';
            return (
              <button
                key={tbl}
                type="button"
                onClick={() => onSelectTable(tbl)}
                aria-pressed={selected}
                className={`min-h-[64px] p-2.5 rounded-[12px] border text-left transition-all ${
                  selected
                    ? 'ring-2 shadow-card bg-white'
                    : state === 'cooking'
                    ? 'bg-[#FAF1E2] border-[#EAD3AC]'
                    : state === 'ready'
                    ? 'bg-[#E6F1EB] border-[#C5DDD1]'
                    : 'bg-[#F6F7F3] border-[#E3E8DF] hover:bg-white'
                }`}
                style={
                  selected
                    ? ({
                        borderColor: tenant.primary || '#176B52',
                        '--tw-ring-color': tenant.primary || '#176B52',
                      } as React.CSSProperties)
                    : {}
                }
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#202C26] truncate">{tbl}</span>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                </div>
                <p className="text-[11px] font-bold mt-1 text-[#68736C] tabular-nums">
                  {open.length > 0 ? formatMoney(total) : 'Available'}
                </p>
                {open.length > 0 && (
                  <p className="text-[10px] font-semibold text-[#A1AAA2] tabular-nums">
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
