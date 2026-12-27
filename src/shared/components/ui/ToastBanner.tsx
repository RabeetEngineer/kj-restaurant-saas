'use client';

import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, X } from 'lucide-react';
import { useTenant } from '@/features/tenants';

export function ToastBanner() {
  const { toast, clearToast, tenant } = useTenant();

  if (!toast) return null;

  const isError = toast.type === 'error';
  const isWarning = toast.type === 'warning';

  return (
    <div
      role="status"
      className="fixed bottom-5 left-4 z-[130] max-w-sm bg-white/95 dark:bg-[#14201B]/95 backdrop-blur-md border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_18px_40px_-12px_rgba(16,58,45,0.28)] rounded-[16px] p-3.5 flex items-start gap-3"
    >
      <div
        className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 border ${
          isError
            ? 'bg-[#FBEAEA] border-[#F0CDCD] text-[#B94848]'
            : isWarning
            ? 'bg-[#FAF2E3] border-[#EAD3AC] text-[#A87122]'
            : 'border-transparent text-white shadow-sm'
        }`}
        style={
          !isError && !isWarning
            ? { backgroundColor: tenant.accent || '#0F6B4E' }
            : undefined
        }
      >
        {isError ? (
          <AlertCircle className="w-4 h-4" />
        ) : isWarning ? (
          <AlertTriangle className="w-4 h-4" />
        ) : (
          <CheckCircle2 className="w-4 h-4" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[12.5px] font-bold text-[#14231C] dark:text-[#F2F5F0] leading-snug">
          {toast.title}
        </p>
        <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] mt-0.5 leading-snug">
          {toast.subtitle}
        </p>
      </div>
      <button
        type="button"
        onClick={clearToast}
        className="w-6 h-6 rounded-[8px] text-[#8E9B93] hover:text-[#14231C] dark:hover:text-[#F2F5F0] hover:bg-[#F1F5F2] dark:hover:bg-[#1B2A23] flex items-center justify-center transition shrink-0"
        aria-label="Close notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
