'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, X } from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders, AddToCartOptions } from '@/features/orders';
import { MenuAddon, MenuItem, MenuPortion } from '../types';

export interface CustomizerProps {
  item: MenuItem;
  onClose: () => void;
  onConfirm?: (item: MenuItem, options: AddToCartOptions) => void;
  confirmLabel?: string;
  /** Use Royal Blue POS design tokens instead of tenant storefront variables. */
  variant?: 'storefront' | 'pos';
}

export function ItemCustomizerModal({
  item,
  onClose,
  onConfirm,
  confirmLabel = 'Add to Order',
  variant = 'storefront',
}: CustomizerProps) {
  const isPos = variant === 'pos';
  const { featureFlags, getItemPrice, formatMoney } = useTenant();
  const { addToCart } = useOrders();

  const portions = useMemo<MenuPortion[]>(
    () => (featureFlags.enable_portions ? item.portions ?? [] : []),
    [featureFlags.enable_portions, item.portions]
  );
  const addonOptions = useMemo<MenuAddon[]>(
    () => (featureFlags.enable_addons ? item.addons ?? [] : []),
    [featureFlags.enable_addons, item.addons]
  );

  const [portionIdx, setPortionIdx] = useState<number>(() => {
    if (portions.length === 0) return -1;
    const match = portions.findIndex((p) => p.pricePKR === item.pricePKR);
    return match >= 0 ? match : 0;
  });
  const [selectedAddons, setSelectedAddons] = useState<number[]>([]);
  const [qty, setQty] = useState<number>(1);

  const portion = portionIdx >= 0 ? portions[portionIdx] : undefined;
  const addons = selectedAddons.map((i) => addonOptions[i]).filter(Boolean);

  const unit = {
    pricePKR:
      (portion ? portion.pricePKR : item.pricePKR) +
      addons.reduce((s, a) => s + a.pricePKR, 0),
    priceAED:
      (portion ? portion.priceAED : item.priceAED) +
      addons.reduce((s, a) => s + a.priceAED, 0),
  };
  const unitPrice = getItemPrice(unit);
  const lineTotal = unitPrice * qty;

  const toggleAddon = (idx: number) =>
    setSelectedAddons((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );

  const handleAdd = () => {
    (onConfirm ?? addToCart)(item, { portion, addons, qty });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Customize ${item.name}`}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 flex items-start justify-between gap-3 border-b border-slate-100">
          <div className="min-w-0">
            <h3 className="font-extrabold text-base text-slate-900 leading-snug">
              {item.name}
            </h3>
            {item.nameUrdu && (
              <p className="font-urdu text-xs text-slate-600 mt-0.5" dir="rtl">
                {item.nameUrdu}
              </p>
            )}
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {portions.length > 0 && (
            <div>
              <p className="text-xs font-extrabold text-slate-800 mb-2 uppercase tracking-wide">
                Choose Portion Size
              </p>
              <div className="grid grid-cols-2 gap-2">
                {portions.map((p, idx) => {
                  const active = idx === portionIdx;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setPortionIdx(idx)}
                      className={`min-h-[52px] rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-transparent shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: isPos
                                ? '#0D6EFD'
                                : 'var(--storefront-header-bg, var(--tenant-primary, #0D6EFD))',
                              color: '#FFFFFF',
                            }
                          : {}
                      }
                      aria-pressed={active}
                    >
                      <span className="block text-xs font-extrabold">{p.label}</span>
                      <span
                        className={`block text-xs mt-0.5 tabular-nums ${
                          active ? 'text-white/80' : 'text-slate-500'
                        }`}
                      >
                        {formatMoney(getItemPrice(p))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {addonOptions.length > 0 && (
            <div>
              <p className="text-xs font-extrabold text-slate-800 mb-2 uppercase tracking-wide">
                Add-ons{' '}
                <span className="normal-case font-semibold text-slate-400">(optional)</span>
              </p>
              <div className="space-y-2">
                {addonOptions.map((a, idx) => {
                  const checked = selectedAddons.includes(idx);
                  return (
                    <button
                      key={a.label}
                      type="button"
                      onClick={() => toggleAddon(idx)}
                      className={`w-full min-h-[48px] flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                        checked
                          ? 'bg-slate-50'
                          : 'bg-white hover:bg-slate-50 border-slate-200'
                      }`}
                      style={
                        checked
                          ? {
                              borderColor: isPos
                                ? '#0D6EFD'
                                : 'var(--storefront-cta-bg, var(--tenant-accent, #0D6EFD))',
                            }
                          : {}
                      }
                      aria-pressed={checked}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            checked ? 'text-white border-transparent' : 'border-slate-300 bg-white'
                          }`}
                          style={
                            checked
                              ? {
                                  backgroundColor: isPos
                                    ? '#0D6EFD'
                                    : 'var(--storefront-cta-bg, var(--tenant-accent, #0D6EFD))',
                                }
                              : {}
                          }
                        >
                          {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </span>
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {a.label}
                        </span>
                      </span>
                      <span className="text-xs font-extrabold text-slate-600 shrink-0 tabular-nums">
                        + {formatMoney(getItemPrice(a))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center gap-3 safe-bottom">
          <div className="flex items-center gap-1 rounded-xl bg-white border border-slate-200 p-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-10 h-10 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-700"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-sm font-extrabold w-6 text-center tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(50, q + 1))}
              aria-label="Increase quantity"
              className="w-10 h-10 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-700"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="flex-1 min-h-[48px] rounded-2xl text-sm font-extrabold shadow-md flex items-center justify-between px-4 hover:opacity-95 active:scale-[0.99] transition tabular-nums"
            style={{
              backgroundColor: isPos
                ? '#0D6EFD'
                : 'var(--storefront-cta-bg, var(--tenant-accent, #0D6EFD))',
              color: isPos ? '#FFFFFF' : 'var(--storefront-cta-fg, #FFFFFF)',
            }}
          >
            <span>{confirmLabel}</span>
            <span>{formatMoney(lineTotal)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export const ItemCustomizer = ItemCustomizerModal;
