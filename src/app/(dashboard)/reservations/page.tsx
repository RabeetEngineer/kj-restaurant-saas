'use client';

import React from 'react';
import { RoleGate } from '@/features/auth';
import { ReservationsView } from '@/features/reservations/ReservationsView';

export default function ReservationsPage() {
  return (
    <RoleGate allowedRoles={['cashier', 'owner', 'super_admin']}>
      <ReservationsView />
    </RoleGate>
  );
}
