'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Database, LogOut, Plus, ShieldCheck } from 'lucide-react';
import { RoleGate, useStaffSession } from '@/features/auth';
import { TenantConfig, useTenant } from '@/features/tenants';
import { BackOfficeShell } from '@/components/layout';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';
import {
  AgencyStatsBar,
  TenantConfirmDialog,
  TenantDirectoryGrid,
  TenantOnboardingModal,
} from '@/features/agency/components';

export default function AgencySuperAdminPage() {
  const router = useRouter();
  const { signOut } = useStaffSession();
  const {
    tenants,
    isLoading,
    error,
    refetch,
    dataSource,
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

  const handleSaveTenant = (payload: TenantConfig, isEdit: boolean) => {
    if (isEdit) {
      updateTenant(payload.id, payload);
      triggerToast('Restaurant Updated', `${payload.name} settings saved.`);
    } else {
      addTenant(payload);
      triggerToast('Restaurant Onboarded', `${payload.name} (/m/${payload.slug}) created.`);
    }
  };

  return (
    <RoleGate allowedRoles={['super_admin']}>
      <BackOfficeShell>
        <div className="space-y-5">
          {/* Page Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] font-bold text-[#111827] dark:text-white tracking-[-0.01em]">
                Agency Hub
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#0D6EFD] border border-[#BFDBFE]">
                <ShieldCheck className="w-3 h-3" />
                Super Admin
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  dataSource === 'supabase'
                    ? 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]'
                    : 'bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]'
                }`}
              >
                <Database className="w-3 h-3" />
                {dataSource === 'supabase' ? 'Supabase Connected' : 'Connecting…'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingTenant(null);
                  setModalOpen(true);
                }}
                className="h-9 px-4 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-card transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add Restaurant</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void signOut().then(() => router.push('/login'));
                }}
                aria-label="Sign out"
                className="h-9 px-3 rounded-lg border border-[#FEE2E2] text-[#DC2626] bg-white hover:bg-[#FEF2F2] text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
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
          onConfirmSuspend={(t) => {
            updateTenant(t.id || t.slug, { isActive: !t.isActive });
            triggerToast(
              t.isActive ? 'Restaurant Suspended' : 'Restaurant Reactivated',
              `${t.name} status updated.`
            );
          }}
          onConfirmDelete={(t) => {
            if (deleteTenant) void deleteTenant(t.id || t.slug);
          }}
        />
      </BackOfficeShell>
    </RoleGate>
  );
}
