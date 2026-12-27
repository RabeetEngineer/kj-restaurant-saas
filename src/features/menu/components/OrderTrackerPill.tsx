'use client';

import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Clock, CheckCircle2, ChefHat, X } from 'lucide-react';
import { Order, OrderStatus } from '@/features/orders';
import { formatOrderCode } from '@/features/orders/utils';

interface OrderTrackerPillProps {
  order: Order;
  onDismiss: () => void;
  offsetAboveCartBar?: boolean;
}

function getStepsForOrder(orderType: Order['orderType']): Array<{
  status: OrderStatus;
  label: string;
}> {
  if (orderType === 'Delivery') {
    return [
      { status: 'pending', label: 'Order Received' },
      { status: 'preparing', label: 'Preparing' },
      { status: 'ready', label: 'Ready for Dispatch' },
      { status: 'out_for_delivery', label: 'Out for Delivery' },
      { status: 'completed', label: 'Delivered' },
    ];
  }
  if (orderType === 'Takeaway') {
    return [
      { status: 'pending', label: 'Order Received' },
      { status: 'preparing', label: 'Preparing' },
      { status: 'ready', label: 'Ready for Pickup' },
      { status: 'completed', label: 'Picked Up' },
    ];
  }
  return [
    { status: 'pending', label: 'Received' },
    { status: 'preparing', label: 'Preparing' },
    { status: 'ready', label: 'Ready' },
    { status: 'completed', label: 'Completed' },
  ];
}

export function OrderTrackerPill({
  order,
  onDismiss,
  offsetAboveCartBar = false,
}: OrderTrackerPillProps) {
  const [expanded, setExpanded] = useState(false);
  const steps = getStepsForOrder(order.orderType);

  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.status === order.status)
  );
  const activeLabel = steps[currentIdx]?.label ?? order.status;

  return (
    <div
      className={`fixed left-3 right-3 sm:left-6 sm:right-auto sm:w-auto sm:min-w-[300px] sm:max-w-[400px] z-40 safe-bottom ${
        offsetAboveCartBar ? 'bottom-[72px] lg:bottom-4' : 'bottom-4'
      }`}
    >
      <div className="bg-white rounded-[16px] border border-[#E3E8DF] shadow-elevated overflow-hidden">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#F6F7F3] transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-white shrink-0"
              style={{
                backgroundColor:
                  order.status === 'ready' ||
                  order.status === 'out_for_delivery' ||
                  order.status === 'completed'
                    ? '#26845B'
                    : 'var(--tenant-primary, #176B52)',
              }}
            >
              {order.status === 'completed' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <ChefHat className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#202C26] whitespace-nowrap tabular-nums">
                #{formatOrderCode(order.id)} • {activeLabel}
              </p>
              <p className="text-[11px] text-[#68736C] truncate">
                {order.orderType === 'Delivery'
                  ? 'Home Delivery'
                  : order.orderType === 'Takeaway'
                  ? 'Self Pickup'
                  : order.table || 'Dine-In'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F1EB] text-[#176B52] border border-[#C5DDD1]">
              <Clock className="w-3 h-3" /> Live
            </span>
            {expanded ? (
              <ChevronDown className="w-4 h-4 text-[#68736C]" />
            ) : (
              <ChevronUp className="w-4 h-4 text-[#68736C]" />
            )}
          </div>
        </button>

        {expanded && (
          <div className="px-4 pb-4 pt-2 border-t border-[#E3E8DF] space-y-3">
            <div
              className="grid gap-1"
              style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
            >
              {steps.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div key={step.status} className="text-center">
                    <div
                      className={`h-1.5 rounded-full mb-1.5 ${
                        done ? 'bg-[#176B52]' : 'bg-[#EDF1EA]'
                      }`}
                    />
                    <span
                      className={`block text-[9.5px] font-bold leading-tight ${
                        done ? 'text-[#202C26]' : 'text-[#A1AAA2]'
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
                className="w-full min-h-[40px] rounded-[10px] bg-[#EDF1EA] hover:bg-[#E3E8DF] text-xs font-semibold text-[#202C26] flex items-center justify-center gap-1.5 transition"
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
