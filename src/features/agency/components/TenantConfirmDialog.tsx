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
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Tenant Action"
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                {isDelete
                  ? `Delete ${target.name}?`
                  : target.isActive
                  ? `Suspend ${target.name}?`
                  : `Reactivate ${target.name}?`}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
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
            className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isDelete && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Type <span className="font-mono text-rose-700">{target.slug}</span> to confirm:
            </label>
            <input
              type="text"
              value={typedSlug}
              onChange={(e) => setTypedSlug(e.target.value)}
              placeholder={target.slug}
              className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold"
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
            className="min-h-[44px] px-4 rounded-xl bg-rose-600 text-white text-xs font-extrabold disabled:opacity-40 disabled:cursor-not-allowed"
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
