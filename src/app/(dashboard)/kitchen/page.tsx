import React from 'react';
import { requireServerPageAccess } from '@/features/auth/server';
import { KitchenDisplayView } from '@/features/orders/KitchenDisplayView';

export default async function KitchenDisplayPage({
  searchParams,
}: {
  searchParams?: { tenant?: string };
}) {
  await requireServerPageAccess(['kitchen', 'owner', 'super_admin'], {
    requireTenant: true,
    tenantParam: searchParams?.tenant,
  });
  return <KitchenDisplayView />;
}
