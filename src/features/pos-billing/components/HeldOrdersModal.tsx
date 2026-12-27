'use client';

import React, { useEffect, useState } from 'react';
import { Clock, PauseCircle, Play, Trash2, User, X } from 'lucide-react';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';
import type { HeldOrder } from '../types';

interface HeldOrdersModalProps {
  open: boolean;
  heldOrders: HeldOrder[];
  formatMoney: (amount: number) => string;
  onResume: (order: HeldOrder) => void;
  onDelete: (heldId: string) => void;
  onClose: () => void;
}

function formatRelativeTime(timestamp: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function HeldOrdersModal({
  open,
  heldOrders,
  formatMoney,
  onResume,
  onDelete,
  onClose,
}: HeldOrdersModalProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  return (
    <ModalPortal open={open} onClose={onClose} ariaLabel="Held Orders">
      <div
        className="w-full sm:max-w-[500px] bg-white dark:bg-[#14201B] rounded-t-[22px] sm:rounded-[20px] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] border border-[#DCE5DE] dark:border-[#25372E] flex flex-col max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-b from-[#FBF6EC] to-white dark:from-[#241F15] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#F7EFE1] dark:bg-[#C69749]/20 border border-[#E5C98E] dark:border-[#C69749]/40 text-[#9B6E24] dark:text-[#F0C878] flex items-center justify-center shrink-0 shadow-sm">
              <PauseCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-[#14231C] dark:text-[#F2F5F0] tracking-[-0.01em] truncate">
                Held Orders ({heldOrders.length})
              </h3>
              <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F] truncate">
                Resume a parked bill right back into the POS cart
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close held orders"
            className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] text-[#64736B] hover:text-[#14231C] dark:hover:text-[#F2F5F0] hover:border-[#B9CBC0] hover:bg-[#F1F5F2] dark:hover:bg-[#1B2A23] flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-2.5">
          {heldOrders.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#D6E0D9] dark:border-[#25372E] bg-[#F8FAF8] dark:bg-[#0D1512] py-10 px-4 text-center">
              <div className="w-11 h-11 rounded-[12px] bg-[#F7EFE1] border border-[#E5C98E]/70 text-[#9B6E24] flex items-center justify-center mx-auto mb-3 shadow-sm">
                <PauseCircle className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#14231C] dark:text-[#F2F5F0]">
                No held orders
              </p>
              <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F] mt-1 max-w-[260px] mx-auto">
                Tap &ldquo;Hold&rdquo; on an active cart to park it here for the next customer.
              </p>
            </div>
          ) : (
            heldOrders.map((held) => {
              const itemCount = held.items.reduce((sum, i) => sum + i.qty, 0);
              return (
                <div
                  key={held.id}
                  className="rounded-[13px] border border-[#E1E8E3] dark:border-[#25372E] bg-white dark:bg-[#0D1512] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#9EC4B3] hover:bg-[#F5F9F6]/60 dark:hover:bg-[#1B2A23]/60 transition"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12.5px] font-bold text-[#14231C] dark:text-[#F2F5F0] truncate">
                        {held.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E6F1EB] text-[#0F6B4E] border border-[#C5DDD1]">
                        {held.orderType}
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F7EFE1] text-[#8F6523] border border-[#E5C98E]/70 tabular-nums">
                        <Clock className="w-2.5 h-2.5" />
                        {formatRelativeTime(held.heldAt, nowMs)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#64736B] dark:text-[#9AA89F]">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {held.waiter || 'Counter Staff'}
                      </span>
                      <span className="tabular-nums">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </span>
                      <span className="font-bold text-[#0F6B4E] tabular-nums">
                        {formatMoney(held.total)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onResume(held)}
                      className="h-9 px-3.5 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] active:scale-[0.99] text-white text-xs font-bold inline-flex items-center gap-1.5 transition shadow-[0_4px_12px_-4px_rgba(15,107,78,0.5)]"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(held.id)}
                      title="Delete held order"
                      aria-label={`Delete held order ${held.label}`}
                      className="w-9 h-9 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#64736B] hover:border-[#ECCACA] hover:bg-[#F9EAEA] hover:text-[#B94848] flex items-center justify-center transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
