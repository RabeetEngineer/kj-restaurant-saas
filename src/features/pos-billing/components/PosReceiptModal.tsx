'use client';

import React from 'react';
import { MessageSquare, Printer, X } from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import { OrderItem } from '@/features/orders';
import { getPrintAdapter } from '@/shared/lib/print';
import { SettledReceiptOrder } from '../types';
import { buildThermalReceiptHtml, describeLineOptions } from '../utils';

interface PosReceiptModalProps {
  tenant: TenantConfig;
  receipt: SettledReceiptOrder | null;
  guestPhone: string;
  onGuestPhoneChange: (phone: string) => void;
  receiptWhatsAppUrl: string;
  getItemPrice: (item: OrderItem) => number;
  formatMoney: (amount: number) => string;
  onClose: () => void;
  onDone: () => void;
}

export function PosReceiptModal({
  tenant,
  receipt,
  guestPhone,
  onGuestPhoneChange,
  receiptWhatsAppUrl,
  getItemPrice,
  formatMoney,
  onClose,
  onDone,
}: PosReceiptModalProps) {
  if (!receipt) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Thermal receipt"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-[#E5E7EB] my-auto max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-[#111827]">Bill Settled — Receipt</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="w-9 h-9 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111827] flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mx-auto bg-[#FFFEF8] border border-slate-300 shadow-inner px-4 py-4 font-mono text-[12px] leading-snug text-slate-900 max-w-[300px] tabular-nums">
          <div className="text-center">
            <p className="text-sm font-bold">{tenant.name}</p>
            <p>{tenant.city}</p>
            <p>WhatsApp: {tenant.whatsapp}</p>
          </div>
          <div className="border-t border-dashed border-slate-500 my-2" />
          <p>Receipt: {receipt.id}</p>
          <p>
            {receipt.table} · {receipt.orderType}
          </p>
          <p>
            {receipt.settledDate} {receipt.settledAt}
          </p>
          <p>Guest: {receipt.customerName}</p>
          <div className="border-t border-dashed border-slate-500 my-2" />
          {receipt.items.map((i) => {
            const opts = describeLineOptions(i);
            return (
              <div key={i.lineKey ?? i.id} className="mb-1">
                <div className="flex justify-between gap-2">
                  <span>
                    {i.qty} x {i.name}
                  </span>
                  <span className="shrink-0">{formatMoney(getItemPrice(i) * i.qty)}</span>
                </div>
                {opts && <p className="pl-3 text-[10px] text-slate-600">{opts}</p>}
              </div>
            );
          })}
          <div className="border-t border-dashed border-slate-500 my-2" />
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatMoney(receipt.subtotal)}</span>
          </div>
          {receipt.discount > 0 && (
            <div className="flex justify-between">
              <span>Discount ({receipt.discountPercent}%)</span>
              <span>-{formatMoney(receipt.discount)}</span>
            </div>
          )}
          {receipt.serviceCharge > 0 && (
            <div className="flex justify-between">
              <span>Service ({tenant.serviceChargeRate}%)</span>
              <span>{formatMoney(receipt.serviceCharge)}</span>
            </div>
          )}
          {receipt.tax > 0 && (
            <div className="flex justify-between">
              <span>Tax ({tenant.taxRate}%)</span>
              <span>{formatMoney(receipt.tax)}</span>
            </div>
          )}
          <div className="border-t border-dashed border-slate-500 my-2" />
          <div className="flex justify-between text-sm font-bold">
            <span>TOTAL</span>
            <span>{formatMoney(receipt.grandTotal)}</span>
          </div>
          <p>Paid via {receipt.paymentMethod}</p>
          <div className="border-t border-dashed border-slate-500 my-2" />
          <div className="text-center text-[11px]">
            <p>Thank you for dining with us!</p>
            <p>Powered by Karobar Jadeed</p>
            <p>www.karobar-jadeed.com</p>
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="receipt-phone"
            className="block text-[11px] font-bold text-slate-600 mb-1"
          >
            Customer WhatsApp number
          </label>
          <input
            id="receipt-phone"
            type="tel"
            value={guestPhone}
            onChange={(e) => onGuestPhoneChange(e.target.value)}
            placeholder={tenant.currency === 'AED' ? '05x xxx xxxx' : '03xx xxxxxxx'}
            className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl focus:outline-none"
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              void getPrintAdapter().printHtml(
                buildThermalReceiptHtml(tenant, receipt, getItemPrice, formatMoney),
                `Receipt-${receipt.id}`
              )
            }
            className="min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print Thermal
          </button>
          <a
            href={receiptWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Receipt
          </a>
        </div>
        <button
          type="button"
          onClick={onDone}
          className="mt-2 w-full min-h-[42px] rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white font-semibold text-xs transition shadow-card"
        >
          Done
        </button>
      </div>
    </div>
  );
}
