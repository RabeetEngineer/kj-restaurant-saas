'use client';

import React from 'react';
import { MessageSquare, Printer, X } from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import { OrderItem, extractOrderWaiter } from '@/features/orders';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';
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

  const isPreview = Boolean(receipt.isPreview ?? receipt.paymentStatus !== 'paid');
  const isPaid = receipt.paymentStatus === 'paid' || !isPreview;

  return (
    <ModalPortal
      open={Boolean(receipt)}
      onClose={onClose}
      ariaLabel={isPreview ? 'Order bill preview' : 'Thermal receipt'}
      align="center"
    >
      <div
        className="bg-white dark:bg-[#14201B] rounded-[20px] max-w-[400px] w-full shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] border border-[#DCE5DE] dark:border-[#25372E] flex flex-col max-h-[calc(100dvh-2.5rem)] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-[11px] bg-[#E6F1EB] dark:bg-[#176B52]/25 border border-[#C5DDD1] dark:border-[#176B52]/40 text-[#0F6B4E] dark:text-[#6EE7B7] flex items-center justify-center shrink-0">
              <Printer className="w-4 h-4" />
            </div>
            <h3 className="text-[14.5px] font-bold text-[#14231C] dark:text-[#F2F5F0] truncate">
              {isPreview ? 'Order Bill — Preview' : 'Bill Settled — Receipt'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] hover:bg-[#F1F5F2] text-[#64736B] hover:text-[#14231C] flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          <div className="mx-auto bg-[#F6F7F3] border border-[#D2DAD0] shadow-inner px-3.5 py-2.5 font-mono text-[11px] leading-tight text-[#202C26] max-w-[300px] tabular-nums rounded-[10px]">
            <div className="text-center">
              <p className="text-[13px] font-bold">{tenant.name}</p>
              <p>{tenant.city}</p>
              <p>WhatsApp: {tenant.whatsapp}</p>
            </div>
            <div className="border-t border-dashed border-[#A1AAA2] my-1.5" />
            <p>Receipt: {receipt.id}</p>
            <p>
              {receipt.table ? `${receipt.table} · ` : ''}
              {receipt.orderType}
            </p>
            <p>
              {receipt.settledDate} {receipt.settledAt}
            </p>
            <p>Guest: {receipt.customerName}</p>
            {extractOrderWaiter(receipt.notes) && (
              <p>Waiter: {extractOrderWaiter(receipt.notes)}</p>
            )}
            <div className="border-t border-dashed border-[#A1AAA2] my-1.5" />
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
                  {opts && <p className="pl-3 text-[10px] text-[#68736C]">{opts}</p>}
                </div>
              );
            })}
            <div className="border-t border-dashed border-[#A1AAA2] my-1.5" />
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
            <div className="border-t border-dashed border-[#A1AAA2] my-1.5" />
            <div className="flex justify-between text-[13px] font-bold">
              <span>TOTAL</span>
              <span>{formatMoney(receipt.grandTotal)}</span>
            </div>
            <div className="mt-1 space-y-0.5 text-[10.5px]">
              <div className="flex justify-between">
                <span>Payment Status</span>
                <span className={isPaid ? 'font-bold text-[#0F6B4E]' : 'font-bold text-[#B94848]'}>
                  {isPaid ? 'PAID' : 'UNPAID'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Method</span>
                <span className="font-semibold">{receipt.paymentMethod}</span>
              </div>
              {isPaid &&
                receipt.paymentMethod === 'Cash' &&
                receipt.amountReceived !== undefined &&
                receipt.amountReceived > 0 && (
                  <>
                    <div className="flex justify-between">
                      <span>Cash Received</span>
                      <span>{formatMoney(receipt.amountReceived)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#0F6B4E]">
                      <span>Change / Baqaya</span>
                      <span>
                        {formatMoney(
                          receipt.changeDue ??
                            Math.max(0, receipt.amountReceived - receipt.grandTotal)
                        )}
                      </span>
                    </div>
                  </>
                )}
            </div>
            <div className="border-t border-dashed border-[#A1AAA2] my-1.5" />
            <div className="text-center text-[10px]">
              <p>Thank you for dining with us!</p>
              <p>Powered by Karobar Jadeed</p>
              <p>www.karobar-jadeed.com</p>
            </div>
          </div>
        </div>

        <div className="shrink-0 px-5 py-4 border-t border-[#E3EAE5] dark:border-[#25372E] bg-[#F4F8F5]/70 dark:bg-[#0D1512]">
          <div>
            <label
              htmlFor="receipt-phone"
              className="block text-[11px] font-bold text-[#64736B] dark:text-[#9AA89F] mb-1"
            >
              Customer WhatsApp number
            </label>
            <input
              id="receipt-phone"
              type="tel"
              value={guestPhone}
              onChange={(e) => onGuestPhoneChange(e.target.value)}
              placeholder={tenant.currency === 'AED' ? '05x xxx xxxx' : '03xx xxxxxxx'}
              className="w-full px-3 h-9 text-xs border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#14231C] dark:text-[#F2F5F0] rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E]"
            />
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                void getPrintAdapter().printHtml(
                  buildThermalReceiptHtml(tenant, receipt, getItemPrice, formatMoney),
                  `Receipt-${receipt.id}`
                )
              }
              className="h-9 rounded-[10px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] hover:bg-[#EDF1EA] text-[#14231C] dark:text-[#F2F5F0] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" /> Print Thermal
            </button>
            <a
              href={receiptWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 rounded-[10px] bg-[#26845B] hover:bg-[#1E6C4A] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Receipt
            </a>
          </div>
          <button
            type="button"
            onClick={onDone}
            className="mt-2 w-full h-10 rounded-[11px] bg-[#0F6B4E] hover:bg-[#0B523B] active:scale-[0.99] text-white font-bold text-xs transition shadow-[0_6px_16px_-6px_rgba(15,107,78,0.55)]"
          >
            Done
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}
