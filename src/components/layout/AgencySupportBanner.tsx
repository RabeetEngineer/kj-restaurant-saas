'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useStaffSession } from '@/features/auth';
import { useTenant } from '@/features/tenants';

export function AgencySupportBanner() {
  const pathname = usePathname() || '';
  const router = useRouter();
  const { role } = useStaffSession();
  const { tenant, exitSupportMode } = useTenant();

  const isPublicOrAgency =
    pathname.startsWith('/m/') ||
    pathname.startsWith('/agency') ||
    pathname.startsWith('/login');

  if (role !== 'super_admin' || isPublicOrAgency || !tenant.id) {
    return null;
  }

  const handleExit = () => {
    exitSupportMode();
    router.push('/agency');
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 bg-[#0B231B] text-[#F7EFE1] border-b border-[#C69749]/60 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <ShieldAlert className="w-4 h-4 text-[#E5C98D] shrink-0" />
        <span className="font-semibold truncate">
          Agency Support Mode:{' '}
          <strong className="text-white">{tenant.name}</strong>
          <span className="mx-1.5 text-[#E5C98D]">—</span>
        </span>
        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#173D30] border border-[#2C6450] text-[10.5px] font-bold text-[#D7F0E4] tabular-nums shrink-0">
          {tenant.currency} · Tax {tenant.taxRate}%
        </span>
      </div>

      <button
        type="button"
        onClick={handleExit}
        className="h-7 px-3 rounded-[8px] bg-[#C69749] hover:bg-[#B28336] text-[#0B231B] text-[11px] font-extrabold inline-flex items-center gap-1.5 transition shrink-0 focus:outline-none focus:ring-2 focus:ring-[#F7EFE1]/50"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Exit to Agency Hub</span>
      </button>
    </div>
  );
}
