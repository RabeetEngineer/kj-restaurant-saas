'use client';

import React from 'react';
import { RoleGate } from '@/features/auth';
import { TablesFloorMapView } from '@/features/tables/TablesFloorMapView';

export default function TablesPage() {
  return (
    <RoleGate allowedRoles={['cashier', 'owner', 'super_admin']}>
      <TablesFloorMapView />
    </RoleGate>
  );
}
