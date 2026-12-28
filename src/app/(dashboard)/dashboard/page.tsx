import React from 'react';
import { requireServerPageAccess } from '@/features/auth/server';
import { DashboardOverviewView } from '@/features/admin/DashboardOverviewView';

export default async function DashboardOverviewPage({
  searchParams,
}: {
  searchParams?: { tenant?: string };
}) {
  await requireServerPageAccess(['owner', 'super_admin'], {
    requireTenant: true,
    tenantParam: searchParams?.tenant,
  });
  return <DashboardOverviewView />;
}
