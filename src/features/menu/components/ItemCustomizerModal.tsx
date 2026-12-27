'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Flame, Minus, Plus, X } from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders, AddToCartOptions } from '@/features/orders';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';
import { MenuAddon, MenuItem, MenuPortion } from '../types';

export interface CustomizerProps {
  item: MenuItem;
  onClose: () => void;
  onConfirm?: (item: MenuItem, options: AddToCartOptions) => void;
  confirmLabel?: string;
  /** Use Jade Heritage POS tokens instead of tenant storefront variables. */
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
  const { tenant, featureFlags, getItemPrice, formatMoney } = useTenant();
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
  const [note, setNote] = useState<string>('');
  const [imgError, setImgError] = useState<boolean>(false);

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

  const formatPrice = (amount: number) => {
    if (!isPos && tenant.currency === 'PKR') {
      return `Rs. ${Math.round(amount).toLocaleString()}`;
    }
    return formatMoney(amount);
  };

  const toggleAddon = (idx: number) =>
    setSelectedAddons((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );

  const handleAdd = () => {
    if (!item.available) return;
    (onConfirm ?? addToCart)(item, {
      portion,
      addons,
      qty,
      note: note.trim() || undefined,
    });
    onClose();
  };

  const showHeroImage = Boolean(item.image && !imgError);
  const showUrdu = Boolean(featureFlags.dual_language_urdu && item.nameUrdu);
  const accentBg = isPos
    ? '#0F6B4E'
    : 'var(--storefront-cta-bg, var(--tenant-accent, #0F6B4E))';
  const accentFg = isPos ? '#FFFFFF' : 'var(--storefront-cta-fg, #FFFFFF)';

  return (
    <ModalPortal open={true} onClose={onClose} ariaLabel={`Customize ${item.name}`}>
      <div
        className="w-full sm:max-w-[480px] bg-white dark:bg-[#14201B] rounded-t-[22px] sm:rounded-[20px] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] border border-[#DCE5DE] dark:border-[#25372E] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Image (or compact header bar when no image is available) */}
        {showHeroImage ? (
          <div className="relative h-44 sm:h-48 w-full bg-[#E8ECE5] dark:bg-[#1B2A23] shrink-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image}
              alt={item.name}
              decoding="async"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-[#0E1F18] shadow-md flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>

            {(item.prepTime || item.spice) && (
              <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5">
                {item.prepTime && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#0E1F18] text-[11px] font-bold shadow-sm">
                    <Clock className="w-3 h-3 text-[#0F6B4E]" />
                    {item.prepTime}
                  </span>
                )}
                {item.spice && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0E2F24]/85 backdrop-blur-sm text-white text-[11px] font-semibold shadow-sm">
                    <Flame className="w-3 h-3 text-[#F59E0B]" />
                    {item.spice}
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="px-5 py-3 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              {item.prepTime && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F1EB] border border-[#C5DDD1] text-[#0F6B4E] text-[11px] font-bold">
                  <Clock className="w-3 h-3" />
                  {item.prepTime}
                </span>
              )}
              {item.spice && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F7EFE1] border border-[#EAD3AC] text-[#8F6523] text-[11px] font-semibold">
                  <Flame className="w-3 h-3" />
                  {item.spice}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] hover:bg-[#F1F5F2] text-[#64736B] hover:text-[#14231C] flex items-center justify-center shrink-0 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Dish Title, Urdu & Full Description */}
          <div className="space-y-1">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-extrabold text-base sm:text-lg text-[#0E1F18] dark:text-[#F2F5F0] leading-snug">
                {item.name}
              </h3>
              <span className="text-sm font-extrabold text-[#0F6B4E] tabular-nums shrink-0 pt-0.5">
                {formatPrice(unitPrice)}
              </span>
            </div>

            {showUrdu && (
              <p
                className="font-urdu text-[18px] leading-[1.85] text-[#1E3028] dark:text-[#DCE6DF] text-right break-words overflow-visible"
                dir="rtl"
              >
                {item.nameUrdu}
              </p>
            )}

            {item.description && (
              <p className="text-xs sm:text-[13px] text-[#42524A] dark:text-[#9AA89F] leading-relaxed pt-0.5">
                {item.description}
              </p>
            )}
          </div>

          {/* Dynamic Portions from Supabase */}
          {portions.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] uppercase tracking-wider">
                  Portion Size
                </p>
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#E6F1EB] text-[#0F6B4E]">
                  Required
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {portions.map((p, idx) => {
                  const active = idx === portionIdx;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setPortionIdx(idx)}
                      className={`min-h-[52px] rounded-[12px] border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-transparent shadow-card'
                          : 'bg-white dark:bg-[#0D1512] border-[#DCE5DE] dark:border-[#25372E] text-[#0E1F18] dark:text-[#F2F5F0] hover:bg-[#F4F8F5]'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: isPos
                                ? '#0F6B4E'
                                : 'var(--storefront-header-bg, var(--tenant-primary, #0F6B4E))',
                              color: '#FFFFFF',
                            }
                          : {}
                      }
                      aria-pressed={active}
                    >
                      <span className="block text-xs font-bold">{p.label}</span>
                      <span
                        className={`block text-xs mt-0.5 tabular-nums ${
                          active ? 'text-white/85' : 'text-[#64736B] dark:text-[#9AA89F]'
                        }`}
                      >
                        {formatPrice(getItemPrice(p))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dynamic Add-Ons from Supabase */}
          {addonOptions.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] uppercase tracking-wider">
                  Add-Ons
                </p>
                <span className="text-[10.5px] font-medium text-[#64736B] dark:text-[#9AA89F]">
                  Optional
                </span>
              </div>
              <div className="space-y-1.5">
                {addonOptions.map((a, idx) => {
                  const checked = selectedAddons.includes(idx);
                  return (
                    <button
                      key={a.label}
                      type="button"
                      onClick={() => toggleAddon(idx)}
                      className={`w-full min-h-[44px] flex items-center justify-between gap-3 rounded-[11px] border px-3 py-2 text-left transition ${
                        checked
                          ? 'bg-[#E6F1EB]/60 dark:bg-[#173025]'
                          : 'bg-white dark:bg-[#0D1512] hover:bg-[#F4F8F5] border-[#DCE5DE] dark:border-[#25372E]'
                      }`}
                      style={checked ? { borderColor: accentBg } : {}}
                      aria-pressed={checked}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'text-white border-transparent'
                              : 'border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B]'
                          }`}
                          style={
                            checked
                              ? { backgroundColor: accentBg, color: accentFg }
                              : {}
                          }
                        >
                          {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </span>
                        <span className="text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] truncate">
                          {a.label}
                        </span>
                      </span>
                      <span className="text-xs font-bold text-[#42524A] dark:text-[#9AA89F] shrink-0 tabular-nums">
                        + {formatPrice(getItemPrice(a))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Special Instructions / Kitchen Note */}
          <div>
            <label
              htmlFor="dish-special-instructions"
              className="flex items-center justify-between text-[11px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] uppercase tracking-wider mb-1.5"
            >
              <span>Special Instructions</span>
              <span className="text-[10.5px] font-medium normal-case tracking-normal text-[#64736B] dark:text-[#9AA89F]">
                Optional
              </span>
            </label>
            <input
              id="dish-special-instructions"
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Less spicy, extra sauce..."
              className="w-full h-10 px-3 rounded-[10px] border border-[#CFDAD2] dark:border-[#25372E] bg-[#F6F9F6] dark:bg-[#0D1512] text-xs font-medium text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/25 focus:border-[#0F6B4E] focus:bg-white transition"
            />
          </div>
        </div>

        {/* Footer: Quantity Stepper + Live Total CTA */}
        <div className="p-3.5 sm:p-4 border-t border-[#DCE5DE] dark:border-[#25372E] bg-[#F4F8F5] dark:bg-[#0D1512] flex items-center gap-2.5 safe-bottom shrink-0">
          <div className="flex items-center gap-1 rounded-[11px] bg-white dark:bg-[#14201B] border border-[#CFDAD2] dark:border-[#25372E] p-1 shrink-0">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-8 h-8 rounded-[8px] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23] flex items-center justify-center text-[#0E1F18] dark:text-[#F2F5F0]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-bold w-6 text-center tabular-nums text-[#0E1F18] dark:text-[#F2F5F0]">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(50, q + 1))}
              aria-label="Increase quantity"
              className="w-8 h-8 rounded-[8px] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23] flex items-center justify-center text-[#0E1F18] dark:text-[#F2F5F0]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={!item.available}
            onClick={handleAdd}
            className="flex-1 min-h-[44px] rounded-[11px] text-xs sm:text-sm font-bold shadow-[0_6px_16px_-6px_rgba(15,107,78,0.55)] flex items-center justify-center gap-2 px-3 hover:opacity-95 active:scale-[0.99] transition tabular-nums disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: accentBg, color: accentFg }}
          >
            <span className="truncate">
              {item.available
                ? `${confirmLabel} — ${formatPrice(lineTotal)}`
                : 'Sold Out'}
            </span>
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}

export const ItemCustomizer = ItemCustomizerModal;
