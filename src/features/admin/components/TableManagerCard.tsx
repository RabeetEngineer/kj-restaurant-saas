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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            Dining Tables ({tableRecords.length})
          </h3>
          <p className="text-xs text-slate-500">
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
            className="flex-1 px-3.5 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
          <button
            type="button"
            disabled={!newTableLabel.trim()}
            onClick={() => {
              void onAddTable(newTableLabel);
              setNewTableLabel('');
            }}
            className="min-h-[44px] px-4 rounded-xl bg-brand-primary text-brand-on-primary text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add Table</span>
          </button>
        </div>

        {tableRecords.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
            <Table2 className="w-6 h-6 mx-auto mb-2 text-slate-300" />
            No dining tables configured in database yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {tableRecords.map((tbl) => (
              <div
                key={tbl.id}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-extrabold text-slate-800 truncate">
                  {tbl.label}
                </span>
                <button
                  type="button"
                  onClick={() => void onDeleteTable(tbl.id)}
                  aria-label={`Delete ${tbl.label}`}
                  className="w-8 h-8 rounded-lg hover:bg-rose-100 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0"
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
