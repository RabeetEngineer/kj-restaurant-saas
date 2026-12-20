'use client';

import React from 'react';
import { LayoutDashboard } from 'lucide-react';
import { RoleGate } from '@/features/auth';
import { useTenant } from '@/features/tenants';

export default function DashboardOverviewPage() {
  const { tenant } = useTenant();

  return (
    <RoleGate allowedRoles={['owner', 'super_admin']}>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-[#111827] dark:text-white">Dashboard</h1>
          <p className="text-sm text-[#6B7280] dark:text-[#94A3B8]">
            Overview for {tenant?.name || 'Karobar Jadeed'}.
          </p>
        </div>

        <div className="kj-card p-8 flex flex-col items-center justify-center text-center min-h-[260px]">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D6EFD] flex items-center justify-center mb-3">
            <LayoutDashboard className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#111827] dark:text-white">
            BackOffice Dashboard Ready
          </h2>
          <p className="text-sm text-[#6B7280] dark:text-[#94A3B8] max-w-md mt-1">
            Wired to the new light blue-and-white BackOfficeShell. KPI cards and charts will be implemented in the next step.
          </p>
        </div>
      </div>
    </RoleGate>
  );
}
