'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Database, LogOut, Plus, ShieldCheck } from 'lucide-react';
import { RoleGate, useStaffSession } from '@/features/auth';
import { TenantConfig, useTenant } from '@/features/tenants';
import { AgencyFooter } from '@/shared/components/ui';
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
      <div className="min-h-screen flex flex-col bg-[#F4F8FB]">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0B2559] text-white font-extrabold flex items-center justify-center shadow-sm">
                KJ
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Karobar Jadeed Agency Hub
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-900 text-white">
                    <ShieldCheck className="w-3 h-3" /> Super Admin
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      dataSource === 'supabase'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    <Database className="w-3 h-3" />
                    {dataSource === 'supabase' ? 'Supabase Connected' : 'Connecting…'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Multi-tenant provisioning, theme controls &amp; commercial packages
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingTenant(null);
                  setModalOpen(true);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#059669] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Onboard Client Restaurant</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void signOut().then(() => router.push('/login'));
                }}
                aria-label="Sign out"
                className="min-h-[44px] px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-rose-100 transition"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 space-y-6">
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
        </main>

        <AgencyFooter />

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
      </div>
    </RoleGate>
  );
}
