import React from 'react';
import { requireServerPageAccess } from '@/features/auth/server';
import { RoleGate } from '@/features/auth';
import { RestaurantSuspendedGate } from '@/components/ui/RestaurantSuspendedGate';
import { TablesFloorMapView } from '@/features/tables/TablesFloorMapView';

export default async function TablesPage({
  searchParams,
}: {
  searchParams?: { tenant?: string };
}) {
  await requireServerPageAccess(['cashier', 'owner', 'super_admin'], {
    requireTenant: true,
    tenantParam: searchParams?.tenant,
  });
  return (
    <RoleGate allowedRoles={['cashier', 'owner', 'super_admin']}>
      <RestaurantSuspendedGate>
        <TablesFloorMapView />
      </RestaurantSuspendedGate>
    </RoleGate>
  );
}
