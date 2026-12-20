'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  CalendarClock,
  ChefHat,
  ChevronDown,
  CreditCard,
  FileText,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CenterNavTabs } from './CenterNavTabs';
import { useStaffSession } from '@/features/auth';
import { useTenant } from '@/features/tenants';

interface RailIconItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

interface SidebarLinkItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  matchExact?: boolean;
}

const RAIL_ITEMS: RailIconItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { id: 'catalog', label: 'Catalog', href: '/admin?tab=menu', icon: Layers },
  { id: 'pos', label: 'POS Operations', href: '/pos', icon: CreditCard },
  { id: 'customers', label: 'Customers', href: '/orders', icon: Users },
  { id: 'reports', label: 'Reports', href: '/admin?tab=analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', href: '/admin?tab=settings', icon: Settings },
];

const MAIN_LINKS: SidebarLinkItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { id: 'pos', label: 'POS', href: '/pos', icon: CreditCard },
  { id: 'orders', label: 'Orders', href: '/orders', icon: ShoppingBag },
  { id: 'kitchen', label: 'Kitchen (KDS)', href: '/kitchen', icon: ChefHat },
  { id: 'reservations', label: 'Reservation', href: '/reservations', icon: CalendarClock },
];

const OPERATIONS_LINKS: SidebarLinkItem[] = [
  { id: 'tables', label: 'Tables', href: '/tables', icon: LayoutGrid },
  { id: 'customers', label: 'Customers', href: '/orders?view=customers', icon: Users },
  { id: 'invoices', label: 'Invoices', href: '/orders?view=invoices', icon: FileText },
  { id: 'payments', label: 'Payments', href: '/orders?view=payments', icon: Wallet },
];

export interface BackOfficeShellProps {
  children: React.ReactNode;
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || 'KJ';
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function BackOfficeShell({ children }: BackOfficeShellProps) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const { role, fullName, email, signOut } = useStaffSession();
  const { tenant, tenants, setTenantId } = useTenant();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const initials = useMemo(() => getInitials(fullName, email), [fullName, email]);
  const tenantDisplayName = tenant?.name?.trim() || 'Karobar Jadeed';
  const canSeePlan = role === 'owner' || role === 'super_admin';
  const canSwitchTenants = tenants.length > 1 && role === 'super_admin';

  const isSidebarActive = (href: string) => {
    const baseHref = href.split('?')[0];
    if (href.includes('?')) return false;
    if (baseHref === '/admin' && (pathname === '/admin' || pathname === '/dashboard')) {
      return true;
    }
    return pathname === baseHref || pathname.startsWith(`${baseHref}/`);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1220] text-[#111827] dark:text-slate-100">
      {/* 1. Far-left slim icon rail (w-16, white bg) */}
      <aside
        aria-label="Icon navigation rail"
        className="hidden md:flex w-16 shrink-0 sticky top-0 h-screen flex-col items-center justify-between bg-white dark:bg-[#111A2E] border-r border-[#E5E7EB] dark:border-[#1E293B] py-3 z-40"
      >
        <div className="flex flex-col items-center gap-4 w-full px-2">
          <Link
            href="/admin"
            title="Karobar Jadeed"
            className="flex items-center justify-center rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40"
          >
            <BrandLogo compact size="sm" tenantName="Karobar Jadeed" />
          </Link>

          <nav className="flex flex-col items-center gap-1.5 w-full mt-1">
            {RAIL_ITEMS.map((item) => {
              const Icon = item.icon;
              const baseHref = item.href.split('?')[0];
              const isQueryLink = item.href.includes('?');
              const active =
                !isQueryLink &&
                (pathname === baseHref ||
                  (baseHref === '/admin' && pathname === '/dashboard'));

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 ${
                    active
                      ? 'bg-[#EFF6FF] text-[#0D6EFD] border border-[#BFDBFE]'
                      : 'text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.85} />
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom pinned Agency Hub (Super Admin), Notification bell + User avatar */}
        <div className="flex flex-col items-center gap-2.5 pb-1 relative">
          {role === 'super_admin' && (
            <Link
              href="/agency"
              title="Agency Hub"
              aria-label="Agency Hub"
              className={`w-10 h-10 rounded-lg flex items-center justify-center border transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 ${
                pathname.startsWith('/agency')
                  ? 'bg-[#EFF6FF] text-[#0D6EFD] border-[#BFDBFE]'
                  : 'border-transparent text-[#6B7280] hover:text-[#0D6EFD] hover:bg-[#EFF6FF]'
              }`}
            >
              <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.85} />
            </Link>
          )}

          <button
            type="button"
            onClick={() => {
              setProfileOpen(false);
              setNotifOpen((v) => !v);
            }}
            title="Notifications"
            aria-label="Notifications"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-slate-800 transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40"
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setProfileOpen((v) => !v);
            }}
            title={fullName || email || 'Staff User'}
            aria-label="Open profile menu"
            className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D6EFD] text-xs font-bold flex items-center justify-center select-none hover:ring-2 hover:ring-[#0D6EFD]/30 transition"
          >
            {initials}
          </button>

          {notifOpen && (
            <div className="absolute left-14 bottom-12 w-64 rounded-xl border border-[#E5E7EB] bg-white shadow-xl p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-[#F3F4F6]">
                <span className="text-xs font-bold text-[#111827]">Notifications</span>
                <Link
                  href="/orders"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] font-semibold text-[#0D6EFD] hover:underline"
                >
                  Orders
                </Link>
              </div>
              <p className="text-xs text-[#6B7280] py-2 text-center">
                No unread alerts right now.
              </p>
            </div>
          )}

          {profileOpen && (
            <div className="absolute left-14 bottom-0 w-52 rounded-xl border border-[#E5E7EB] bg-white shadow-xl py-1.5 z-50">
              <div className="px-3 py-2 border-b border-[#F3F4F6]">
                <p className="text-xs font-bold text-[#111827] truncate">
                  {fullName || 'Staff User'}
                </p>
                <p className="text-[11px] text-[#6B7280] truncate">
                  {email || (role ? role.replace('_', ' ') : 'Signed in')}
                </p>
              </div>
              {role === 'super_admin' && (
                <Link
                  href="/agency"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#EFF6FF] hover:text-[#0D6EFD]"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Agency Hub
                </Link>
              )}
              <Link
                href="/admin?tab=settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#EFF6FF] hover:text-[#0D6EFD]"
              >
                <Settings className="w-3.5 h-3.5" />
                Settings
              </Link>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  void signOut().then(() => router.push('/login'));
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* 2. Secondary collapsible sidebar (w-[244px], white bg) */}
      <aside
        aria-label="Back office navigation"
        className={`hidden lg:flex shrink-0 sticky top-0 h-screen flex-col bg-white dark:bg-[#111A2E] border-r border-[#E5E7EB] dark:border-[#1E293B] transition-all duration-200 z-30 ${
          sidebarCollapsed ? 'w-0 overflow-hidden border-r-0 opacity-0' : 'w-[244px]'
        }`}
      >
        {/* Top row: Tenant restaurant switcher + collapse toggle */}
        <div className="h-16 px-3 flex items-center justify-between gap-2 border-b border-[#EDF2F7] dark:border-[#1E293B] shrink-0 relative">
          <button
            type="button"
            onClick={() => canSwitchTenants && setSwitcherOpen((prev) => !prev)}
            className={`flex-1 min-w-0 flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-left transition ${
              canSwitchTenants
                ? 'hover:bg-[#F3F4F6] dark:hover:bg-slate-800 cursor-pointer'
                : 'cursor-default'
            }`}
            title={tenantDisplayName}
          >
            <div className="flex items-center gap-2 min-w-0">
              <BrandLogo
                compact
                size="sm"
                logoUrl={tenant?.logoUrl}
                tenantName={tenantDisplayName}
              />
              <span className="text-[13px] font-bold text-[#111827] dark:text-white truncate">
                {tenantDisplayName}
              </span>
            </div>
            {canSwitchTenants && (
              <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-slate-800 shrink-0 transition"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>

          {switcherOpen && canSwitchTenants && (
            <div className="absolute left-3 right-3 top-14 bg-white dark:bg-[#111A2E] border border-[#E5E7EB] dark:border-[#1E293B] rounded-xl shadow-lg py-1 z-50 max-h-64 overflow-y-auto">
              {tenants.map((t) => {
                const selected = t.id === tenant?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTenantId(t.id);
                      setSwitcherOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center justify-between gap-2 transition ${
                      selected
                        ? 'bg-[#EFF6FF] text-[#0D6EFD] font-semibold'
                        : 'text-[#111827] dark:text-slate-200 hover:bg-[#F3F4F6] dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate">{t.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation sections */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div>
            <p className="px-2.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Main
            </p>
            <nav className="space-y-1">
              {MAIN_LINKS.map((item) => {
                const Icon = item.icon;
                const active = isSidebarActive(item.href);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 ${
                      active
                        ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#0D6EFD] font-semibold'
                        : 'border-transparent text-[#6B7280] dark:text-[#94A3B8] font-medium hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-[#EDF2F7] dark:border-[#1E293B]">
            <p className="px-2.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Operations
            </p>
            <nav className="space-y-1">
              {OPERATIONS_LINKS.map((item) => {
                const Icon = item.icon;
                const active = isSidebarActive(item.href);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 ${
                      active
                        ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#0D6EFD] font-semibold'
                        : 'border-transparent text-[#6B7280] dark:text-[#94A3B8] font-medium hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </aside>

      {/* 3. Main Right Column (Topbar + Content) */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 shrink-0 bg-white dark:bg-[#111A2E] border-b border-[#E5E7EB] dark:border-[#1E293B] px-4 lg:px-6 flex items-center justify-between gap-3">
          {/* Left: Expand toggle when sidebar collapsed + mobile logo */}
          <div className="flex items-center gap-2 shrink-0">
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <div className="lg:hidden">
              <BrandLogo compact size="sm" tenantName={tenantDisplayName} logoUrl={tenant?.logoUrl} />
            </div>
          </div>

          {/* Center: 5-Tab Pill Bar */}
          <div className="hidden md:flex items-center justify-center flex-1 min-w-0">
            <CenterNavTabs />
          </div>

          {/* Right: Plan Pill Button (owner/super_admin), Search Popover, POS Icon, Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0 relative">
            {canSeePlan && (
              <Link
                href={role === 'super_admin' ? '/agency' : '/admin?tab=settings'}
                className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold transition shadow-card focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40"
              >
                {role === 'super_admin' ? 'Agency Hub' : 'Plan'}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              title="Quick Jump"
              aria-label="Quick Jump"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] dark:text-[#94A3B8] hover:text-[#0D6EFD] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40"
            >
              <Search className="w-4 h-4" />
            </button>

            {searchOpen && (
              <div className="absolute right-12 top-12 w-52 rounded-xl border border-[#E5E7EB] bg-white shadow-xl py-1.5 z-50">
                <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Quick Jump
                </p>
                {MAIN_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#EFF6FF] hover:text-[#0D6EFD]"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#6B7280]" />
                      {item.label}
                    </Link>
                  );
                })}
                {role === 'super_admin' && (
                  <Link
                    href="/agency"
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#EFF6FF] hover:text-[#0D6EFD]"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#6B7280]" />
                    Agency Hub
                  </Link>
                )}
              </div>
            )}

            <Link
              href="/pos"
              title="Open POS"
              aria-label="Open POS"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] dark:text-[#94A3B8] hover:text-[#0D6EFD] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] dark:hover:bg-slate-800 transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40"
            >
              <CreditCard className="w-4 h-4" />
            </Link>

            <ThemeToggle compact defaultTheme="light" storageKey="kj-ui-theme" />
          </div>
        </header>

        {/* Mobile 5-tab bar */}
        <div className="md:hidden bg-white dark:bg-[#111A2E] border-b border-[#E5E7EB] dark:border-[#1E293B] px-3 py-2 flex justify-center">
          <CenterNavTabs />
        </div>

        {/* Main Content */}
        <main className="flex-1 w-full p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
