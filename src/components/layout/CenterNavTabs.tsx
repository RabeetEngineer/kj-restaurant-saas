'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface TopTabItem {
  id: string;
  label: string;
  href: string;
}

export const WORKSPACE_NAV_TABS: TopTabItem[] = [
  { id: 'pos', label: 'POS', href: '/pos' },
  { id: 'orders', label: 'Orders', href: '/orders' },
  { id: 'kitchen', label: 'Kitchen', href: '/kitchen' },
  { id: 'reservations', label: 'Reservation', href: '/reservations' },
  { id: 'tables', label: 'Table', href: '/tables' },
];

export interface CenterNavTabsProps {
  className?: string;
}

export function CenterNavTabs({ className = '' }: CenterNavTabsProps) {
  const pathname = usePathname() || '';

  return (
    <nav
      aria-label="Workspace tabs"
      className={`inline-flex items-center gap-0.5 bg-[#F3F4F6] dark:bg-[#1E293B] p-1 rounded-lg overflow-x-auto no-scrollbar max-w-full ${className}`}
    >
      {WORKSPACE_NAV_TABS.map((tab) => {
        const active =
          pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`px-3.5 py-1.5 rounded-md text-[13px] whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 ${
              active
                ? 'bg-white dark:bg-[#111A2E] text-[#111827] dark:text-white font-bold shadow-tab-active'
                : 'text-[#6B7280] dark:text-[#94A3B8] font-medium hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
