'use client';

import React, { useState } from 'react';
import { useTenant } from '@/features/tenants';
import { useOrders } from '@/features/orders';
import { KitchenDisplay } from '@/features/orders/KitchenDisplay';
import { PosTerminal } from '@/features/pos-billing/PosTerminal';
import { AdminPanel } from '@/features/admin/AdminPanel';
import { CustomerMenuView } from '@/features/menu/CustomerMenuView';
import { TopHeaderBar, ActiveModuleTab } from './TopHeaderBar';
import { AgencyFooter } from './AgencyFooter';

interface UnifiedRestaurantSaaSProps {
  initialTab?: ActiveModuleTab;
  initialTenantSlug?: string;
  initialTable?: string;
}

/** Staff shell: module tabs (QR Menu, KDS, POS, Owner Admin) over shared live state. */
export function UnifiedRestaurantSaaS({
  initialTab = 'customer',
  initialTenantSlug,
  initialTable,
}: UnifiedRestaurantSaaSProps) {
  const [activeTab, setActiveTab] = useState<ActiveModuleTab>(initialTab);
  const { triggerToast } = useTenant();
  const { setSelectedTable } = useOrders();

  const handleTestScan = (table: string) => {
    setSelectedTable(table);
    setActiveTab('customer');
    triggerToast(`Simulated ${table} QR Scan!`, `Opened Customer Digital Menu pre-set for ${table}.`);
  };

  return (
    <>
      <TopHeaderBar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5">
        {activeTab === 'customer' && (
          <CustomerMenuView tenantSlug={initialTenantSlug} initialTable={initialTable} />
        )}
        {activeTab === 'kitchen' && <KitchenDisplay />}
        {activeTab === 'pos' && <PosTerminal />}
        {activeTab === 'admin' && <AdminPanel onTestScan={handleTestScan} />}
      </main>

      <AgencyFooter />
    </>
  );
}
