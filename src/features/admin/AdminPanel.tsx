'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { resolveAdminTab, type AdminSectionTab } from '@/components/layout/AdminTopTabs';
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

export function AdminPanel({ onTestScan }: AdminPanelProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab: AdminSectionTab = resolveAdminTab(searchParams?.get('tab'));

  const handleNavigateTab = (nextTab: AdminSectionTab) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    if (nextTab === 'overview') {
      params.delete('tab');
    } else {
      params.set('tab', nextTab);
    }
    const qs = params.toString();
    router.replace(qs ? `/admin?${qs}` : '/admin', { scroll: false });
  };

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
    updateCategory,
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
      <div className="space-y-3.5">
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
    <div className="space-y-3.5">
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
          onNavigateTab={handleNavigateTab}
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
          onUpdateCategory={updateCategory}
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
