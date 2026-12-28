'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  LayoutGrid,
  CreditCard,
  ChefHat,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { useStaffSession, type StaffRole } from '@/features/auth';
import { useTenant } from '@/features/tenants';

interface NavItem {
  id: 'pos' | 'tables' | 'kitchen' | 'admin' | 'agency';
  label: string;
  href: string;
  icon: LucideIcon;
  allowedRoles: StaffRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'pos',
    label: 'POS',
    href: '/pos',
    icon: CreditCard,
    allowedRoles: ['cashier', 'owner', 'super_admin'],
  },
  {
    id: 'tables',
    label: 'Tables',
    href: '/pos?tab=tables',
    icon: LayoutGrid,
    allowedRoles: ['cashier', 'owner', 'super_admin'],
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    href: '/kitchen',
    icon: ChefHat,
    allowedRoles: ['kitchen', 'owner', 'super_admin'],
  },
  {
    id: 'admin',
    label: 'Admin',
    href: '/admin',
    icon: Settings,
    allowedRoles: ['owner', 'super_admin'],
  },
  {
    id: 'agency',
    label: 'Agency',
    href: '/agency',
    icon: ShieldCheck,
    allowedRoles: ['super_admin'],
  },
];

export interface AppShellRailProps {
  /** Optional override for white-label tenant name/logo inside the rail header. */
  logoUrl?: string | null;
  tenantName?: string | null;
  /** Render the slim icon rail expanded with text labels on desktop. */
  expanded?: boolean;
  /** Hide bottom theme/language utility toggles if parent header renders them. */
  showUtilities?: boolean;
  className?: string;
}

export function AppShellRail({
  logoUrl,
  tenantName,
  expanded = false,
  showUtilities = true,
  className = '',
}: AppShellRailProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { role } = useStaffSession();
  const { tenant, exitSupportMode } = useTenant();

  const currentTab = searchParams?.get('tab');
  const resolvedLogo = logoUrl !== undefined ? logoUrl : tenant?.logoUrl;
  const resolvedName = tenantName !== undefined ? tenantName : tenant?.name;

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (!role) return false;
    return item.allowedRoles.includes(role);
  });

  const isItemActive = (item: NavItem) => {
    if (item.id === 'tables') {
      return pathname === '/pos' && currentTab === 'tables';
    }
    if (item.id === 'pos') {
      return pathname === '/pos' && currentTab !== 'tables';
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <aside
      aria-label="Primary workspace navigation"
      className={`shrink-0 bg-[#0E2F24] text-white border-e border-[#1A4234] flex flex-col justify-between ${
        expanded ? 'w-56' : 'w-[72px]'
      } min-h-screen select-none ${className}`}
    >
      <div className="flex flex-col items-center gap-4 py-4 px-2">
        <Link
          href={role === 'kitchen' ? '/kitchen' : role === 'super_admin' ? '/agency' : '/pos'}
          className={`flex items-center ${expanded ? 'w-full px-2' : 'justify-center'}`}
          title={resolvedName || 'Karobar Jadeed POS'}
        >
          <BrandLogo
            logoUrl={resolvedLogo}
            tenantName={resolvedName}
            subtitle={expanded ? 'POS Workspace' : undefined}
            compact={!expanded}
            tone="dark"
            size="md"
          />
        </Link>

        <nav className="w-full flex flex-col gap-1.5 mt-2">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  if (item.id === 'agency') exitSupportMode();
                }}
                prefetch={true}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                className={`group relative flex items-center ${
                  expanded ? 'gap-3 px-3 py-2.5 justify-start' : 'flex-col gap-1 py-2.5 px-1 justify-center'
                } rounded-[10px] text-[11px] font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/40 ${
                  active
                    ? 'bg-[#0F6B4E] text-white border border-[#248A6A] shadow-card'
                    : 'text-[#B8CEC4] hover:text-white hover:bg-[#0F6B4E]/45 border border-transparent'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className={expanded ? 'text-xs font-bold truncate' : 'leading-none'}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {showUtilities && (
        <div
          className={`py-4 px-2 border-t border-[#1D4D3D] flex ${
            expanded ? 'flex-row items-center justify-between gap-2 px-3' : 'flex-col items-center gap-2'
          }`}
        >
          <ThemeToggle tone="dark" compact={!expanded} />
          <LanguageToggle tone="dark" compact={!expanded} />
        </div>
      )}
    </aside>
  );
}
