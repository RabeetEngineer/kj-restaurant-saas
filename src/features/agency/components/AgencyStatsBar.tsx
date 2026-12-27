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
      accentBar: 'border-l-[#0F6B4E]',
      badgeClass: 'bg-[#E6F1EB] text-[#0F6B4E] border border-[#B8D4C6]',
      subtext: 'All onboarded tenants',
    },
    {
      label: 'Active Storefronts',
      value: activeCount,
      icon: CheckCircle2,
      accentBar: 'border-l-[#1E7A50]',
      badgeClass: 'bg-[#E4F2EB] text-[#1E7A50] border border-[#B8D4C6]',
      subtext: 'Live and accepting orders',
    },
    {
      label: 'Suspended Restaurants',
      value: suspendedCount,
      icon: PauseCircle,
      accentBar: 'border-l-[#B87D28]',
      badgeClass: 'bg-[#FAF0DC] text-[#B87D28] border border-[#E7CFA2]',
      subtext: 'Temporarily paused',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <div
            key={s.label}
            className={`bg-white dark:bg-[#14201B] rounded-[13px] border border-[#CFDAD2] dark:border-[#25372E] border-l-[3px] ${s.accentBar} px-4 py-3 flex items-center gap-3.5 shadow-[0_2px_8px_-4px_rgba(16,58,45,0.08)]`}
          >
            <div
              className={`w-10 h-10 rounded-[10px] ${s.badgeClass} flex items-center justify-center shrink-0`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0E1F18] dark:text-[#F2F5F0] truncate leading-tight">
                  {s.label}
                </p>
                <p className="text-[11px] font-medium text-[#64736B] dark:text-[#9AA89F] mt-0.5 truncate">
                  {s.subtext}
                </p>
              </div>
              <p className="text-2xl font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] tracking-tight tabular-nums leading-none shrink-0">
                {s.value}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
