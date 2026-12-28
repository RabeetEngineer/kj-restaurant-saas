'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  CalendarClock,
  ChefHat,
  CreditCard,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Settings,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { BrandLogo, getDisplayBrandName } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CenterNavTabs, POS_WORKSPACE_TAB_IDS } from './CenterNavTabs';
import { AgencySupportBanner } from './AgencySupportBanner';
import { useStaffSession, getHomeRouteForRole, type StaffRole } from '@/features/auth';
import { useTenant } from '@/features/tenants';

export interface PosShellProps {
  children: React.ReactNode;
}

const LAUNCHER_LINKS: Array<{
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  allowedRoles: StaffRole[];
}> = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, allowedRoles: ['owner', 'super_admin'] },
  { label: 'POS', href: '/pos', icon: CreditCard, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { label: 'Orders', href: '/orders', icon: ShoppingBag, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { label: 'Kitchen', href: '/kitchen', icon: ChefHat, allowedRoles: ['kitchen', 'owner', 'super_admin'] },
  { label: 'Reservations', href: '/reservations', icon: CalendarClock, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { label: 'Tables', href: '/tables', icon: LayoutGrid, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { label: 'Agency Hub', href: '/agency', icon: ShieldCheck, allowedRoles: ['super_admin'] },
];

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || 'KJ';
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function PosShell({ children }: PosShellProps) {
  const router = useRouter();
  const { status: authStatus, role, fullName, email, signOut } = useStaffSession();
  const { tenant, isLoading: tenantLoading, exitSupportMode } = useTenant();

  const [launcherOpen, setLauncherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const initials = useMemo(() => getInitials(fullName, email), [fullName, email]);
  const isAgencyAdmin = role === 'super_admin';
  const canSeeAdmin = role === 'owner' || isAgencyAdmin;
  const canSeeOrders = role === 'cashier' || role === 'owner' || isAgencyAdmin;
  const homeRoute = getHomeRouteForRole(role);
  const tenantDisplayName = useMemo(
    () => (tenant?.id ? getDisplayBrandName(tenant?.name) : 'Karobar Jadeed'),
    [tenant?.id, tenant?.name]
  );
  const launcherLinks = useMemo(
    () =>
      LAUNCHER_LINKS.filter((item) =>
        role ? item.allowedRoles.includes(role) : false
      ),
    [role]
  );

  // Client safety redirect: Super Admin must never silently render POS without active support mode
  useEffect(() => {
    if (authStatus === 'authenticated' && isAgencyAdmin && !tenantLoading && !tenant?.id) {
      router.replace('/agency');
    }
  }, [authStatus, isAgencyAdmin, tenantLoading, tenant?.id, router]);

  const closeAllMenus = () => {
    setLauncherOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  };

  useEffect(() => {
    if (!launcherOpen && !notifOpen && !profileOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target;
      if (target instanceof Element && target.closest('[data-dropdown-root="true"]')) return;
      setLauncherOpen(false);
      setNotifOpen(false);
      setProfileOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLauncherOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [launcherOpen, notifOpen, profileOpen]);

  const handleGoAgencyHub = () => {
    closeAllMenus();
    exitSupportMode();
    router.push('/agency');
  };

  const handleSignOutClick = async () => {
    closeAllMenus();
    try {
      await signOut();
    } finally {
      window.location.replace('/login');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F3EE] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0]">
      <AgencySupportBanner />

      {/* Sticky Topbar (h-16, clean white, NO left sidebar) */}
      <header
        data-dropdown-root="true"
        className="sticky top-0 z-40 h-16 shrink-0 bg-white dark:bg-[#14201B] border-b border-[#CFDAD2] dark:border-[#25372E] px-4 lg:px-5 flex items-center justify-between gap-3"
      >
        {/* Left: Brand Logo + App Launcher Dropdown + Visible Dashboard Button */}
        <div className="flex items-center gap-2.5 shrink-0 min-w-0 relative">
          <Link
            href={homeRoute}
            onClick={() => {
              if (isAgencyAdmin) exitSupportMode();
            }}
            className="flex items-center focus:outline-none focus:ring-2 focus:ring-[#176B52]/35 rounded-[9px]"
            title={tenantDisplayName}
          >
            <BrandLogo
              logoUrl={tenant?.logoUrl}
              tenantName={tenantDisplayName}
              size="sm"
            />
          </Link>

          <button
            type="button"
            onClick={() => {
              const next = !launcherOpen;
              closeAllMenus();
              setLauncherOpen(next);
            }}
            title="Switch workspace"
            aria-label="Open app launcher"
            aria-expanded={launcherOpen}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-[9px] border transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35 ${
              launcherOpen
                ? 'border-[#0F6B4E]/40 bg-[#E6F1EB] text-[#0F6B4E]'
                : 'border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#42524A] dark:text-[#9AA89F] hover:text-[#0F6B4E] hover:border-[#0F6B4E]/40 hover:bg-[#E6F1EB]'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>

          {canSeeAdmin && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-[9px] border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] hover:border-[#0F6B4E]/40 hover:text-[#0F6B4E] hover:bg-[#E6F1EB] transition"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
          )}

          {launcherOpen && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute left-0 top-12 w-56 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1.5 z-50"
            >
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#A1AAA2]">
                Go To Screen
              </p>
              {launcherLinks.map((item) => {
                const Icon = item.icon;
                if (item.href === '/agency') {
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={handleGoAgencyHub}
                      className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52] transition"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#68736C]" />
                      <span>{item.label}</span>
                    </button>
                  );
                }
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setLauncherOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52] transition"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#68736C]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Center: POS | Orders | Table Switcher */}
        <div className="hidden md:flex items-center justify-center flex-1 min-w-0">
          <CenterNavTabs tabIds={POS_WORKSPACE_TAB_IDS} />
        </div>

        {/* Right: Analytics, Theme Toggle, Bell Popover, Settings, Avatar Menu */}
        <div className="flex items-center gap-2 shrink-0 relative">
          {canSeeAdmin && (
            <Link
              href="/admin"
              title="Analytics & Dashboard"
              aria-label="Analytics & Dashboard"
              className="inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#42524A] dark:text-[#9AA89F] hover:text-[#0F6B4E] hover:border-[#0F6B4E]/40 hover:bg-[#E6F1EB] transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35"
            >
              <BarChart3 className="w-4 h-4" />
            </Link>
          )}

          <ThemeToggle compact defaultTheme="light" storageKey="kj-ui-theme" />

          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              closeAllMenus();
              setNotifOpen(next);
            }}
            title="Notifications"
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className={`relative inline-flex items-center justify-center w-9 h-9 rounded-[9px] border transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35 ${
              notifOpen
                ? 'border-[#0F6B4E]/40 bg-[#E6F1EB] text-[#0F6B4E]'
                : 'border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#42524A] dark:text-[#9AA89F] hover:text-[#0E1F18] hover:bg-[#E8ECE5]'
            }`}
          >
            <Bell className="w-4 h-4" />
          </button>

          {canSeeAdmin && (
            <Link
              href="/admin?tab=settings"
              title="Settings"
              aria-label="Settings"
              className="inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#42524A] dark:text-[#9AA89F] hover:text-[#0F6B4E] hover:border-[#0F6B4E]/40 hover:bg-[#E6F1EB] transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35"
            >
              <Settings className="w-4 h-4" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => {
              const next = !profileOpen;
              closeAllMenus();
              setProfileOpen(next);
            }}
            title={fullName || email || 'Staff Profile'}
            aria-label="Open profile menu"
            aria-expanded={profileOpen}
            className="w-9 h-9 rounded-full bg-[#E6F1EB] border border-[#0F6B4E]/35 text-[#0F6B4E] text-xs font-bold flex items-center justify-center shrink-0 select-none hover:ring-2 hover:ring-[#0F6B4E]/30 transition"
          >
            {initials}
          </button>

          {/* Notifications Popover */}
          {notifOpen && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute right-0 top-12 w-72 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown p-3 z-50 space-y-2"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#E3E8DF] dark:border-[#25372E]">
                <span className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0]">
                  Notifications
                </span>
                {canSeeOrders && (
                  <Link
                    href="/orders"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-semibold text-[#176B52] hover:underline"
                  >
                    View Orders
                  </Link>
                )}
              </div>
              <p className="text-xs text-[#68736C] dark:text-[#9AA89F] py-2 text-center">
                No unread alerts right now.
              </p>
            </div>
          )}

          {/* Profile / Sign Out Popover */}
          {profileOpen && (
            <div
              role="menu"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute right-0 top-12 w-56 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1.5 z-50"
            >
              <div className="px-3 py-2 border-b border-[#E3E8DF] dark:border-[#25372E]">
                <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                  {fullName || 'Staff User'}
                </p>
                <p className="text-[11px] text-[#68736C] dark:text-[#9AA89F] truncate">
                  {email || (role ? role.replace('_', ' ') : 'Signed in')}
                </p>
              </div>
              {canSeeAdmin && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeAllMenus();
                    router.push('/admin');
                  }}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </button>
              )}
              {canSeeAdmin && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeAllMenus();
                    router.push('/admin?tab=settings');
                  }}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Settings</span>
                </button>
              )}
              {role === 'super_admin' && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleGoAgencyHub}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Agency Hub</span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleSignOutClick()}
                className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#C45454] hover:bg-[#F9EAEA]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Mobile tab strip */}
      <div className="md:hidden bg-white dark:bg-[#14201B] border-b border-[#CFDAD2] dark:border-[#25372E] px-3 py-2 flex justify-center">
        <CenterNavTabs tabIds={POS_WORKSPACE_TAB_IDS} />
      </div>

      {/* Main Viewport Container */}
      <main className="flex-1 min-h-0 flex flex-col bg-[#F1F3EE] dark:bg-[#0D1512]">
        {children}
      </main>
    </div>
  );
}
