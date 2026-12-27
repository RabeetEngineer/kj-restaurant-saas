'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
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
import { BrandLogo, getDisplayBrandName } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CenterNavTabs, POS_WORKSPACE_TAB_IDS } from './CenterNavTabs';
import { AdminTopTabs } from './AdminTopTabs';
import { useStaffSession, getHomeRouteForRole, type StaffRole } from '@/features/auth';
import { useTenant } from '@/features/tenants';

interface RailIconItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  allowedRoles: StaffRole[];
}

interface SidebarLinkItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  allowedRoles: StaffRole[];
  matchExact?: boolean;
}

const RAIL_ITEMS: RailIconItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/admin', icon: LayoutDashboard, allowedRoles: ['owner', 'super_admin'] },
  { id: 'catalog', label: 'Catalog', href: '/admin?tab=menu', icon: Layers, allowedRoles: ['owner', 'super_admin'] },
  { id: 'pos', label: 'POS Operations', href: '/pos', icon: CreditCard, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'kitchen', label: 'Kitchen (KDS)', href: '/kitchen', icon: ChefHat, allowedRoles: ['kitchen', 'owner', 'super_admin'] },
  { id: 'customers', label: 'Customers', href: '/orders?view=customers', icon: Users, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'reports', label: 'Reports', href: '/admin?tab=analytics', icon: BarChart3, allowedRoles: ['owner', 'super_admin'] },
  { id: 'settings', label: 'Settings', href: '/admin?tab=settings', icon: Settings, allowedRoles: ['owner', 'super_admin'] },
];

const MAIN_LINKS: SidebarLinkItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/admin', icon: LayoutDashboard, allowedRoles: ['owner', 'super_admin'] },
  { id: 'pos', label: 'POS', href: '/pos', icon: CreditCard, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'orders', label: 'Orders', href: '/orders', icon: ShoppingBag, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'kitchen', label: 'Kitchen (KDS)', href: '/kitchen', icon: ChefHat, allowedRoles: ['kitchen', 'owner', 'super_admin'] },
  { id: 'reservations', label: 'Reservation', href: '/reservations', icon: CalendarClock, allowedRoles: ['owner', 'super_admin'] },
];

const OPERATIONS_LINKS: SidebarLinkItem[] = [
  { id: 'tables', label: 'Tables', href: '/tables', icon: LayoutGrid, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'customers', label: 'Customers', href: '/orders?view=customers', icon: Users, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'invoices', label: 'Invoices', href: '/orders?view=invoices', icon: FileText, allowedRoles: ['cashier', 'owner', 'super_admin'] },
  { id: 'payments', label: 'Payments', href: '/orders?view=payments', icon: Wallet, allowedRoles: ['cashier', 'owner', 'super_admin'] },
];

function QueryViewSync({
  onViewChange,
  onTabChange,
}: {
  onViewChange: (view: string | null) => void;
  onTabChange: (tab: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const view = searchParams?.get('view') ?? null;
  const tab = searchParams?.get('tab') ?? null;

  useEffect(() => {
    onViewChange(view);
  }, [view, onViewChange]);

  useEffect(() => {
    onTabChange(tab);
  }, [tab, onTabChange]);

  return null;
}

export interface BackOfficeShellProps {
  children: React.ReactNode;
  /** Hide the secondary 244px sidebar (ideal for spacious Super Admin Agency Hub). */
  slimOnly?: boolean;
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || 'KJ';
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function BackOfficeShell({ children, slimOnly = false }: BackOfficeShellProps) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const { role, fullName, email, signOut } = useStaffSession();
  const { tenant, tenants, setTenantId } = useTenant();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeQueryView, setActiveQueryView] = useState<string | null>(null);
  const [activeQueryTab, setActiveQueryTab] = useState<string | null>(null);

  React.useEffect(() => {
    if (!switcherOpen && !notifOpen && !profileOpen && !searchOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-dropdown-root="true"]')) return;
      setSwitcherOpen(false);
      setNotifOpen(false);
      setProfileOpen(false);
      setSearchOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSwitcherOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [switcherOpen, notifOpen, profileOpen, searchOpen]);

  const initials = useMemo(() => getInitials(fullName, email), [fullName, email]);
  const tenantDisplayName = getDisplayBrandName(tenant?.name);
  const isAgencyAdmin = role === 'super_admin';
  const canSeePlan = role === 'owner' || isAgencyAdmin;
  const canSeeAdmin = role === 'owner' || isAgencyAdmin;
  const canSeePos = role === 'cashier' || role === 'owner' || isAgencyAdmin;
  const canSeeOrders = role === 'cashier' || role === 'owner' || isAgencyAdmin;
  const canSwitchTenants = tenants.length > 1 && isAgencyAdmin;
  const homeRoute = getHomeRouteForRole(role);
  const isAdminRoute = !slimOnly && (pathname === '/admin' || pathname.startsWith('/admin/'));
  const isPosOpsRoute =
    !slimOnly &&
    (pathname === '/orders' ||
      pathname.startsWith('/orders/') ||
      pathname === '/tables' ||
      pathname.startsWith('/tables/'));
  const isCompactMainRoute = isAdminRoute || isPosOpsRoute;

  const visibleRailItems = useMemo(
    () => RAIL_ITEMS.filter((item) => (role ? item.allowedRoles.includes(role) : false)),
    [role]
  );
  const visibleMainLinks = useMemo(
    () => MAIN_LINKS.filter((item) => (role ? item.allowedRoles.includes(role) : false)),
    [role]
  );
  const visibleOperationsLinks = useMemo(
    () => OPERATIONS_LINKS.filter((item) => (role ? item.allowedRoles.includes(role) : false)),
    [role]
  );

  const isSidebarActive = (href: string) => {
    const [baseHref, query] = href.split('?');
    if (query) {
      const targetView = new URLSearchParams(query).get('view');
      return pathname === baseHref && Boolean(targetView) && activeQueryView === targetView;
    }
    if (baseHref === '/orders') {
      return pathname === '/orders' && !activeQueryView;
    }
    if (baseHref === '/admin' && (pathname === '/admin' || pathname === '/dashboard')) {
      return true;
    }
    return pathname === baseHref || pathname.startsWith(`${baseHref}/`);
  };

  const currentSectionLabel = useMemo(() => {
    const match = [...visibleMainLinks, ...visibleOperationsLinks].find((item) => {
      const [baseHref, query] = item.href.split('?');
      if (query) {
        const targetView = new URLSearchParams(query).get('view');
        return pathname === baseHref && Boolean(targetView) && activeQueryView === targetView;
      }
      if (baseHref === '/orders') {
        return pathname === '/orders' && !activeQueryView;
      }
      if (baseHref === '/admin' && (pathname === '/admin' || pathname === '/dashboard')) {
        return true;
      }
      return pathname === baseHref || pathname.startsWith(`${baseHref}/`);
    });
    if (match) return match.label;
    if (pathname.startsWith('/agency')) return 'Agency Hub';
    return 'Workspace';
  }, [pathname, activeQueryView, visibleMainLinks, visibleOperationsLinks]);

  return (
    <div className="min-h-screen flex bg-[#F1F3EE] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0]">
      <Suspense fallback={null}>
        <QueryViewSync onViewChange={setActiveQueryView} onTabChange={setActiveQueryTab} />
      </Suspense>
      {/* 1. Far-left slim icon rail (w-16, Deep Forest #0E2F24) */}
      <aside
        aria-label="Icon navigation rail"
        className="hidden md:flex w-16 shrink-0 sticky top-0 h-screen flex-col items-center justify-between bg-[#0E2F24] border-r border-[#1A4234] py-3 z-40"
      >
        <div className="flex flex-col items-center gap-4 w-full px-2">
          <Link
            href={homeRoute}
            title="Karobar Jadeed"
            className="flex items-center justify-center rounded-[9px] focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/50"
          >
            <BrandLogo compact size="sm" tenantName="Karobar Jadeed" tone="dark" />
          </Link>

          <nav className="flex flex-col items-center gap-1.5 w-full mt-1">
            {visibleRailItems.map((item) => {
              const Icon = item.icon;
              const [baseHref, query] = item.href.split('?');
              const targetParams = query ? new URLSearchParams(query) : null;
              const targetView = targetParams?.get('view') ?? null;
              const targetTab = targetParams?.get('tab') ?? null;
              const active = targetView
                ? pathname === baseHref && activeQueryView === targetView
                : targetTab
                ? pathname === baseHref &&
                  (activeQueryTab === targetTab ||
                    (targetTab === 'analytics' && activeQueryTab === 'overview'))
                : baseHref === '/admin'
                ? (pathname === '/admin' || pathname === '/dashboard') &&
                  (!activeQueryTab || activeQueryTab === 'overview')
                : pathname === baseHref;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-10 h-10 rounded-[10px] flex items-center justify-center transition focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/40 ${
                    active
                      ? 'bg-[#0F6B4E] text-white border border-[#248A6A] shadow-sm'
                      : 'text-[#B8CEC4] hover:text-white hover:bg-[#0F6B4E]/45 border border-transparent'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} />
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom pinned Agency Hub (Super Admin), Notification bell + User avatar */}
        <div className="flex flex-col items-center gap-2.5 pb-1 relative">
          {isAgencyAdmin && (
            <Link
              href="/agency"
              title="Agency Hub"
              aria-label="Agency Hub"
              className={`w-10 h-10 rounded-[10px] flex items-center justify-center border transition focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/40 ${
                pathname.startsWith('/agency')
                  ? 'bg-[#0F6B4E] text-[#F7EFE1] border-[#C69749]/60 shadow-sm'
                  : 'border-transparent text-[#E5C98D] hover:text-white hover:bg-[#0F6B4E]/45'
              }`}
            >
              <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.9} />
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
            className="w-10 h-10 rounded-[10px] flex items-center justify-center text-[#B8CEC4] hover:text-white hover:bg-[#0F6B4E]/45 transition focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/40"
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setProfileOpen((v) => !v);
            }}
            title={fullName || email || 'Staff User'}
            aria-label="Open profile menu"
            className="w-9 h-9 rounded-full bg-[#0F6B4E] border border-[#C69749]/70 text-white text-xs font-bold flex items-center justify-center select-none hover:ring-2 hover:ring-[#A7D7C5]/40 transition"
          >
            {initials}
          </button>

          {notifOpen && (
            <div className="absolute left-14 bottom-12 w-64 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown p-3 z-50">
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
                    Orders
                  </Link>
                )}
              </div>
              <p className="text-xs text-[#68736C] dark:text-[#9AA89F] py-2 text-center">
                No unread alerts right now.
              </p>
            </div>
          )}

          {profileOpen && (
            <div className="absolute left-14 bottom-0 w-52 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1.5 z-50">
              <div className="px-3 py-2 border-b border-[#E3E8DF] dark:border-[#25372E]">
                <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                  {fullName || 'Staff User'}
                </p>
                <p className="text-[11px] text-[#68736C] dark:text-[#9AA89F] truncate">
                  {email || (role ? role.replace('_', ' ') : 'Signed in')}
                </p>
              </div>
              {role === 'super_admin' && (
                <Link
                  href="/agency"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Agency Hub
                </Link>
              )}
              {canSeeAdmin && (
                <Link
                  href="/admin?tab=settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Settings
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  void signOut().then(() => {
                    window.location.replace('/login');
                  });
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#C45454] hover:bg-[#F9EAEA]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* 2. Secondary collapsible sidebar (hidden when slimOnly=true) */}
      {!slimOnly && (
        <aside
          aria-label="Back office navigation"
          className={`hidden lg:flex shrink-0 sticky top-0 h-screen flex-col bg-white dark:bg-[#14201B] border-r border-[#E3E8DF] dark:border-[#25372E] transition-all duration-200 z-30 ${
            sidebarCollapsed ? 'w-0 overflow-hidden border-r-0 opacity-0' : 'w-[244px]'
          }`}
        >
          {/* Top row: Tenant restaurant switcher + collapse toggle */}
          <div className="h-16 px-3 flex items-center justify-between gap-2 border-b border-[#E3E8DF] dark:border-[#25372E] shrink-0 relative">
            <button
              type="button"
              onClick={() => canSwitchTenants && setSwitcherOpen((prev) => !prev)}
              className={`flex-1 min-w-0 flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-[9px] text-left transition ${
                canSwitchTenants
                  ? 'hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23] cursor-pointer'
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
                <span className="text-[13px] font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                  {tenantDisplayName}
                </span>
              </div>
              {canSwitchTenants && (
                <ChevronDown className="w-3.5 h-3.5 text-[#68736C] shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[#68736C] hover:text-[#202C26] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23] shrink-0 transition"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>

            {switcherOpen && canSwitchTenants && (
              <div className="absolute left-3 right-3 top-14 bg-white dark:bg-[#14201B] border border-[#E3E8DF] dark:border-[#25372E] rounded-[12px] shadow-dropdown py-1 z-50 max-h-64 overflow-y-auto">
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
                          ? 'bg-[#E6F1EB] text-[#176B52] font-semibold'
                          : 'text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]'
                      }`}
                    >
                      <span className="truncate">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Navigation sections (empty headers hidden per role) */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {visibleMainLinks.length > 0 && (
              <div>
                <p className="px-2.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A1AAA2]">
                  Main
                </p>
                <nav className="space-y-1">
                  {visibleMainLinks.map((item) => {
                    const Icon = item.icon;
                    const active = isSidebarActive(item.href);
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-[10px] border transition focus:outline-none focus:ring-2 focus:ring-[#176B52]/35 ${
                          active
                            ? 'bg-[#E6F1EB] border-[#C5DDD1] text-[#176B52] font-semibold'
                            : 'border-transparent text-[#68736C] dark:text-[#9AA89F] font-medium hover:text-[#202C26] dark:hover:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            )}

            {visibleOperationsLinks.length > 0 && (
              <div
                className={
                  visibleMainLinks.length > 0
                    ? 'pt-4 border-t border-[#E3E8DF] dark:border-[#25372E]'
                    : ''
                }
              >
                <p className="px-2.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A1AAA2]">
                  Operations
                </p>
                <nav className="space-y-1">
                  {visibleOperationsLinks.map((item) => {
                    const Icon = item.icon;
                    const active = isSidebarActive(item.href);
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-[10px] border transition focus:outline-none focus:ring-2 focus:ring-[#176B52]/35 ${
                          active
                            ? 'bg-[#E6F1EB] border-[#C5DDD1] text-[#176B52] font-semibold'
                            : 'border-transparent text-[#68736C] dark:text-[#9AA89F] font-medium hover:text-[#202C26] dark:hover:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* 3. Main Right Column (Topbar + Content) */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header data-dropdown-root="true" className="sticky top-0 z-30 h-16 shrink-0 bg-white dark:bg-[#14201B] border-b border-[#E3E8DF] dark:border-[#25372E] px-4 lg:px-5 flex items-center justify-between gap-3">
          {/* Left: Expand toggle when sidebar collapsed + optional compact tenant switcher in slimOnly mode + mobile logo */}
          <div className="flex items-center gap-2 shrink-0 relative">
            {!slimOnly && sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#202C26] hover:bg-[#EDF1EA] transition"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <div className="md:hidden">
              <BrandLogo compact size="sm" tenantName={tenantDisplayName} logoUrl={tenant?.logoUrl} />
            </div>

            {slimOnly && (
              <div className="hidden md:flex items-center gap-2">
                {canSwitchTenants ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setSwitcherOpen((prev) => !prev)}
                      className="inline-flex items-center gap-2 h-9 px-3 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#1B2A23] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] transition"
                    >
                      <span className="truncate max-w-[180px]">{tenantDisplayName}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#68736C]" />
                    </button>
                    {switcherOpen && (
                      <div className="absolute left-0 top-12 w-60 bg-white dark:bg-[#14201B] border border-[#E3E8DF] dark:border-[#25372E] rounded-[12px] shadow-dropdown py-1 z-50 max-h-64 overflow-y-auto">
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
                                  ? 'bg-[#E6F1EB] text-[#176B52] font-semibold'
                                  : 'text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]'
                              }`}
                            >
                              <span className="truncate">{t.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">
                    Karobar Jadeed
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Center: Pill tabs when slimOnly, /admin, or /orders & /tables; slim breadcrumb otherwise */}
          <div className="hidden md:flex items-center justify-center flex-1 min-w-0">
            {slimOnly ? (
              <CenterNavTabs activeQueryView={activeQueryView} />
            ) : isAdminRoute ? (
              <AdminTopTabs />
            ) : isPosOpsRoute ? (
              <CenterNavTabs tabIds={POS_WORKSPACE_TAB_IDS} activeQueryView={activeQueryView} />
            ) : (
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#68736C] dark:text-[#9AA89F] truncate">
                <span className="truncate">{tenantDisplayName}</span>
                <span aria-hidden="true" className="text-[#D2DAD0]">/</span>
                <span className="font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                  {currentSectionLabel}
                </span>
              </div>
            )}
          </div>

          {/* Right: Agency Hub (strictly gated by isAgencyAdmin) / Plan (owner), Search Popover, POS Icon, Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0 relative">
            {canSeePlan && (
              isAgencyAdmin ? (
                <Link
                  href="/agency"
                  className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition shadow-card focus:outline-none focus:ring-2 focus:ring-[#176B52]/35"
                >
                  Agency Hub
                </Link>
              ) : (
                <Link
                  href="/admin?tab=settings"
                  className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition shadow-card focus:outline-none focus:ring-2 focus:ring-[#176B52]/35"
                >
                  Plan
                </Link>
              )
            )}

            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              title="Quick Jump"
              aria-label="Quick Jump"
              className="inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] dark:text-[#9AA89F] hover:text-[#176B52] hover:border-[#C5DDD1] hover:bg-[#E6F1EB] transition focus:outline-none focus:ring-2 focus:ring-[#176B52]/35"
            >
              <Search className="w-4 h-4" />
            </button>

            {searchOpen && (
              <div className="absolute right-12 top-12 w-56 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1.5 z-50">
                <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#A1AAA2]">
                  Quick Jump
                </p>
                {visibleMainLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#68736C]" />
                      {item.label}
                    </Link>
                  );
                })}
                {visibleOperationsLinks.length > 0 && (
                  <>
                    <div className="my-1 border-t border-[#E3E8DF] dark:border-[#25372E]" />
                    {visibleOperationsLinks.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52]"
                        >
                          <Icon className="w-3.5 h-3.5 text-[#68736C]" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </>
                )}
                {role === 'super_admin' && (
                  <Link
                    href="/agency"
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#176B52] hover:bg-[#E6F1EB] border-t border-[#E3E8DF] dark:border-[#25372E] mt-1 pt-2"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Agency Hub
                  </Link>
                )}
              </div>
            )}

            {canSeePos && (
              <Link
                href="/pos"
                title="Open POS"
                aria-label="Open POS"
                className="inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] dark:text-[#9AA89F] hover:text-[#176B52] hover:border-[#C5DDD1] hover:bg-[#E6F1EB] transition focus:outline-none focus:ring-2 focus:ring-[#176B52]/35"
              >
                <CreditCard className="w-4 h-4" />
              </Link>
            )}

            <ThemeToggle compact defaultTheme="light" storageKey="kj-ui-theme" />
          </div>
        </header>

        {/* Mobile tab bar */}
        <div className="md:hidden bg-white dark:bg-[#14201B] border-b border-[#E3E8DF] dark:border-[#25372E] px-3 py-2 flex justify-start sm:justify-center overflow-x-auto no-scrollbar">
          {isAdminRoute ? (
            <AdminTopTabs />
          ) : isPosOpsRoute ? (
            <CenterNavTabs tabIds={POS_WORKSPACE_TAB_IDS} activeQueryView={activeQueryView} />
          ) : (
            <CenterNavTabs activeQueryView={activeQueryView} />
          )}
        </div>

        {/* Main Content */}
        <main className={`flex-1 w-full ${isCompactMainRoute ? 'px-3.5 py-3 lg:px-5 lg:py-3.5' : 'p-4 lg:p-6'}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
