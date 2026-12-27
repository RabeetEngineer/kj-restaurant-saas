'use client';

import React, { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BarChart3,
  QrCode,
  Settings,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

export type AdminSectionTab = 'overview' | 'menu' | 'tables' | 'staff' | 'settings';

export function resolveAdminTab(raw: string | null | undefined): AdminSectionTab {
  if (raw === 'menu' || raw === 'tables' || raw === 'staff' || raw === 'settings') {
    return raw;
  }
  return 'overview';
}

const ADMIN_TOP_TABS: Array<{ id: AdminSectionTab; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'menu', label: 'Menu', icon: Utensils },
  { id: 'tables', label: 'Tables & QR', icon: QrCode },
  { id: 'staff', label: 'Staff', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function AdminTopTabsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = resolveAdminTab(searchParams?.get('tab'));

  const handleSelectTab = (id: AdminSectionTab) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    if (id === 'overview') {
      params.delete('tab');
    } else {
      params.set('tab', id);
    }
    const qs = params.toString();
    router.replace(qs ? `/admin?${qs}` : '/admin', { scroll: false });
  };

  return (
    <nav
      role="tablist"
      aria-label="Owner Admin sections"
      className="inline-flex items-center gap-0.5 bg-[#E8ECE5] dark:bg-[#1B2A23] p-1 rounded-full border border-[#CFDAD2] dark:border-[#25372E] overflow-x-auto no-scrollbar max-w-full"
    >
      {ADMIN_TOP_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => handleSelectTab(tab.id)}
            className={`h-8 px-3 rounded-full text-xs whitespace-nowrap inline-flex items-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35 ${
              active
                ? 'bg-[#0F6B4E] text-white font-bold shadow-[0_2px_8px_-2px_rgba(15,107,78,0.45)]'
                : 'text-[#42524A] dark:text-[#9AA89F] font-semibold hover:text-[#0E1F18] dark:hover:text-[#F2F5F0] hover:bg-white/70 dark:hover:bg-[#14201B]/60'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function AdminTopTabs() {
  return (
    <Suspense fallback={null}>
      <AdminTopTabsInner />
    </Suspense>
  );
}
