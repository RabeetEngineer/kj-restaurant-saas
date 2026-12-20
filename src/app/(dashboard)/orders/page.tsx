'use client';

import React from 'react';
import { RoleGate } from '@/features/auth';
import { OrdersBoardView } from '@/features/orders/OrdersBoardView';

export default function OrdersPage() {
  return (
    <RoleGate allowedRoles={['cashier', 'kitchen', 'owner', 'super_admin']}>
      <OrdersBoardView />
    </RoleGate>
  );
}
