'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  BarChart3,
  QrCode,
  Settings,
  Users,
  Utensils,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useMenu } from '@/features/menu';
import { useOrders } from '@/features/orders';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';
import {
  AdminDashboardView,
  MenuCatalogManager,
  StaffManagerCard,
  StorefrontSettingsCard,
  TableManagerCard,
} from './components';

interface AdminPanelProps {
  onTestScan: (table: string) => void;
}

type AdminTab = 'overview' | 'menu' | 'tables' | 'staff' | 'settings';

const ADMIN_TABS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Overview & Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'menu', label: 'Menu & Categories', icon: <Utensils className="w-4 h-4" /> },
  { id: 'tables', label: 'Tables & QR Standees', icon: <QrCode className="w-4 h-4" /> },
  { id: 'staff', label: 'Staff & Roles', icon: <Users className="w-4 h-4" /> },
  { id: 'settings', label: 'Import / Export & Settings', icon: <Settings className="w-4 h-4" /> },
];

export function AdminPanel({ onTestScan }: AdminPanelProps) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  useEffect(() => {
    const tabParam = searchParams?.get('tab');
    if (
      tabParam === 'menu' ||
      tabParam === 'tables' ||
      tabParam === 'staff' ||
      tabParam === 'settings'
    ) {
      setActiveTab(tabParam);
    } else if (tabParam === 'analytics' || tabParam === 'overview') {
      setActiveTab('overview');
    }
  }, [searchParams]);

  const {
    tenant,
    isLoading: tenantLoading,
    error: tenantError,
    refetch: refetchTenants,
    getItemPrice,
    formatMoney,
    setMenuTheme,
    toggleTableQr,
    togglePosKds,
    updateTenant,
    triggerToast,
  } = useTenant();
  const {
    menu,
    categories,
    categoryRecords,
    tableRecords,
    isLoading: menuLoading,
    error: menuError,
    refetch: refetchMenu,
    toggleMenuAvailability,
    setAllAvailability,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    addCategory,
    deleteCategory,
    addTable,
    deleteTable,
    uploadMenuImage,
  } = useMenu();
  const {
    orders,
    isLoading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders,
  } = useOrders();

  if (tenantLoading || menuLoading || ordersLoading) {
    return (
      <div className="space-y-5">
        <SkeletonState variant="kpis" count={4} />
        <SkeletonState variant="list" count={4} />
      </div>
    );
  }

  if (tenantError || menuError || ordersError) {
    return (
      <ErrorState
        message={tenantError || menuError || ordersError || 'Failed to load Owner Admin.'}
        onRetry={() => {
          refetchTenants();
          refetchMenu();
          refetchOrders();
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* 5-Tab Owner Portal Navigation */}
      <div className="bg-white dark:bg-[#111A2E] rounded-xl p-1.5 border border-[#E5E7EB] dark:border-[#1E293B] shadow-card">
        <div
          role="tablist"
          aria-label="Owner Admin sections"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          {ADMIN_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 h-9 rounded-lg text-xs font-semibold whitespace-nowrap border transition ${
                  active
                    ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#0D6EFD]'
                    : 'border-transparent text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'overview' && (
        <AdminDashboardView
          tenant={tenant}
          menu={menu}
          orders={orders}
          getItemPrice={getItemPrice}
          formatMoney={formatMoney}
          onSync={() => {
            refetchTenants();
            refetchMenu();
            refetchOrders();
            triggerToast('Synced', 'Dashboard metrics refreshed.');
          }}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'menu' && (
        <MenuCatalogManager
          tenant={tenant}
          menu={menu}
          categories={categories}
          categoryRecords={categoryRecords}
          getItemPrice={getItemPrice}
          formatMoney={formatMoney}
          onToggleAvailability={toggleMenuAvailability}
          onSetAllAvailability={setAllAvailability}
          onAddMenuItem={addMenuItem}
          onUpdateMenuItem={updateMenuItem}
          onDeleteMenuItem={deleteMenuItem}
          onAddCategory={addCategory}
          onDeleteCategory={deleteCategory}
          onUploadImage={uploadMenuImage}
        />
      )}

      {activeTab === 'tables' && (
        <TableManagerCard
          tableRecords={tableRecords}
          onTestScan={onTestScan}
          onAddTable={addTable}
          onDeleteTable={deleteTable}
        />
      )}

      {activeTab === 'staff' && <StaffManagerCard />}

      {activeTab === 'settings' && (
        <StorefrontSettingsCard
          tenant={tenant}
          menu={menu}
          getItemPrice={getItemPrice}
          onSetMenuTheme={setMenuTheme}
          onToggleTableQr={toggleTableQr}
          onTogglePosKds={togglePosKds}
          onUpdateTenant={updateTenant}
          onTriggerToast={triggerToast}
        />
      )}
    </div>
  );
}
