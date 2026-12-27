'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Smartphone,
  X,
  AlertCircle,
} from 'lucide-react';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';
import type { PaymentCollectionResult, PaymentMethod } from '../types';
import { calculateCashChange, getQuickCashAmounts } from '../utils';

export interface CollectPaymentModalProps {
  open: boolean;
  orderCode: string;
  customerName: string;
  totalAmount: number;
  currency?: string;
  initialMethod?: PaymentMethod;
  confirmLabel?: string;
  submitting?: boolean;
  formatMoney: (amount: number) => string;
  onClose: () => void;
  onConfirm: (result: PaymentCollectionResult) => void | Promise<void>;
}

const METHOD_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'Cash', label: 'Cash', icon: Banknote },
  { id: 'Card', label: 'Card', icon: CreditCard },
  { id: 'JazzCash / Easypaisa', label: 'JazzCash / Easypaisa', icon: Smartphone },
  { id: 'Bank', label: 'Bank', icon: Building2 },
];

export function CollectPaymentModal({
  open,
  orderCode,
  customerName,
  totalAmount,
  currency = 'PKR',
  initialMethod = 'Cash',
  confirmLabel = 'Confirm Payment',
  submitting = false,
  formatMoney,
  onClose,
  onConfirm,
}: CollectPaymentModalProps) {
  const safeTotal = Math.max(0, Math.round(Number(totalAmount) || 0));
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [cashInput, setCashInput] = useState<string>(String(safeTotal));

  useEffect(() => {
    if (open) {
      setMethod(
        initialMethod === 'JazzCash / QR' ? 'JazzCash / Easypaisa' : initialMethod
      );
      setCashInput(String(safeTotal));
    }
  }, [open, initialMethod, safeTotal]);

  const quickAmounts = useMemo(() => getQuickCashAmounts(safeTotal), [safeTotal]);

  const parsedReceived = useMemo(() => {
    const cleaned = cashInput.replace(/[^\d]/g, '');
    if (!cleaned) return 0;
    return Number.parseInt(cleaned, 10) || 0;
  }, [cashInput]);

  const cashCalc = useMemo(
    () => calculateCashChange(safeTotal, parsedReceived),
    [safeTotal, parsedReceived]
  );

  const isCash = method === 'Cash';
  const canConfirm = !submitting && (!isCash || cashCalc.isSufficient);

  if (!open) return null;

  const handleConfirm = () => {
    if (!canConfirm) return;
    void onConfirm({
      method,
      amountReceived: isCash ? parsedReceived : safeTotal,
      changeDue: isCash ? cashCalc.changeDue : 0,
    });
  };

  return (
    <ModalPortal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      ariaLabel={`Collect payment for ${orderCode}`}
      align="center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] bg-white dark:bg-[#14201B] rounded-[20px] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.34)] overflow-hidden my-auto flex flex-col max-h-[calc(100dvh-2.5rem)]"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#E6F1EB] dark:bg-[#176B52]/25 border border-[#C5DDD1] dark:border-[#176B52]/40 text-[#0F6B4E] dark:text-[#6EE7B7] flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-[#14231C] dark:text-[#F2F5F0] truncate">
                Collect Payment
              </h3>
              <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F] tabular-nums truncate">
                #{orderCode} · {customerName || 'Walk-In Guest'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close payment modal"
            className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] hover:bg-[#F1F5F2] text-[#64736B] hover:text-[#14231C] flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* Total Payable Card */}
          <div className="rounded-[14px] bg-[#0F6B4E] text-white px-4 py-3.5 flex items-center justify-between shadow-[0_8px_20px_-10px_rgba(15,107,78,0.6)]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                Total Payable
              </p>
              <p className="text-xs text-white/75 mt-0.5 truncate max-w-[180px]">
                {customerName || 'Walk-In Guest'}
              </p>
            </div>
            <p className="text-[24px] font-extrabold tabular-nums tracking-tight">
              {formatMoney(safeTotal)}
            </p>
          </div>

          {/* Payment Method Pills */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64736B] dark:text-[#9AA89F]">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-2">
              {METHOD_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMethod(opt.id)}
                    className={`h-10 px-3 rounded-[11px] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                      active
                        ? 'bg-[#0F6B4E] border-[#0F6B4E] text-white shadow-[0_4px_12px_-4px_rgba(15,107,78,0.5)]'
                        : 'bg-white dark:bg-[#0D1512] border-[#DCE5DE] dark:border-[#25372E] text-[#202C26] dark:text-[#F2F5F0] hover:border-[#9EC4B3] hover:bg-[#F4F8F5]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cash Received & Change / Baqaya */}
          {isCash ? (
            <div className="space-y-3 rounded-[14px] border border-[#DCE5DE] dark:border-[#25372E] bg-[#F7FAF8] dark:bg-[#0D1512] p-3.5">
              <div>
                <label
                  htmlFor="cash-received-input"
                  className="block text-[11px] font-bold text-[#3D4E45] dark:text-[#C5D1C9] mb-1.5"
                >
                  Cash Received ({currency})
                </label>
                <input
                  id="cash-received-input"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && canConfirm) {
                      e.preventDefault();
                      handleConfirm();
                    }
                  }}
                  placeholder={String(safeTotal)}
                  className="w-full h-11 px-3.5 rounded-[11px] border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[17px] font-extrabold text-[#14231C] dark:text-[#F2F5F0] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/25 focus:border-[#0F6B4E]"
                />
              </div>

              {/* Quick Rounded Notes */}
              <div className="flex flex-wrap gap-1.5">
                {quickAmounts.map((amt, idx) => {
                  const isExact = idx === 0 && amt === safeTotal;
                  const active = parsedReceived === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashInput(String(amt))}
                      className={`h-8 px-2.5 rounded-[9px] border text-[11.5px] font-bold tabular-nums transition ${
                        active
                          ? 'bg-[#0F6B4E] border-[#0F6B4E] text-white'
                          : 'bg-white dark:bg-[#14201B] border-[#DCE5DE] dark:border-[#25372E] text-[#202C26] dark:text-[#F2F5F0] hover:border-[#0F6B4E]/60 hover:text-[#0F6B4E]'
                      }`}
                    >
                      {isExact ? 'Exact' : formatMoney(amt)}
                    </button>
                  );
                })}
              </div>

              {/* Live Change / Shortage Banner */}
              {cashCalc.isSufficient ? (
                <div className="rounded-[11px] bg-[#E7F3EC] dark:bg-[#173025] border border-[#BBDDC8] dark:border-[#24523E] px-3 py-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B6B46] dark:text-[#6EE7B7]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Change / Baqaya
                  </span>
                  <span className="text-[16px] font-extrabold text-[#1B6B46] dark:text-[#6EE7B7] tabular-nums">
                    {formatMoney(cashCalc.changeDue)}
                  </span>
                </div>
              ) : (
                <div className="rounded-[11px] bg-[#FBEAEA] dark:bg-[#321B1B] border border-[#ECCACA] dark:border-[#5C2B2B] px-3 py-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B94848] dark:text-[#F5A0A0]">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Amount Short
                  </span>
                  <span className="text-[15px] font-extrabold text-[#B94848] dark:text-[#F5A0A0] tabular-nums">
                    {formatMoney(cashCalc.shortAmount)} short
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-[12px] bg-[#F4F8F5] dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] px-3.5 py-3 text-xs text-[#3D4E45] dark:text-[#C5D1C9] flex items-center justify-between gap-2">
              <span>Exact amount via {method}</span>
              <span className="font-extrabold text-[#0F6B4E] tabular-nums">
                {formatMoney(safeTotal)}
              </span>
            </div>
          )}

          <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] leading-snug">
            Collecting payment marks this order <strong>Paid</strong> only — kitchen
            status stays in the kitchen queue until the chef marks it complete.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#F4F8F5]/70 dark:bg-[#0D1512] border-t border-[#E3EAE5] dark:border-[#25372E] flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="h-10 px-4 rounded-[11px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#14231C] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="flex-1 h-10 rounded-[11px] bg-[#0F6B4E] hover:bg-[#0B523B] active:scale-[0.99] text-white text-xs font-bold shadow-[0_6px_16px_-6px_rgba(15,107,78,0.55)] disabled:bg-[#DCE5DE] disabled:text-[#7A8A81] disabled:shadow-none disabled:cursor-not-allowed transition"
          >
            {submitting ? 'Saving Payment…' : confirmLabel}
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}
