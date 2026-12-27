'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { TenantConfig } from '@/features/tenants';

interface TenantConfirmDialogProps {
  target: TenantConfig | null;
  action: 'suspend' | 'delete' | null;
  onClose: () => void;
  onConfirmSuspend: (tenant: TenantConfig) => void;
  onConfirmDelete: (tenant: TenantConfig) => void;
}

export function TenantConfirmDialog({
  target,
  action,
  onClose,
  onConfirmSuspend,
  onConfirmDelete,
}: TenantConfirmDialogProps) {
  const [typedSlug, setTypedSlug] = useState('');

  useEffect(() => {
    setTypedSlug('');
  }, [target, action]);

  if (!target || !action) return null;

  const isDelete = action === 'delete';
  const canConfirm = !isDelete || typedSlug.trim() === target.slug;

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#0B221B]/50 backdrop-blur-[3px] flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Tenant Action"
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#14201B] rounded-[20px] p-6 shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] border border-[#DCE5DE] dark:border-[#25372E] space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#F9E8E8] text-[#B94848] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0E1F18]">
                {isDelete
                  ? `Delete ${target.name}?`
                  : target.isActive
                  ? `Suspend ${target.name}?`
                  : `Reactivate ${target.name}?`}
              </h3>
              <p className="text-xs text-[#42524A] mt-0.5">
                {isDelete
                  ? 'This permanently removes the tenant configuration.'
                  : target.isActive
                  ? 'Storefront /m/' + target.slug + ' will pause immediately.'
                  : 'Storefront /m/' + target.slug + ' will resume accepting orders.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-[10px] bg-[#F6F7F3] border border-[#E3E8DF] text-[#68736C] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isDelete && (
          <div>
            <label className="block text-xs font-semibold text-[#202C26] mb-1">
              Type <span className="font-mono text-[#C45454]">{target.slug}</span> to confirm:
            </label>
            <input
              type="text"
              value={typedSlug}
              onChange={(e) => setTypedSlug(e.target.value)}
              placeholder={target.slug}
              className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px] focus:outline-none focus:border-[#C45454]"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-[10px] bg-white border border-[#D2DAD0] text-[#202C26] text-xs font-semibold hover:bg-[#EDF1EA] transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => {
              if (isDelete) onConfirmDelete(target);
              else onConfirmSuspend(target);
              onClose();
            }}
            className={`min-h-[42px] px-4 rounded-[10px] text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition ${
              isDelete || target.isActive
                ? 'bg-[#B94848] hover:bg-[#9B3B3B]'
                : 'bg-[#0F6B4E] hover:bg-[#0B523B]'
            }`}
          >
            {isDelete
              ? 'Delete Permanently'
              : target.isActive
              ? 'Suspend Storefront'
              : 'Reactivate Storefront'}
          </button>
        </div>
      </div>
    </div>
  );
}
