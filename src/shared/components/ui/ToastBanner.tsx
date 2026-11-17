'use client';

import React from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useTenant } from '@/features/tenants';

export function ToastBanner() {
  const { toast, clearToast, tenant } = useTenant();

  if (!toast) return null;

  return (
    <div className="fixed top-20 right-4 z-50 max-w-sm bg-white border border-slate-200 shadow-xl rounded-2xl p-3.5 flex items-start gap-3 animate-bounce">
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 mt-0.5"
        style={{ backgroundColor: tenant.accent }}
      >
        <CheckCircle2 className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-extrabold text-slate-900">{toast.title}</p>
        <p className="text-[11px] text-slate-500 mt-0.5">{toast.subtitle}</p>
      </div>
      <button
        onClick={clearToast}
        className="text-slate-400 hover:text-slate-600"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
