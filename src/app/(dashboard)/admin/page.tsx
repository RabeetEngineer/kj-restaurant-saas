import React from 'react';
import { requireServerPageAccess } from '@/features/auth/server';
import { OwnerAdminView } from '@/features/admin/OwnerAdminView';

export default async function OwnerAdminPage({
  searchParams,
}: {
  searchParams?: { tenant?: string };
}) {
  await requireServerPageAccess(['owner', 'super_admin'], {
    requireTenant: true,
    tenantParam: searchParams?.tenant,
  });
  return <OwnerAdminView />;
}
