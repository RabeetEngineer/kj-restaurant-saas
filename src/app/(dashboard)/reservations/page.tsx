import React from 'react';
import { requireServerPageAccess } from '@/features/auth/server';
import { RoleGate } from '@/features/auth';
import { RestaurantSuspendedGate } from '@/components/ui/RestaurantSuspendedGate';
import { ReservationsView } from '@/features/reservations/ReservationsView';

export default async function ReservationsPage({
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
        <ReservationsView />
      </RestaurantSuspendedGate>
    </RoleGate>
  );
}
