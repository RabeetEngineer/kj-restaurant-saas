'use client';

import React from 'react';
import { LayoutDashboard } from 'lucide-react';
import { RoleGate } from '@/features/auth';
import { RestaurantSuspendedGate } from '@/components/ui/RestaurantSuspendedGate';
import { useTenant } from '@/features/tenants';

export function DashboardOverviewView() {
  const { tenant } = useTenant();

  return (
    <RoleGate allowedRoles={['owner', 'super_admin']}>
      <RestaurantSuspendedGate>
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#202C26] dark:text-[#F2F5F0]">Dashboard</h1>
            <p className="text-sm text-[#68736C] dark:text-[#9AA89F]">
              Overview for {tenant?.name || 'Karobar Jadeed'}.
            </p>
          </div>

          <div className="kj-card p-8 flex flex-col items-center justify-center text-center min-h-[260px]">
            <div className="w-12 h-12 rounded-[12px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#176B52] flex items-center justify-center mb-3">
              <LayoutDashboard className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
              BackOffice Dashboard Ready
            </h2>
            <p className="text-sm text-[#68736C] dark:text-[#9AA89F] max-w-md mt-1">
              Wired to the Jade Heritage BackOfficeShell. Open Admin for full analytics and catalog tools.
            </p>
          </div>
        </div>
      </RestaurantSuspendedGate>
    </RoleGate>
  );
}
