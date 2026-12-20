'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChefHat,
  CreditCard,
  BarChart3,
  ShieldCheck,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders } from '@/features/orders';
import { useStaffSession } from '@/features/auth';

export function TopHeaderBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { tenant } = useTenant();
  const { activeKitchenCount, openBillsCount } = useOrders();
  const { role, signOut } = useStaffSession();

  const posKdsEnabled = Boolean(tenant.enablePosKds ?? tenant.enable_pos_kds);

  const canKitchen =
    posKdsEnabled && (role === 'kitchen' || role === 'owner' || role === 'super_admin');
  const canPos =
    posKdsEnabled && (role === 'cashier' || role === 'owner' || role === 'super_admin');
  const canAdmin = role === 'owner' || role === 'super_admin';
  const canAgency = role === 'super_admin';

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* Left: Tenant Brand Identity */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-base shadow-sm shrink-0 overflow-hidden"
                style={{
                  backgroundColor: 'var(--tenant-primary, #0D6EFD)',
                  color: 'var(--tenant-on-primary, #FFFFFF)',
                }}
              >
                {tenant.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={tenant.logoUrl}
                    alt={`${tenant.name} logo`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  tenant.logoText
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 truncate">
                    {tenant.name}
                  </h1>
                  {role && (
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600 border border-slate-200">
                      {role}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate">{tenant.tagline}</p>
              </div>
            </div>

            {tenant.slug && (
              <Link
                href={`/m/${tenant.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 min-h-[44px] rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition shrink-0 lg:hidden"
              >
                <span>Storefront</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {/* Right: Role-Filtered Staff Navigation */}
          <nav
            aria-label="Workspace navigation"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0"
          >
            {canKitchen && (
              <Link
                href="/kitchen"
                className={`flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  pathname?.startsWith('/kitchen')
                    ? 'shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={
                  pathname?.startsWith('/kitchen')
                    ? {
                        backgroundColor: 'var(--tenant-primary, #0D6EFD)',
                        color: 'var(--tenant-on-primary, #FFFFFF)',
                      }
                    : {}
                }
              >
                <ChefHat className="w-4 h-4" />
                <span>Kitchen KDS</span>
                {activeKitchenCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white tabular-nums">
                    {activeKitchenCount}
                  </span>
                )}
              </Link>
            )}

            {canPos && (
              <Link
                href="/pos"
                className={`flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  pathname?.startsWith('/pos')
                    ? 'shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={
                  pathname?.startsWith('/pos')
                    ? {
                        backgroundColor: 'var(--tenant-primary, #0D6EFD)',
                        color: 'var(--tenant-on-primary, #FFFFFF)',
                      }
                    : {}
                }
              >
                <CreditCard className="w-4 h-4" />
                <span>Counter POS</span>
                {openBillsCount > 0 && (
                  <span
                    className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums"
                    style={{
                      backgroundColor: 'var(--tenant-accent, #0D6EFD)',
                      color: 'var(--tenant-on-accent, #FFFFFF)',
                    }}
                  >
                    {openBillsCount}
                  </span>
                )}
              </Link>
            )}

            {canAdmin && (
              <Link
                href="/admin"
                className={`flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  pathname?.startsWith('/admin')
                    ? 'shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={
                  pathname?.startsWith('/admin')
                    ? {
                        backgroundColor: 'var(--tenant-primary, #0D6EFD)',
                        color: 'var(--tenant-on-primary, #FFFFFF)',
                      }
                    : {}
                }
              >
                <BarChart3 className="w-4 h-4" />
                <span>Owner Admin</span>
              </Link>
            )}

            {canAgency && (
              <Link
                href="/agency"
                className="flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap bg-slate-900 text-white hover:bg-slate-800 transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Agency Hub</span>
              </Link>
            )}

            {tenant.slug && (
              <Link
                href={`/m/${tenant.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden lg:inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap bg-slate-100 text-slate-700 hover:bg-slate-200/70 transition-all"
              >
                <span>Live Menu</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
