'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  BarChart3,
  Bell,
  Building2,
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
  X,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo, getDisplayBrandName } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CenterNavTabs, POS_WORKSPACE_TAB_IDS } from './CenterNavTabs';
import { AdminTopTabs } from './AdminTopTabs';
import { AgencySupportBanner } from './AgencySupportBanner';
import { useStaffSession, getHomeRouteForRole, type StaffRole } from '@/features/auth';
import { useTenant } from '@/features/tenants';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';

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
  { id: 'reservations', label: 'Reservation', href: '/reservations', icon: CalendarClock, allowedRoles: ['cashier', 'owner', 'super_admin'] },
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
  const { status: authStatus, role, fullName, email, signOut } = useStaffSession();
  const {
    tenant,
    tenants,
    isLoading: tenantLoading,
    isSupportMode,
    enterSupportMode,
    exitSupportMode,
  } = useTenant();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsPickerOpen, setSettingsPickerOpen] = useState(false);
  const [activeQueryView, setActiveQueryView] = useState<string | null>(null);
  const [activeQueryTab, setActiveQueryTab] = useState<string | null>(null);

  const isAgencyAdmin = role === 'super_admin';
  const isAgencyPage = slimOnly && pathname.startsWith('/agency');
  const hasActiveTenant = Boolean(tenant?.id);

  // Client safety redirect: Super Admin must never silently render a tenant back-office without active support mode
  useEffect(() => {
    if (slimOnly || isAgencyPage) return;
    if (authStatus === 'authenticated' && isAgencyAdmin && !tenantLoading && !hasActiveTenant) {
      router.replace('/agency');
    }
  }, [slimOnly, isAgencyPage, authStatus, isAgencyAdmin, tenantLoading, hasActiveTenant, router]);

  useEffect(() => {
    if (!switcherOpen && !notifOpen && !profileOpen && !searchOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target;
      if (target instanceof Element && target.closest('[data-dropdown-root="true"]')) return;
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
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [switcherOpen, notifOpen, profileOpen, searchOpen]);

  const initials = useMemo(() => getInitials(fullName, email), [fullName, email]);
  const tenantDisplayName = hasActiveTenant ? getDisplayBrandName(tenant?.name) : 'Karobar Jadeed';
  const canSeePlan = role === 'owner' || isAgencyAdmin;
  const canSeeAdmin = role === 'owner' || isAgencyAdmin;
  const canSeePos = (role === 'cashier' || role === 'owner' || isAgencyAdmin) && (!slimOnly || (isSupportMode && hasActiveTenant));
  const canSeeOrders = role === 'cashier' || role === 'owner' || isAgencyAdmin;
  const canSwitchTenants = tenants.length > 1 && isAgencyAdmin && !slimOnly;
  const homeRoute = getHomeRouteForRole(role);
  const isAdminRoute = !slimOnly && (pathname === '/admin' || pathname.startsWith('/admin/'));
  const isPosOpsRoute =
    !slimOnly &&
    (pathname === '/orders' ||
      pathname.startsWith('/orders/') ||
      pathname === '/tables' ||
      pathname.startsWith('/tables/'));
  const isCompactMainRoute = isAdminRoute || isPosOpsRoute;

  const showTenantNavOnRail = !slimOnly || (isSupportMode && hasActiveTenant);

  const visibleRailItems = useMemo(
    () =>
      showTenantNavOnRail
        ? RAIL_ITEMS.filter((item) => (role ? item.allowedRoles.includes(role) : false))
        : [],
    [role, showTenantNavOnRail]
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

  const handleGoAgencyHub = () => {
    setProfileOpen(false);
    setNotifOpen(false);
    setSearchOpen(false);
    exitSupportMode();
    router.push('/agency');
  };

  const handleGoSettings = () => {
    setProfileOpen(false);
    if (role === 'owner') {
      router.push('/admin?tab=settings');
      return;
    }
    if (role === 'super_admin') {
      if (hasActiveTenant && !slimOnly) {
        router.push('/admin?tab=settings');
      } else if (isSupportMode && hasActiveTenant) {
        router.push(`/admin?tenant=${encodeURIComponent(tenant.id)}&tab=settings`);
      } else {
        setSettingsPickerOpen(true);
      }
    }
  };

  const handleSignOutClick = async () => {
    setProfileOpen(false);
    try {
      await signOut();
    } finally {
      window.location.replace('/login');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F3EE] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0]">
      {!slimOnly && <AgencySupportBanner />}
      <div className="flex-1 flex min-w-0">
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
              onClick={() => {
                if (isAgencyAdmin) exitSupportMode();
              }}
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
          <div
            data-dropdown-root="true"
            className="flex flex-col items-center gap-2.5 pb-1 relative"
          >
            {isAgencyAdmin && (
              <button
                type="button"
                onClick={handleGoAgencyHub}
                title="Agency Hub"
                aria-label="Agency Hub"
                className={`w-10 h-10 rounded-[10px] flex items-center justify-center border transition focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/40 ${
                  pathname.startsWith('/agency')
                    ? 'bg-[#0F6B4E] text-[#F7EFE1] border-[#C69749]/60 shadow-sm'
                    : 'border-transparent text-[#E5C98D] hover:text-white hover:bg-[#0F6B4E]/45'
                }`}
              >
                <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.9} />
              </button>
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
              aria-expanded={profileOpen}
              className="w-9 h-9 rounded-full bg-[#0F6B4E] border border-[#C69749]/70 text-white text-xs font-bold flex items-center justify-center select-none hover:ring-2 hover:ring-[#A7D7C5]/40 transition"
            >
              {initials}
            </button>

            {notifOpen && (
              <div
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute left-14 bottom-12 w-64 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown p-3 z-50"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#E3E8DF] dark:border-[#25372E]">
                  <span className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0]">
                    Notifications
                  </span>
                  {canSeeOrders && (!slimOnly || (isSupportMode && hasActiveTenant)) && (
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
              <div
                role="menu"
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute left-14 bottom-0 w-56 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1.5 z-50"
              >
                <div className="px-3 py-2 border-b border-[#E3E8DF] dark:border-[#25372E]">
                  <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                    {fullName || 'Staff User'}
                  </p>
                  <p className="text-[11px] text-[#68736C] dark:text-[#9AA89F] truncate">
                    {email || (role ? role.replace('_', ' ') : 'Signed in')}
                  </p>
                </div>
                {role === 'super_admin' && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleGoAgencyHub}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52] transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Agency Hub</span>
                  </button>
                )}
                {canSeeAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleGoSettings}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52] transition"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleSignOutClick()}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#C45454] hover:bg-[#F9EAEA] transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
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
            <div
              data-dropdown-root="true"
              className="h-16 px-3 flex items-center justify-between gap-2 border-b border-[#E3E8DF] dark:border-[#25372E] shrink-0 relative"
            >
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
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute left-3 right-3 top-14 bg-white dark:bg-[#14201B] border border-[#E3E8DF] dark:border-[#25372E] rounded-[12px] shadow-dropdown py-1 z-50 max-h-64 overflow-y-auto"
                >
                  {tenants.map((t) => {
                    const selected = t.id === tenant?.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          enterSupportMode(t.id);
                          setSwitcherOpen(false);
                        }}
                        className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center justify-between gap-2 transition ${
                          selected
                            ? 'bg-[#E6F1EB] text-[#176B52] font-semibold'
                            : 'text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]'
                        }`}
                      >
                        <span className="truncate">{t.name}</span>
                        <span className="text-[10px] text-[#68736C] shrink-0 tabular-nums">
                          {t.taxRate}%
                        </span>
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
          <header
            data-dropdown-root="true"
            className="sticky top-0 z-30 h-16 shrink-0 bg-white dark:bg-[#14201B] border-b border-[#E3E8DF] dark:border-[#25372E] px-4 lg:px-5 flex items-center justify-between gap-3"
          >
            {/* Left */}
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
                <BrandLogo
                  compact
                  size="sm"
                  tenantName={tenantDisplayName}
                  logoUrl={slimOnly ? undefined : tenant?.logoUrl}
                />
              </div>

              {slimOnly && (
                <div className="hidden md:flex items-center gap-2">
                  <span className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">
                    Karobar Jadeed · Agency Hub
                  </span>
                </div>
              )}
            </div>

            {/* Center: Pill tabs when in tenant route; clean label on /agency */}
            <div className="hidden md:flex items-center justify-center flex-1 min-w-0">
              {slimOnly ? (
                isSupportMode && hasActiveTenant ? (
                  <CenterNavTabs activeQueryView={activeQueryView} />
                ) : null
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
                  <button
                    type="button"
                    onClick={handleGoAgencyHub}
                    className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition shadow-card focus:outline-none focus:ring-2 focus:ring-[#176B52]/35"
                  >
                    Agency Hub
                  </button>
                ) : (
                  <Link
                    href="/admin?tab=settings"
                    className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition shadow-card focus:outline-none focus:ring-2 focus:ring-[#176B52]/35"
                  >
                    Plan
                  </Link>
                )
              )}

              {(!slimOnly || (isSupportMode && hasActiveTenant)) && (
                <button
                  type="button"
                  onClick={() => setSearchOpen((v) => !v)}
                  title="Quick Jump"
                  aria-label="Quick Jump"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] dark:text-[#9AA89F] hover:text-[#176B52] hover:border-[#C5DDD1] hover:bg-[#E6F1EB] transition focus:outline-none focus:ring-2 focus:ring-[#176B52]/35"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}

              {searchOpen && (
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute right-12 top-12 w-56 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1.5 z-50"
                >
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
                    <button
                      type="button"
                      onClick={handleGoAgencyHub}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#176B52] hover:bg-[#E6F1EB] border-t border-[#E3E8DF] dark:border-[#25372E] mt-1 pt-2"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Agency Hub
                    </button>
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
          {(!slimOnly || (isSupportMode && hasActiveTenant)) && (
            <div className="md:hidden bg-white dark:bg-[#14201B] border-b border-[#E3E8DF] dark:border-[#25372E] px-3 py-2 flex justify-start sm:justify-center overflow-x-auto no-scrollbar">
              {isAdminRoute ? (
                <AdminTopTabs />
              ) : isPosOpsRoute ? (
                <CenterNavTabs tabIds={POS_WORKSPACE_TAB_IDS} activeQueryView={activeQueryView} />
              ) : (
                <CenterNavTabs activeQueryView={activeQueryView} />
              )}
            </div>
          )}

          {/* Main Content */}
          <main className={`flex-1 w-full ${isCompactMainRoute ? 'px-3.5 py-3 lg:px-5 lg:py-3.5' : 'p-4 lg:p-6'}`}>
            {children}
          </main>
        </div>
      </div>

      {/* Super Admin Settings Picker Modal (prevents silent fallback to HQ when clicking Settings on /agency) */}
      {isAgencyAdmin && (
        <ModalPortal
          open={settingsPickerOpen}
          onClose={() => setSettingsPickerOpen(false)}
          ariaLabel="Select Restaurant Settings"
          align="center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#14201B] rounded-[18px] border border-[#DCE5DE] dark:border-[#25372E] shadow-elevated overflow-hidden my-auto"
          >
            <div className="px-5 py-4 border-b border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#14231C] dark:text-[#F2F5F0]">
                  Select Restaurant Settings
                </h2>
                <p className="text-xs text-[#64736B] dark:text-[#9AA89F]">
                  Choose a restaurant to open in Agency Support Mode.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsPickerOpen(false)}
                aria-label="Close restaurant picker"
                className="w-8 h-8 rounded-[9px] border border-[#E3E8DF] flex items-center justify-center text-[#68736C] hover:text-[#202C26]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 max-h-80 overflow-y-auto space-y-1.5">
              {tenants.length === 0 ? (
                <p className="text-xs text-[#68736C] text-center py-6">
                  No restaurants available yet.
                </p>
              ) : (
                tenants.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSettingsPickerOpen(false);
                      enterSupportMode(t.id);
                      router.push(`/admin?tenant=${encodeURIComponent(t.id)}&tab=settings`);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E3E8DF] dark:border-[#25372E] hover:border-[#0F6B4E]/50 hover:bg-[#E6F1EB]/60 flex items-center justify-between gap-2 text-left transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-[8px] bg-[#E6F1EB] text-[#0F6B4E] flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#14231C] dark:text-[#F2F5F0] truncate">
                          {t.name}
                        </p>
                        <p className="text-[11px] text-[#64736B] truncate tabular-nums">
                          /m/{t.slug} · {t.currency} · Tax {t.taxRate}%
                        </p>
                      </div>
                    </div>
                    <Settings className="w-3.5 h-3.5 text-[#0F6B4E] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
