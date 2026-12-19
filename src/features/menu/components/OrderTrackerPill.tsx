'use client';

import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Clock, CheckCircle2, ChefHat, X } from 'lucide-react';
import { Order, OrderStatus } from '@/features/orders';

interface OrderTrackerPillProps {
  order: Order;
  onDismiss: () => void;
}

const STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'pending', label: 'Received' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready' },
  { status: 'completed', label: 'Completed' },
];

export function OrderTrackerPill({ order, onDismiss }: OrderTrackerPillProps) {
  const [expanded, setExpanded] = useState(false);

  const currentIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.status === order.status)
  );

  return (
    <div className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-6 sm:w-96 z-40 safe-bottom">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{
                backgroundColor:
                  order.status === 'ready' || order.status === 'completed'
                    ? '#059669'
                    : 'var(--tenant-primary, #0B2559)',
              }}
            >
              {order.status === 'ready' || order.status === 'completed' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <ChefHat className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 truncate">
                {order.id} • {STEPS[currentIdx]?.label ?? order.status}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {order.table} ({order.orderType})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Clock className="w-3 h-3" /> Live
            </span>
            {expanded ? (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            )}
          </div>
        </button>

        {expanded && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3">
            <div className="grid grid-cols-4 gap-1.5">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div key={step.status} className="text-center">
                    <div
                      className={`h-1.5 rounded-full mb-1.5 ${
                        done ? 'bg-[#059669]' : 'bg-slate-200'
                      }`}
                    />
                    <span
                      className={`text-[10px] font-extrabold ${
                        done ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {order.status === 'completed' && (
              <button
                type="button"
                onClick={onDismiss}
                className="w-full min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 flex items-center justify-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Dismiss Tracker</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
