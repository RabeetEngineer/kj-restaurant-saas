'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bell,
  Building2,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { RoleGate, useStaffSession } from '@/features/auth';
import {
  FeatureFlags,
  MenuThemeId,
  STOREFRONT_THEMES,
  TenantConfig,
  useTenant,
} from '@/features/tenants';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';
import { supabase } from '@/shared/lib/supabase';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';
import {
  AgencyWorkbench,
  TenantConfirmDialog,
  TenantOnboardingModal,
  type OwnerCredentialsPayload,
} from '@/features/agency/components';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || 'KJ';
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AgencyHubView() {
  const router = useRouter();
  const { signOut, role, fullName, email } = useStaffSession();
  const isSuperAdmin = role === 'super_admin';
  const {
    tenants,
    isLoading,
    error,
    refetch,
    dataSource,
    enterSupportMode,
    exitSupportMode,
    updateTenant,
    deleteTenant,
    triggerToast,
  } = useTenant();

  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'brand' | 'account'>('brand');
  const [editingTenant, setEditingTenant] = useState<TenantConfig | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<TenantConfig | null>(null);
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'delete' | null>(null);

  const [clearOrdersTarget, setClearOrdersTarget] = useState<TenantConfig | null>(null);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [clearingOrders, setClearingOrders] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsPickerOpen, setSettingsPickerOpen] = useState(false);

  const initials = useMemo(() => getInitials(fullName, email), [fullName, email]);

  useEffect(() => {
    if (!notifOpen && !profileOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target;
      if (target instanceof Element && target.closest('[data-dropdown-root="true"]')) return;
      setNotifOpen(false);
      setProfileOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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
  }, [notifOpen, profileOpen]);

  const handleOpenAddModal = () => {
    setEditingTenant(null);
    setModalInitialTab('brand');
    setModalOpen(true);
  };

  const handleOpenEditModal = (tenant: TenantConfig, tab: 'brand' | 'account' = 'brand') => {
    setEditingTenant(tenant);
    setModalInitialTab(tab);
    setModalOpen(true);
  };

  const handleOpenSettings = () => {
    setProfileOpen(false);
    setNotifOpen(false);
    const active = selectedTenantId
      ? tenants.find((t) => t.id === selectedTenantId)
      : null;
    if (active) {
      enterSupportMode(active.id);
      router.push(`/admin?tenant=${encodeURIComponent(active.id)}&tab=settings`);
      return;
    }
    setSettingsPickerOpen(true);
  };

  const handleSignOutClick = async () => {
    setProfileOpen(false);
    setNotifOpen(false);
    try {
      await signOut();
    } finally {
      window.location.replace('/login');
    }
  };

  const handleSetMenuTheme = async (target: TenantConfig, theme: MenuThemeId) => {
    const res = await updateTenant(target.id, { menuTheme: theme, menu_theme: theme });
    if (res.ok) {
      const label = STOREFRONT_THEMES.find((o) => o.id === theme)?.name || theme;
      triggerToast('Theme Updated', `${target.name} switched to ${label}.`);
    }
  };

  const handleToggleTableQr = async (target: TenantConfig) => {
    const nextVal = !(target.enableTableQr ?? target.enable_table_qr);
    const res = await updateTenant(target.id, {
      enableTableQr: nextVal,
      enable_table_qr: nextVal,
    });
    if (res.ok) {
      triggerToast(
        nextVal ? 'Table QR Enabled' : 'Table QR Disabled',
        `${target.name} dine-in scan ordering turned ${nextVal ? 'ON' : 'OFF'}.`
      );
    }
  };

  const handleTogglePosKds = async (target: TenantConfig) => {
    const nextVal = !(target.enablePosKds ?? target.enable_pos_kds);
    const res = await updateTenant(target.id, {
      enablePosKds: nextVal,
      enable_pos_kds: nextVal,
    });
    if (res.ok) {
      triggerToast(
        nextVal ? 'POS & KDS Enabled' : 'POS & KDS Disabled',
        `${target.name} counter & kitchen modules turned ${nextVal ? 'ON' : 'OFF'}.`
      );
    }
  };

  const handleToggleFeatureFlag = async (
    target: TenantConfig,
    flag: keyof FeatureFlags,
    label: string
  ) => {
    const nextVal = !target.featureFlags[flag];
    const nextFlags: FeatureFlags = {
      ...target.featureFlags,
      [flag]: nextVal,
    };
    const res = await updateTenant(target.id, { featureFlags: nextFlags });
    if (res.ok) {
      triggerToast(
        `${label} ${nextVal ? 'Enabled' : 'Disabled'}`,
        `${target.name} feature module updated.`
      );
    }
  };

  const handleConfirmClearAllOrders = async () => {
    if (!isSuperAdmin || !clearOrdersTarget || clearConfirmText.trim() !== 'DELETE') return;
    setClearingOrders(true);
    try {
      const headers = await getAuthHeaders();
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

  const handleSaveTenant = async (
    payload: TenantConfig,
    isEdit: boolean,
    ownerCredentials?: OwnerCredentialsPayload
  ): Promise<{ ok: boolean; error?: string; ownerError?: string }> => {
    const headers = await getAuthHeaders();

    if (isEdit) {
      const res = await updateTenant(payload.id, payload);
      if (!res.ok) {
        return { ok: false, error: res.error || 'Unable to update restaurant.' };
      }

      if (ownerCredentials) {
        try {
          const ownerRes = await fetch('/api/agency/owner', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              restaurantId: payload.id,
              ...(ownerCredentials.staffUserId
                ? { staffUserId: ownerCredentials.staffUserId }
                : {}),
              fullName: ownerCredentials.fullName,
              email: ownerCredentials.email,
              ...(ownerCredentials.password ? { password: ownerCredentials.password } : {}),
            }),
          });
          const ownerJson = (await ownerRes.json().catch(() => ({}))) as {
            error?: string;
            mode?: 'created' | 'updated';
          };
          if (!ownerRes.ok) {
            const msg = ownerJson.error || 'Restaurant saved, but owner login update failed.';
            triggerToast('Owner Login Error', msg, 'error');
            return { ok: false, ownerError: msg };
          }
          triggerToast(
            ownerJson.mode === 'created' ? 'Owner Account Created' : 'Restaurant & Owner Updated',
            `${payload.name} saved (${ownerCredentials.email}).`
          );
          return { ok: true };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Network error updating owner login.';
          triggerToast('Owner Login Error', msg, 'error');
          return { ok: false, ownerError: msg };
        }
      }

      triggerToast('Restaurant Updated', `${payload.name} settings saved.`);
      return { ok: true };
    }

    if (
      !ownerCredentials ||
      !ownerCredentials.fullName ||
      !ownerCredentials.email ||
      !ownerCredentials.password
    ) {
      return {
        ok: false,
        ownerError: 'Owner Full Name, Email, and Temp Password (6+ chars) are required.',
      };
    }

    try {
      const createRes = await fetch('/api/agency/restaurants', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          restaurant: payload,
          owner: {
            fullName: ownerCredentials.fullName,
            email: ownerCredentials.email,
            password: ownerCredentials.password,
          },
        }),
      });
      const json = (await createRes.json().catch(() => ({}))) as {
        error?: string;
        restaurant?: { id?: string };
      };
      if (!createRes.ok) {
        const msg = json.error || 'Failed to onboard restaurant.';
        triggerToast('Onboarding Failed', msg, 'error');
        return { ok: false, error: msg };
      }

      if (json.restaurant?.id) {
        setSelectedTenantId(json.restaurant.id);
      }
      refetch();
      triggerToast(
        'Restaurant & Owner Onboarded',
        `${payload.name} (/m/${payload.slug}) created with Owner login ${ownerCredentials.email}.`
      );
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error creating restaurant.';
      triggerToast('Onboarding Failed', msg, 'error');
      return { ok: false, error: msg };
    }
  };

  return (
    <RoleGate allowedRoles={['super_admin']}>
      <div className="min-h-screen lg:h-screen flex bg-[#F1F3EE] dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0] lg:overflow-hidden">
        {/* ==============================================================
            1. SLIM DARK FOREST LEFT SIDEBAR RAIL (w-16)
           ============================================================== */}
        <aside
          aria-label="Agency navigation rail"
          className="hidden md:flex w-16 shrink-0 sticky top-0 h-screen flex-col items-center justify-between bg-[#0E2F24] border-r border-[#1A4234] py-3.5 z-40"
        >
          <div className="flex flex-col items-center gap-4 w-full px-2">
            <button
              type="button"
              onClick={() => exitSupportMode()}
              title="Karobar Jadeed · Agency Hub"
              aria-label="Karobar Jadeed Agency Hub"
              className="flex items-center justify-center rounded-[9px] focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/50"
            >
              <BrandLogo compact size="sm" tenantName="Karobar Jadeed" tone="dark" />
            </button>

            <nav className="flex flex-col items-center gap-1.5 w-full mt-1">
              <button
                type="button"
                onClick={() => exitSupportMode()}
                title="Agency Hub"
                aria-label="Agency Hub"
                aria-current="page"
                className="w-10 h-10 rounded-[10px] flex items-center justify-center bg-[#0F6B4E] text-[#F7EFE1] border border-[#C69749]/60 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/40"
              >
                <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={handleOpenAddModal}
                title="Add Restaurant"
                aria-label="Add Restaurant"
                className="w-10 h-10 rounded-[10px] flex items-center justify-center text-[#B8CEC4] hover:text-white hover:bg-[#0F6B4E]/45 border border-transparent transition focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/40"
              >
                <Plus className="w-[18px] h-[18px]" strokeWidth={2} />
              </button>
            </nav>
          </div>

          {/* Bottom Section: Settings + Sign Out + KJ Profile Popover */}
          <div
            data-dropdown-root="true"
            className="flex flex-col items-center gap-2 pb-1 relative"
          >
            <button
              type="button"
              onClick={handleOpenSettings}
              title="Restaurant Settings"
              aria-label="Restaurant Settings"
              className="w-10 h-10 rounded-[10px] flex items-center justify-center text-[#B8CEC4] hover:text-white hover:bg-[#0F6B4E]/45 transition focus:outline-none focus:ring-2 focus:ring-[#A7D7C5]/40"
            >
              <Settings className="w-[18px] h-[18px]" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => void handleSignOutClick()}
              title="Sign Out"
              aria-label="Sign Out"
              className="w-10 h-10 rounded-[10px] flex items-center justify-center text-[#B8CEC4] hover:text-[#FCA5A5] hover:bg-[#B94848]/25 transition focus:outline-none focus:ring-2 focus:ring-[#FCA5A5]/40"
            >
              <LogOut className="w-[18px] h-[18px]" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setProfileOpen((v) => !v);
              }}
              title={fullName || email || 'Super Admin'}
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              className="w-9 h-9 rounded-full bg-[#0F6B4E] border border-[#C69749]/70 text-white text-xs font-bold flex items-center justify-center select-none hover:ring-2 hover:ring-[#A7D7C5]/40 transition mt-0.5"
            >
              {initials}
            </button>

            {profileOpen && (
              <div
                role="menu"
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute left-14 bottom-0 w-56 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1.5 z-50"
              >
                <div className="px-3 py-2 border-b border-[#E3E8DF] dark:border-[#25372E]">
                  <p className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                    {fullName || 'Super Admin'}
                  </p>
                  <p className="text-[11px] text-[#68736C] dark:text-[#9AA89F] truncate">
                    {email || 'Agency Owner'}
                  </p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    exitSupportMode();
                  }}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52] transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Agency Hub</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleOpenSettings}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#E6F1EB] hover:text-[#176B52] transition"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Settings</span>
                </button>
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

        {/* ==============================================================
            RIGHT MAIN COLUMN: Sticky Top Header + Split-Pane Workbench
           ============================================================== */}
        <div className="flex-1 min-w-0 flex flex-col lg:h-screen">
          {/* 2. Top Header Bar (single row, sticky) */}
          <header
            data-dropdown-root="true"
            className="sticky top-0 z-30 h-16 shrink-0 bg-white dark:bg-[#14201B] border-b border-[#DCE5DE] dark:border-[#25372E] px-4 lg:px-5 flex items-center justify-between gap-3"
          >
            {/* Left: Karobar Jadeed / Agency Hub + Active Hub pill */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="md:hidden shrink-0">
                <BrandLogo compact size="sm" tenantName="Karobar Jadeed" />
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="hidden sm:inline text-sm font-semibold text-[#64736B] dark:text-[#9AA89F] truncate">
                  Karobar Jadeed
                </span>
                <span
                  aria-hidden="true"
                  className="hidden sm:inline text-[#CFDAD2] dark:text-[#2E4339]"
                >
                  /
                </span>
                <h1 className="text-sm sm:text-[15px] font-extrabold text-[#0E1F18] dark:text-[#F2F5F0] tracking-tight truncate">
                  Agency Hub
                </h1>
              </div>

              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
                  dataSource === 'supabase'
                    ? 'bg-[#E7F3EC] text-[#1B6B46] border-[#BBDDC8]'
                    : 'bg-[#FAF0DC] text-[#9A6619] border-[#EAD3AC]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    dataSource === 'supabase' ? 'bg-[#1E7A50]' : 'bg-[#C48A32]'
                  }`}
                />
                {dataSource === 'supabase' ? 'Active Hub' : 'Syncing…'}
              </span>
            </div>

            {/* Center/Right: Global Search + Bell + Theme Toggle + Add Restaurant */}
            <div className="flex items-center gap-2 shrink-0 relative">
              <div className="hidden md:block relative w-60 lg:w-72">
                <Search className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search restaurants, slug, or city..."
                  aria-label="Global restaurant search"
                  className="w-full h-9 pl-8 pr-3 rounded-[9px] bg-[#F6F8F5] dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] text-xs text-[#0E1F18] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E] focus:bg-white transition"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setNotifOpen((v) => !v);
                }}
                title="Notifications"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="w-9 h-9 rounded-[9px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#64736B] dark:text-[#9AA89F] hover:text-[#0F6B4E] hover:border-[#C5DDD1] hover:bg-[#E6F1EB] flex items-center justify-center transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30"
              >
                <Bell className="w-4 h-4" />
              </button>

              {notifOpen && (
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute right-0 top-12 w-64 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown p-3 z-50"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#E3E8DF] dark:border-[#25372E]">
                    <span className="text-xs font-bold text-[#202C26] dark:text-[#F2F5F0]">
                      Agency Notifications
                    </span>
                    <span className="text-[10.5px] font-semibold text-[#0F6B4E] tabular-nums">
                      {tenants.length} tenants
                    </span>
                  </div>
                  <p className="text-xs text-[#68736C] dark:text-[#9AA89F] py-3 text-center">
                    All systems running normally.
                  </p>
                </div>
              )}

              <ThemeToggle compact defaultTheme="light" storageKey="kj-ui-theme" />

              <button
                type="button"
                onClick={handleOpenAddModal}
                className="h-9 px-3.5 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/35"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Restaurant</span>
                <span className="sm:hidden">Add</span>
              </button>

              {/* Mobile Sign Out button */}
              <button
                type="button"
                onClick={() => void handleSignOutClick()}
                aria-label="Sign Out"
                className="md:hidden w-9 h-9 rounded-[9px] border border-[#ECCACA] bg-[#FDF6F6] text-[#B94848] flex items-center justify-center"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* 3. Main Split-Pane Workbench Area */}
          <main className="flex-1 min-h-0 flex flex-col">
            {isLoading ? (
              <div className="p-5 space-y-4">
                <SkeletonState variant="kpis" count={3} />
                <SkeletonState variant="cards" count={3} />
              </div>
            ) : error ? (
              <div className="p-5">
                <ErrorState message={error} onRetry={refetch} />
              </div>
            ) : (
              <AgencyWorkbench
                tenants={tenants}
                selectedTenantId={selectedTenantId}
                globalSearch={globalSearch}
                onSelectTenantId={setSelectedTenantId}
                onEnterSupportMode={(t) => enterSupportMode(t.id)}
                onAddNew={handleOpenAddModal}
                onEdit={handleOpenEditModal}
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
                onSetMenuTheme={handleSetMenuTheme}
                onToggleTableQr={handleToggleTableQr}
                onTogglePosKds={handleTogglePosKds}
                onToggleFeatureFlag={handleToggleFeatureFlag}
              />
            )}
          </main>
        </div>

        {/* Modals */}
        <TenantOnboardingModal
          open={modalOpen}
          editingTenant={editingTenant}
          initialTab={modalInitialTab}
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
            if (deleteTenant) {
              void deleteTenant(t.id || t.slug);
              if (selectedTenantId === t.id) {
                setSelectedTenantId(null);
              }
            }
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

        {/* Restaurant Settings Picker Modal */}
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
      </div>
    </RoleGate>
  );
}
