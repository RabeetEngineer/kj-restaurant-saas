'use client';

import React, { useState } from 'react';
import { Plus, Table2, Trash2 } from 'lucide-react';
import type { TableRecord } from '@/features/menu/MenuContext';
import { QrStandeeGenerator } from '../QrStandeeGenerator';

interface TableManagerCardProps {
  tableRecords: TableRecord[];
  onTestScan: (table: string) => void;
  onAddTable: (label: string) => Promise<void>;
  onDeleteTable: (id: string) => Promise<void>;
}

export function TableManagerCard({
  tableRecords,
  onTestScan,
  onAddTable,
  onDeleteTable,
}: TableManagerCardProps) {
  const [newTableLabel, setNewTableLabel] = useState('');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-6 bg-white dark:bg-[#14201B] rounded-[14px] p-4 border border-[#E3E8DF] dark:border-[#25372E] shadow-card space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
            Dining Tables ({tableRecords.length})
          </h3>
          <p className="text-xs text-[#68736C] dark:text-[#9AA89F]">
            Manage floor tables linked to QR standees and Counter POS.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newTableLabel}
            onChange={(e) => setNewTableLabel(e.target.value)}
            placeholder="e.g., Table 09 or Patio 2"
            aria-label="New table label"
            className="flex-1 px-3.5 min-h-[42px] text-xs bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px] focus:outline-none focus:border-[#176B52]"
          />
          <button
            type="button"
            disabled={!newTableLabel.trim()}
            onClick={() => {
              void onAddTable(newTableLabel);
              setNewTableLabel('');
            }}
            className="min-h-[42px] px-4 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Table</span>
          </button>
        </div>

        {tableRecords.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#A1AAA2] border border-dashed border-[#D2DAD0] rounded-[12px]">
            <Table2 className="w-6 h-6 mx-auto mb-2 text-[#A1AAA2]" />
            No dining tables configured in database yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {tableRecords.map((tbl) => (
              <div
                key={tbl.id}
                className="p-3 rounded-[10px] bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-between gap-2"
              >
                <span className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                  {tbl.label}
                </span>
                <button
                  type="button"
                  onClick={() => void onDeleteTable(tbl.id)}
                  aria-label={`Delete ${tbl.label}`}
                  className="w-8 h-8 rounded-[8px] hover:bg-[#F9EAEA] text-[#A1AAA2] hover:text-[#C45454] flex items-center justify-center shrink-0 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-6">
        <QrStandeeGenerator onTestScan={onTestScan} />
      </div>
    </div>
  );
}
