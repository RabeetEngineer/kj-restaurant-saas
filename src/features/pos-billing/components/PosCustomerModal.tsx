'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, MapPin, Phone, Plus, Search, User, UserPlus, X } from 'lucide-react';
import type { PosCustomer } from '../types';

interface PosCustomerModalProps {
  open: boolean;
  initialName?: string;
  initialPhone?: string;
  initialAddress?: string;
  selectedCustomerName?: string;
  customers: PosCustomer[];
  onSelectCustomer: (customer: PosCustomer, options?: { isNewOrEdited?: boolean }) => void;
  onClose: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function PosCustomerModal({
  open,
  initialName = '',
  initialPhone = '',
  initialAddress = '',
  selectedCustomerName = '',
  customers,
  onSelectCustomer,
  onClose,
}: PosCustomerModalProps) {
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState<string>(initialName);
  const [phone, setPhone] = useState<string>(initialPhone);
  const [address, setAddress] = useState<string>(initialAddress);
  const [search, setSearch] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setPhone(initialPhone);
      setAddress(initialAddress);
      setSearch('');
      setError('');
    }
  }, [open, initialName, initialPhone, initialAddress]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
    );
  }, [customers, search]);

  if (!open || !mounted) return null;

  const isEditing = Boolean(initialName.trim());

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Customer name is required.');
      return;
    }
    const trimmedPhone = phone.trim() || undefined;
    const trimmedAddress = address.trim() || undefined;

    const existing = customers.find(
      (c) => c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    const isUnchangedExisting = Boolean(
      existing &&
        (existing.phone?.trim() || undefined) === trimmedPhone &&
        (existing.address?.trim() || undefined) === trimmedAddress
    );

    setError('');
    onSelectCustomer(
      {
        name: trimmedName,
        phone: trimmedPhone,
        address: trimmedAddress,
      },
      { isNewOrEdited: !isUnchangedExisting }
    );
    setName('');
    setPhone('');
    setAddress('');
    setSearch('');
    onClose();
  };

  const handleQuickSelect = (customer: PosCustomer) => {
    onSelectCustomer(customer, { isNewOrEdited: false });
    setName('');
    setPhone('');
    setAddress('');
    setSearch('');
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] bg-[#0B221B]/50 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add or Select Customer"
    >
      <div
        className="w-full sm:max-w-[460px] bg-white dark:bg-[#14201B] rounded-t-[22px] sm:rounded-[20px] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] border border-[#DCE5DE] dark:border-[#25372E] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#E6F1EB] dark:bg-[#176B52]/25 border border-[#C5DDD1] dark:border-[#176B52]/40 text-[#0F6B4E] dark:text-[#6EE7B7] flex items-center justify-center shrink-0 shadow-sm">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-[#14231C] dark:text-[#F2F5F0] tracking-[-0.01em] truncate">
                {isEditing ? 'Edit Customer Details' : 'Add / Select Customer'}
              </h3>
              <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F] truncate">
                Save details to attach directly to this order
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer modal"
            className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] text-[#64736B] hover:text-[#14231C] dark:hover:text-[#F2F5F0] hover:border-[#B9CBC0] hover:bg-[#F1F5F2] dark:hover:bg-[#1B2A23] flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="px-5 py-4 space-y-4 overflow-y-auto">
          {/* Add / Edit Customer Form */}
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="pos-customer-name"
                  className="block text-[11.5px] font-semibold text-[#1E2E26] dark:text-[#E5EBE7] mb-1.5"
                >
                  Name <span className="text-[#C45454]">*</span>
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="pos-customer-name"
                    type="text"
                    autoFocus
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="e.g. Ahmed Khan"
                    className={`w-full h-10 pl-9 pr-3 rounded-[10px] border bg-[#FAFBF9] dark:bg-[#0D1512] text-[12.5px] text-[#14231C] dark:text-[#F2F5F0] placeholder:text-[#9AA59E] focus:bg-white dark:focus:bg-[#0D1512] focus:outline-none focus:ring-2 transition ${
                      error
                        ? 'border-[#C45454] focus:ring-[#C45454]/20 focus:border-[#C45454]'
                        : 'border-[#DCE5DE] dark:border-[#25372E] focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E]'
                    }`}
                  />
                </div>
                {error && <p className="text-[11px] font-medium text-[#C45454] mt-1">{error}</p>}
              </div>

              <div>
                <label
                  htmlFor="pos-customer-phone"
                  className="block text-[11.5px] font-semibold text-[#1E2E26] dark:text-[#E5EBE7] mb-1.5"
                >
                  Phone <span className="text-[#73837B] font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="pos-customer-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full h-10 pl-9 pr-3 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-[#FAFBF9] dark:bg-[#0D1512] text-[12.5px] text-[#14231C] dark:text-[#F2F5F0] placeholder:text-[#9AA59E] tabular-nums focus:bg-white dark:focus:bg-[#0D1512] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E] transition"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="pos-customer-address"
                className="block text-[11.5px] font-semibold text-[#1E2E26] dark:text-[#E5EBE7] mb-1.5"
              >
                Address <span className="text-[#73837B] font-normal">(optional)</span>
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-2.5 pointer-events-none" />
                <textarea
                  id="pos-customer-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, block, or delivery instructions"
                  className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-[#FAFBF9] dark:bg-[#0D1512] text-[12.5px] text-[#14231C] dark:text-[#F2F5F0] placeholder:text-[#9AA59E] focus:bg-white dark:focus:bg-[#0D1512] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E] resize-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-[11px] bg-[#0F6B4E] hover:bg-[#0B523B] active:scale-[0.99] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_6px_16px_-6px_rgba(15,107,78,0.55)] transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/40"
            >
              <Plus className="w-4 h-4" />
              {isEditing ? 'Update & Select Customer' : 'Save & Select Customer'}
            </button>
          </form>

          {/* Existing / Recent Customers */}
          {customers.length > 0 && (
            <div className="pt-3.5 border-t border-[#E3EAE5] dark:border-[#25372E] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[12px] font-bold text-[#14231C] dark:text-[#F2F5F0]">
                  Saved &amp; Recent Customers
                </h4>
                <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-[#E6F1EB] dark:bg-[#176B52]/25 text-[#0F6B4E] dark:text-[#6EE7B7] text-[10.5px] font-bold tabular-nums">
                  {filteredCustomers.length}
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, phone, or area..."
                  className="w-full h-9 pl-9 pr-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-[#F4F7F4] dark:bg-[#0D1512] text-[12px] text-[#14231C] dark:text-[#F2F5F0] placeholder:text-[#929E97] focus:bg-white dark:focus:bg-[#0D1512] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E] transition"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear customer search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-[#73837B] hover:text-[#14231C] hover:bg-[#E3EAE5] flex items-center justify-center transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="max-h-[168px] overflow-y-auto space-y-1.5 pr-0.5">
                {filteredCustomers.length === 0 ? (
                  <div className="py-5 text-center rounded-[12px] border border-dashed border-[#D6E0D9] dark:border-[#25372E] bg-[#F8FAF8] dark:bg-[#0D1512]">
                    <p className="text-[11.5px] font-medium text-[#64736B] dark:text-[#9AA89F]">
                      No matching customers found.
                    </p>
                  </div>
                ) : (
                  filteredCustomers.map((c) => {
                    const isSelected =
                      selectedCustomerName.trim().toLowerCase() === c.name.trim().toLowerCase();
                    const subtitle = [c.phone, c.address].filter(Boolean).join(' • ');
                    return (
                      <button
                        key={`${c.name.toLowerCase()}-${c.phone || ''}`}
                        type="button"
                        onClick={() => handleQuickSelect(c)}
                        className={`w-full text-left px-3 py-2.5 rounded-[12px] border transition flex items-center gap-3 group ${
                          isSelected
                            ? 'border-[#0F6B4E] bg-[#E8F3EE] dark:bg-[#176B52]/20 shadow-[0_2px_8px_-4px_rgba(15,107,78,0.28)]'
                            : 'border-[#E1E8E3] dark:border-[#25372E] bg-white dark:bg-[#0D1512] hover:border-[#9EC4B3] hover:bg-[#F5F9F6] dark:hover:bg-[#1B2A23]'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition ${
                            isSelected
                              ? 'bg-[#0F6B4E] text-white'
                              : 'bg-[#E6F1EB] dark:bg-[#1B2E26] text-[#0F6B4E] dark:text-[#6EE7B7] group-hover:bg-[#0F6B4E]/15'
                          }`}
                        >
                          {getInitials(c.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-bold text-[#14231C] dark:text-[#F2F5F0] truncate leading-snug">
                            {c.name}
                          </p>
                          {subtitle ? (
                            <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] truncate mt-0.5 tabular-nums">
                              {subtitle}
                            </p>
                          ) : (
                            <p className="text-[10.5px] text-[#929E97] italic mt-0.5">
                              No phone or address saved
                            </p>
                          )}
                        </div>
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F6B4E] text-white text-[10px] font-bold shrink-0">
                            <Check className="w-3 h-3" />
                            Selected
                          </span>
                        ) : (
                          <span className="text-[10.5px] font-semibold text-[#0F6B4E] opacity-0 group-hover:opacity-100 transition shrink-0">
                            Select
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
