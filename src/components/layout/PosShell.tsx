'use client';

import React, { useMemo, useState } from 'react';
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
  LogIn,
  LogOut,
  Settings,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CenterNavTabs } from './CenterNavTabs';
import { useStaffSession } from '@/features/auth';
import { useTenant } from '@/features/tenants';

export interface PosShellProps {
  children: React.ReactNode;
}

const LAUNCHER_LINKS = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'POS', href: '/pos', icon: CreditCard },
  { label: 'Orders', href: '/orders', icon: ShoppingBag },
  { label: 'Kitchen', href: '/kitchen', icon: ChefHat },
  { label: 'Reservations', href: '/reservations', icon: CalendarClock },
  { label: 'Tables', href: '/tables', icon: LayoutGrid },
  { label: 'Agency Hub', href: '/agency', icon: ShieldCheck },
  { label: 'Login', href: '/login', icon: LogIn },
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
  const { role, fullName, email, signOut } = useStaffSession();
  const { tenant } = useTenant();

  const [launcherOpen, setLauncherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const initials = useMemo(() => getInitials(fullName, email), [fullName, email]);

  const closeAllMenus = () => {
    setLauncherOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1220] text-[#111827] dark:text-slate-100">
      {/* Sticky Topbar (h-16, clean white, NO left sidebar) */}
      <header className="sticky top-0 z-40 h-16 shrink-0 bg-white dark:bg-[#111A2E] border-b border-[#E5E7EB] dark:border-[#1E293B] px-4 lg:px-5 flex items-center justify-between gap-3">
        {/* Left: Karobar Jadeed Logo + App Launcher Dropdown + Visible Dashboard Button */}
        <div className="flex items-center gap-2.5 shrink-0 min-w-0 relative">
          <Link
            href="/pos"
            className="flex items-center focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 rounded-lg"
            title="Karobar Jadeed POS"
          >
            <BrandLogo
              logoUrl={tenant?.logoUrl}
              tenantName="Karobar Jadeed"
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
            className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 ${
              launcherOpen
                ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#0D6EFD]'
                : 'border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#0D6EFD] hover:border-[#BFDBFE] hover:bg-[#EFF6FF]'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>

          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-semibold text-[#111827] dark:text-slate-100 hover:border-[#BFDBFE] hover:text-[#0D6EFD] hover:bg-[#EFF6FF] transition"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>

          {launcherOpen && (
            <div className="absolute left-0 top-12 w-56 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] shadow-xl py-1.5 z-50">
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Go To Screen
              </p>
              {LAUNCHER_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setLauncherOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#EFF6FF] hover:text-[#0D6EFD] transition"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#6B7280]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Center: 5-Tab Pill Track */}
        <div className="hidden md:flex items-center justify-center flex-1 min-w-0">
          <CenterNavTabs />
        </div>

        {/* Right: Analytics, Theme Toggle, Bell Popover, Settings, Avatar Menu */}
        <div className="flex items-center gap-2 shrink-0 relative">
          <Link
            href="/admin"
            title="Analytics & Dashboard"
            aria-label="Analytics & Dashboard"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] dark:text-[#94A3B8] hover:text-[#0D6EFD] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40"
          >
            <BarChart3 className="w-4 h-4" />
          </Link>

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
            className={`relative inline-flex items-center justify-center w-9 h-9 rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 ${
              notifOpen
                ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#0D6EFD]'
                : 'border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
            }`}
          >
            <Bell className="w-4 h-4" />
          </button>

          <Link
            href="/admin?tab=settings"
            title="Settings"
            aria-label="Settings"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] dark:text-[#94A3B8] hover:text-[#0D6EFD] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40"
          >
            <Settings className="w-4 h-4" />
          </Link>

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
            className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D6EFD] text-xs font-bold flex items-center justify-center shrink-0 select-none hover:ring-2 hover:ring-[#0D6EFD]/30 transition"
          >
            {initials}
          </button>

          {/* Notifications Popover */}
          {notifOpen && (
            <div className="absolute right-0 top-12 w-72 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] shadow-xl p-3 z-50 space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-[#F3F4F6]">
                <span className="text-xs font-bold text-[#111827] dark:text-white">
                  Notifications
                </span>
                <Link
                  href="/orders"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] font-semibold text-[#0D6EFD] hover:underline"
                >
                  View Orders
                </Link>
              </div>
              <p className="text-xs text-[#6B7280] py-2 text-center">
                No unread alerts right now.
              </p>
            </div>
          )}

          {/* Profile / Sign Out Popover */}
          {profileOpen && (
            <div className="absolute right-0 top-12 w-56 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] shadow-xl py-1.5 z-50">
              <div className="px-3 py-2 border-b border-[#F3F4F6]">
                <p className="text-xs font-bold text-[#111827] dark:text-white truncate">
                  {fullName || 'Staff User'}
                </p>
                <p className="text-[11px] text-[#6B7280] truncate">
                  {email || (role ? role.replace('_', ' ') : 'Signed in')}
                </p>
              </div>
              <Link
                href="/admin"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#EFF6FF] hover:text-[#0D6EFD]"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </Link>
              {role === 'super_admin' && (
                <Link
                  href="/agency"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#EFF6FF] hover:text-[#0D6EFD]"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Agency Hub
                </Link>
              )}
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
      </header>

      {/* Mobile tab strip */}
      <div className="md:hidden bg-white dark:bg-[#111A2E] border-b border-[#E5E7EB] dark:border-[#1E293B] px-3 py-2 flex justify-center">
        <CenterNavTabs />
      </div>

      {/* Main Viewport Container */}
      <main className="flex-1 min-h-0 flex flex-col bg-[#F8FAFC] dark:bg-[#0B1220]">
        {children}
      </main>
    </div>
  );
}
