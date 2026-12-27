'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, LogOut, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { RoleGate, useStaffSession } from '@/features/auth';
import { TenantConfig, useTenant } from '@/features/tenants';
import { BackOfficeShell } from '@/components/layout';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';
import { supabase } from '@/shared/lib/supabase';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';
import {
  AgencyStatsBar,
  TenantConfirmDialog,
  TenantDirectoryGrid,
  TenantOnboardingModal,
} from '@/features/agency/components';

export default function AgencySuperAdminPage() {
  const router = useRouter();
  const { signOut, role } = useStaffSession();
  const isSuperAdmin = role === 'super_admin';
  const {
    tenants,
    isLoading,
    error,
    refetch,
    dataSource,
    setTenantId,
    addTenant,
    updateTenant,
    deleteTenant,
    setMenuTheme,
    toggleTableQr,
    togglePosKds,
    toggleFeatureFlag,
    triggerToast,
  } = useTenant();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<TenantConfig | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<TenantConfig | null>(null);
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'delete' | null>(null);
  const [clearOrdersTarget, setClearOrdersTarget] = useState<TenantConfig | null>(null);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [clearingOrders, setClearingOrders] = useState(false);

  const handleConfirmClearAllOrders = async () => {
    if (!isSuperAdmin || !clearOrdersTarget || clearConfirmText.trim() !== 'DELETE') return;
    setClearingOrders(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (token) headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/admin/orders/delete', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: 'all',
          restaurantId: clearOrdersTarget.id,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        deletedCount?: number;
      };
      if (!res.ok) {
        triggerToast('Clear Orders Failed', payload.error || 'Unable to clear orders.', 'error');
        return;
      }
      const name = clearOrdersTarget.name;
      const count = payload.deletedCount ?? 0;
      setClearOrdersTarget(null);
      setClearConfirmText('');
      triggerToast('Orders Cleared', `Deleted ${count} order${count === 1 ? '' : 's'} for ${name}.`);
    } catch (err) {
      triggerToast(
        'Clear Orders Failed',
        err instanceof Error ? err.message : 'Network error clearing orders.',
        'error'
      );
    } finally {
      setClearingOrders(false);
    }
  };

  const handleSaveTenant = async (payload: TenantConfig, isEdit: boolean): Promise<boolean> => {
    if (isEdit) {
      const res = await updateTenant(payload.id, payload);
      if (res.ok) {
        triggerToast('Restaurant Updated', `${payload.name} settings saved.`);
        return true;
      }
      return false;
    }
    const res = await addTenant(payload);
    if (res.ok) {
      triggerToast('Restaurant Onboarded', `${payload.name} (/m/${payload.slug}) created.`);
      return true;
    }
    return false;
  };

  return (
    <RoleGate allowedRoles={['super_admin']}>
      <BackOfficeShell slimOnly>
        <div className="space-y-4 max-w-[1440px] mx-auto">
          {/* Top Agency Banner Card — sleek compact Jade Heritage header */}
          <div className="relative h-24 sm:h-[108px] rounded-[16px] overflow-hidden border border-[#CFDAD2] shadow-card bg-gradient-to-r from-[#0B231B] via-[#0E2F24] to-[#0F6B4E]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/agency-banner-pk.webp"
              alt="Karobar Jadeed multi-branch hospitality banner"
              width={1280}
              height={320}
              decoding="async"
              fetchPriority="high"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0B231B]/95 via-[#0E2F24]/78 to-[#0E2F24]/25"
            />

            <div className="relative z-10 h-full px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-[-0.02em] leading-none drop-shadow-sm">
                    Agency Hub
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#F7EFE1] text-[#8F6523] border border-[#C69749]/60">
                    <ShieldCheck className="w-3 h-3 text-[#C69749]" />
                    Super Admin
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                      dataSource === 'supabase'
                        ? 'bg-[#E4F2EB] text-[#1E7A50] border-[#B8D4C6]'
                        : 'bg-[#FAF0DC] text-[#B87D28] border-[#E7CFA2]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        dataSource === 'supabase' ? 'bg-[#1E7A50]' : 'bg-[#B87D28]'
                      }`}
                    />
                    {dataSource === 'supabase' ? 'Live Sync' : 'Connecting…'}
                  </span>
                </div>
                <p className="text-xs text-[#DCEAE3] font-medium truncate">
                  Manage restaurant tenants, themes, modules, and live operations.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTenant(null);
                    setModalOpen(true);
                  }}
                  className="h-9 px-3.5 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] border border-[#248A6A] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Restaurant</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void signOut().then(() => {
                      window.location.replace('/login');
                    });
                  }}
                  aria-label="Sign out"
                  className="h-9 px-3 rounded-[10px] border border-white/25 bg-[#0B231B]/65 backdrop-blur-sm text-white hover:bg-[#B94848] hover:border-[#B94848] text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-5">
              <SkeletonState variant="kpis" count={3} />
              <SkeletonState variant="cards" count={3} />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={refetch} />
          ) : (
            <>
              <AgencyStatsBar tenants={tenants} />
              <TenantDirectoryGrid
                tenants={tenants}
                onSelectTenant={(t) => setTenantId(t.id)}
                onEdit={(t) => {
                  setEditingTenant(t);
                  setModalOpen(true);
                }}
                onRequestSuspendToggle={(t) => {
                  setConfirmTarget(t);
                  setConfirmAction('suspend');
                }}
                onRequestDelete={(t) => {
                  setConfirmTarget(t);
                  setConfirmAction('delete');
                }}
                onRequestClearOrders={
                  isSuperAdmin
                    ? (t) => {
                        setClearOrdersTarget(t);
                        setClearConfirmText('');
                      }
                    : undefined
                }
                onSetMenuTheme={setMenuTheme}
                onToggleTableQr={toggleTableQr}
                onTogglePosKds={togglePosKds}
                onToggleFeatureFlag={toggleFeatureFlag}
              />
            </>
          )}
        </div>

        <TenantOnboardingModal
          open={modalOpen}
          editingTenant={editingTenant}
          existingSlugs={tenants.map((t) => t.slug)}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveTenant}
        />

        <TenantConfirmDialog
          target={confirmTarget}
          action={confirmAction}
          onClose={() => {
            setConfirmTarget(null);
            setConfirmAction(null);
          }}
          onConfirmSuspend={async (t) => {
            const res = await updateTenant(t.id || t.slug, { isActive: !t.isActive });
            if (res.ok) {
              triggerToast(
                t.isActive ? 'Restaurant Suspended' : 'Restaurant Reactivated',
                `${t.name} status updated.`
              );
            }
          }}
          onConfirmDelete={(t) => {
            if (deleteTenant) void deleteTenant(t.id || t.slug);
          }}
        />

        {isSuperAdmin && (
          <ModalPortal
            open={Boolean(clearOrdersTarget)}
            onClose={() => {
              if (!clearingOrders) {
                setClearOrdersTarget(null);
                setClearConfirmText('');
              }
            }}
            ariaLabel="Clear All Restaurant Orders"
            align="center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-[#14201B] rounded-[20px] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] overflow-hidden my-auto"
            >
              <div className="px-5 py-4 bg-gradient-to-b from-[#FBEAEA] to-white dark:from-[#2B1919] dark:to-[#14201B] border-b border-[#F0D3D3] dark:border-[#4B2A2A] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[#F9EAEA] border border-[#ECCACA] text-[#B94848] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-bold text-[#14231C] dark:text-[#F2F5F0]">
                      Clear All Orders
                    </h3>
                    <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F]">
                      {clearOrdersTarget?.name} — permanent reset
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={clearingOrders}
                  onClick={() => {
                    setClearOrdersTarget(null);
                    setClearConfirmText('');
                  }}
                  aria-label="Close clear orders dialog"
                  className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] text-[#64736B] hover:text-[#14231C] flex items-center justify-center transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 py-4 space-y-4">
                <p className="text-xs text-[#3D4E45] dark:text-[#C5D1C9] leading-relaxed">
                  This will permanently delete <strong>all orders</strong>, order items, and payment
                  records for <strong>{clearOrdersTarget?.name}</strong>. This cannot be undone.
                </p>

                <div>
                  <label
                    htmlFor="clear-orders-confirm"
                    className="block text-xs font-semibold text-[#14231C] dark:text-[#F2F5F0] mb-1.5"
                  >
                    Type <span className="font-mono text-[#B94848]">DELETE</span> to confirm:
                  </label>
                  <input
                    id="clear-orders-confirm"
                    type="text"
                    value={clearConfirmText}
                    onChange={(e) => setClearConfirmText(e.target.value)}
                    placeholder="DELETE"
                    className="w-full h-10 px-3 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-[#FAFBF9] dark:bg-[#0D1512] text-xs font-mono text-[#14231C] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#B94848]/20 focus:border-[#B94848]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={clearingOrders}
                    onClick={() => {
                      setClearOrdersTarget(null);
                      setClearConfirmText('');
                    }}
                    className="h-9 px-4 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#14231C] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={clearingOrders || clearConfirmText.trim() !== 'DELETE'}
                    onClick={() => void handleConfirmClearAllOrders()}
                    className="h-9 px-4 rounded-[10px] bg-[#B94848] hover:bg-[#9B3B3B] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {clearingOrders ? 'Clearing…' : 'Clear All Orders'}
                  </button>
                </div>
              </div>
            </div>
          </ModalPortal>
        )}
      </BackOfficeShell>
    </RoleGate>
  );
}
