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
  const { tenant, exitSupportMode } = useTenant();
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
    window.location.replace('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#14201B]/95 backdrop-blur-md border-b border-[#E3E8DF] dark:border-[#25372E] shadow-card">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* Left: Tenant Brand Identity */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 rounded-[10px] flex items-center justify-center font-extrabold text-base shadow-card shrink-0 overflow-hidden"
                style={{
                  backgroundColor: 'var(--tenant-primary, #176B52)',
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
                  <h1 className="font-bold text-sm sm:text-base tracking-tight text-[#202C26] dark:text-[#F2F5F0] truncate">
                    {tenant.name}
                  </h1>
                  {role && (
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#EDF1EA] text-[#68736C] border border-[#E3E8DF]">
                      {role}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#68736C] dark:text-[#9AA89F] truncate">
                  {tenant.tagline}
                </p>
              </div>
            </div>

            {tenant.slug && (
              <Link
                href={`/m/${tenant.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-[10px] text-xs font-semibold bg-[#EDF1EA] text-[#202C26] border border-[#E3E8DF] hover:bg-[#E6F1EB] hover:text-[#176B52] transition shrink-0 lg:hidden"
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
                className={`flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-[10px] text-xs font-semibold whitespace-nowrap transition-all ${
                  pathname?.startsWith('/kitchen')
                    ? 'shadow-card'
                    : 'bg-[#EDF1EA] text-[#68736C] hover:text-[#202C26] hover:bg-[#E3E8DF]/70'
                }`}
                style={
                  pathname?.startsWith('/kitchen')
                    ? {
                        backgroundColor: 'var(--tenant-primary, #176B52)',
                        color: 'var(--tenant-on-primary, #FFFFFF)',
                      }
                    : {}
                }
              >
                <ChefHat className="w-4 h-4" />
                <span>Kitchen KDS</span>
                {activeKitchenCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#C48A32] text-white tabular-nums">
                    {activeKitchenCount}
                  </span>
                )}
              </Link>
            )}

            {canPos && (
              <Link
                href="/pos"
                className={`flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-[10px] text-xs font-semibold whitespace-nowrap transition-all ${
                  pathname?.startsWith('/pos')
                    ? 'shadow-card'
                    : 'bg-[#EDF1EA] text-[#68736C] hover:text-[#202C26] hover:bg-[#E3E8DF]/70'
                }`}
                style={
                  pathname?.startsWith('/pos')
                    ? {
                        backgroundColor: 'var(--tenant-primary, #176B52)',
                        color: 'var(--tenant-on-primary, #FFFFFF)',
                      }
                    : {}
                }
              >
                <CreditCard className="w-4 h-4" />
                <span>Counter POS</span>
                {openBillsCount > 0 && (
                  <span
                    className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums"
                    style={{
                      backgroundColor: 'var(--tenant-accent, #176B52)',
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
                className={`flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-[10px] text-xs font-semibold whitespace-nowrap transition-all ${
                  pathname?.startsWith('/admin')
                    ? 'shadow-card'
                    : 'bg-[#EDF1EA] text-[#68736C] hover:text-[#202C26] hover:bg-[#E3E8DF]/70'
                }`}
                style={
                  pathname?.startsWith('/admin')
                    ? {
                        backgroundColor: 'var(--tenant-primary, #176B52)',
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
                onClick={() => exitSupportMode()}
                className="flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-[10px] text-xs font-semibold whitespace-nowrap bg-[#103A2D] text-white hover:bg-[#176B52] transition-all"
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
                className="hidden lg:inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-[10px] text-xs font-semibold whitespace-nowrap bg-[#EDF1EA] text-[#202C26] hover:bg-[#E6F1EB] hover:text-[#176B52] transition-all"
              >
                <span>Live Menu</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex items-center gap-1.5 px-3 min-h-[40px] rounded-[10px] text-xs font-semibold whitespace-nowrap bg-[#F9EAEA] text-[#C45454] hover:bg-[#F3DADA] transition-all"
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
