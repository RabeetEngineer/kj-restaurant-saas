'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, PauseCircle, Phone, ShieldAlert } from 'lucide-react';
import { useStaffSession } from '@/features/auth';
import { useTenant } from '@/features/tenants';

interface RestaurantSuspendedGateProps {
  children: React.ReactNode;
}

export function RestaurantSuspendedGate({ children }: RestaurantSuspendedGateProps) {
  const { role } = useStaffSession();
  const { tenant, exitSupportMode } = useTenant();

  if (!tenant.id || tenant.isActive) {
    return <>{children}</>;
  }

  if (role === 'super_admin') {
    return (
      <div className="flex flex-col min-h-screen">
        <div
          role="alert"
          className="bg-[#FAF0DC] border-b border-[#E7CFA2] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7A541A]"
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <ShieldAlert className="w-4 h-4 text-[#B87D28] shrink-0" />
            <span>
              <strong>{tenant.name}</strong> is currently suspended — viewing with Super Admin bypass.
            </span>
          </span>
          <Link
            href="/agency"
            onClick={() => exitSupportMode()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-white border border-[#E7CFA2] text-[#7A541A] font-bold hover:bg-[#F7EFE1] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Agency Hub
          </Link>
        </div>
        <div className="flex-1 min-h-0 flex flex-col">{children}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F3EE] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-[18px] border border-[#CFDAD2] shadow-elevated p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#FAF0DC] border border-[#E7CFA2] text-[#B87D28] flex items-center justify-center">
          <PauseCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FAF0DC] text-[#8F6523] border border-[#E7CFA2]">
            Account Suspended
          </span>
          <h1 className="text-2xl font-extrabold text-[#0E1F18] tracking-tight">
            {tenant.name} Is Paused
          </h1>
          <p className="text-sm text-[#42524A] leading-relaxed">
            Operations for this restaurant workspace are temporarily suspended.
            Please contact Karobar Jadeed support to reactivate your account.
          </p>
        </div>
        <a
          href="https://wa.me/923116343478"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-sm font-semibold shadow-card transition"
        >
          <Phone className="w-4 h-4" />
          Contact Support (0311-6343478)
        </a>
        <Link
          href="/login"
          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#42524A] hover:text-[#0F6B4E] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Return to Sign In
        </Link>
      </div>
    </div>
  );
}
