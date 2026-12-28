import React from 'react';
import { requireServerPageAccess } from '@/features/auth/server';
import { AgencyHubView } from '@/features/agency/AgencyHubView';

export default async function AgencySuperAdminPage() {
  await requireServerPageAccess(['super_admin']);
  return <AgencyHubView />;
}
