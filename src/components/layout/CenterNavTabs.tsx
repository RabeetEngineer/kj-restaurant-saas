'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useStaffSession, type StaffRole } from '@/features/auth';

export interface TopTabItem {
  id: string;
  label: string;
  href: string;
  allowedRoles: StaffRole[];
}

export const WORKSPACE_NAV_TABS: TopTabItem[] = [
  { id: 'pos', label: 'POS', href: '/pos', allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'orders', label: 'Orders', href: '/orders', allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'kitchen', label: 'Kitchen', href: '/kitchen', allowedRoles: ['kitchen', 'owner', 'super_admin'] },
  { id: 'reservations', label: 'Reservation', href: '/reservations', allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'tables', label: 'Table', href: '/tables', allowedRoles: ['cashier', 'owner', 'super_admin'] },
];

export const POS_WORKSPACE_TAB_IDS: Array<TopTabItem['id']> = ['pos', 'orders', 'tables'];

export interface CenterNavTabsProps {
  className?: string;
  tabIds?: Array<TopTabItem['id']>;
  activeQueryView?: string | null;
}

function CenterNavTabsList({
  className = '',
  tabIds,
  activeQueryView = null,
  tenantSlug = '',
}: CenterNavTabsProps & { tenantSlug?: string }) {
  const pathname = usePathname() || '';
  const { role } = useStaffSession();

  const visibleTabs = WORKSPACE_NAV_TABS.filter((tab) => {
    const allowed = role ? tab.allowedRoles.includes(role) : false;
    if (!allowed) return false;
    if (tabIds && !tabIds.includes(tab.id)) return false;
    return true;
  });

  if (visibleTabs.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Workspace tabs"
      className={`inline-flex items-center gap-0.5 bg-[#E8ECE5] dark:bg-[#1B2A23] p-1 rounded-[10px] border border-[#CFDAD2] dark:border-[#25372E] overflow-x-auto no-scrollbar max-w-full ${className}`}
    >
      {visibleTabs.map((tab) => {
        const active =
          tab.id === 'orders'
            ? (pathname === '/orders' || pathname.startsWith('/orders/')) && !activeQueryView
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const href = tenantSlug
          ? `${tab.href}?tenant=${encodeURIComponent(tenantSlug)}`
          : tab.href;

        return (
          <Link
            key={tab.id}
            href={href}
            prefetch={true}
            aria-current={active ? 'page' : undefined}
            className={`px-3.5 py-1.5 rounded-[8px] text-[13px] whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35 ${
              active
                ? 'bg-white dark:bg-[#14201B] text-[#0F6B4E] dark:text-[#E6F1EB] font-bold border border-[#CFDAD2] dark:border-[#25372E] shadow-tab-active'
                : 'text-[#42524A] dark:text-[#9AA89F] font-medium hover:text-[#0E1F18] dark:hover:text-[#F2F5F0]'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

function CenterNavTabsWithTenant(props: CenterNavTabsProps) {
  const searchParams = useSearchParams();
  const { role } = useStaffSession();
  const tenantSlug =
    role === 'super_admin' ? searchParams?.get('tenant')?.trim() || '' : '';
  return <CenterNavTabsList {...props} tenantSlug={tenantSlug} />;
}

export function CenterNavTabs(props: CenterNavTabsProps) {
  return (
    <Suspense fallback={<CenterNavTabsList {...props} />}>
      <CenterNavTabsWithTenant {...props} />
    </Suspense>
  );
}
