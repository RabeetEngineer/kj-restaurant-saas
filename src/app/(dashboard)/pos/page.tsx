import React from 'react';
import { requireServerPageAccess } from '@/features/auth/server';
import { CounterPosView } from '@/features/pos-billing/CounterPosView';

export default async function CounterPosPage({
  searchParams,
}: {
  searchParams?: { tenant?: string };
}) {
  await requireServerPageAccess(['cashier', 'owner', 'super_admin'], {
    requireTenant: true,
    tenantParam: searchParams?.tenant,
  });
  return <CounterPosView />;
}
