'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { RoleGate } from '@/features/auth';
import { RestaurantSuspendedGate } from '@/components/ui/RestaurantSuspendedGate';
import { AdminPanel } from '@/features/admin/AdminPanel';
import { useTenant } from '@/features/tenants';

export default function OwnerAdminPage() {
  const router = useRouter();
  const { tenant } = useTenant();

  const handleTestScan = (table: string) => {
    if (!tenant.slug) return;
    router.push(`/m/${encodeURIComponent(tenant.slug)}?table=${encodeURIComponent(table)}`);
  };

  return (
    <RoleGate allowedRoles={['owner', 'super_admin']}>
      <RestaurantSuspendedGate>
        <AdminPanel onTestScan={handleTestScan} />
      </RestaurantSuspendedGate>
    </RoleGate>
  );
}
