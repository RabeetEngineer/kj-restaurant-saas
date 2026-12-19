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
      icon: <Building2 className="w-4 h-4" />,
      bg: '#0B2559',
    },
    {
      label: 'Active Storefronts',
      value: activeCount,
      icon: <CheckCircle2 className="w-4 h-4" />,
      bg: '#059669',
    },
    {
      label: 'Suspended',
      value: suspendedCount,
      icon: <PauseCircle className="w-4 h-4" />,
      bg: '#D97706',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-bold text-slate-500">{s.label}</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {s.value}
            </p>
          </div>
          <div
            className="w-10 h-10 rounded-xl text-white flex items-center justify-center"
            style={{ backgroundColor: s.bg }}
          >
            {s.icon}
          </div>
        </div>
      ))}
    </div>
  );
}
