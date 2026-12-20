'use client';

import React from 'react';
import { Building2, CheckCircle2, PauseCircle } from 'lucide-react';
import { TenantConfig } from '@/features/tenants';

interface AgencyStatsBarProps {
  tenants: TenantConfig[];
}

export function AgencyStatsBar({ tenants }: AgencyStatsBarProps) {
  const activeCount = tenants.filter((t) => t.isActive).length;
  const suspendedCount = tenants.length - activeCount;

  const stats = [
    {
      label: 'Total Client Restaurants',
      value: tenants.length,
      icon: Building2,
      badgeClass: 'bg-[#EFF6FF] text-[#0D6EFD]',
    },
    {
      label: 'Active Storefronts',
      value: activeCount,
      icon: CheckCircle2,
      badgeClass: 'bg-[#DCFCE7] text-[#15803D]',
    },
    {
      label: 'Suspended',
      value: suspendedCount,
      icon: PauseCircle,
      badgeClass: 'bg-[#FEF3C7] text-[#D97706]',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <div
            key={s.label}
            className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-4 flex items-center justify-between shadow-card"
          >
            <div>
              <p className="text-xs font-medium text-[#6B7280] dark:text-[#94A3B8]">
                {s.label}
              </p>
              <p className="text-2xl font-bold text-[#111827] dark:text-white mt-1 tabular-nums">
                {s.value}
              </p>
            </div>
            <div
              className={`w-11 h-11 rounded-full ${s.badgeClass} flex items-center justify-center shrink-0`}
            >
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
