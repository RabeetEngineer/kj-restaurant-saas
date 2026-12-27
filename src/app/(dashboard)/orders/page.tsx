'use client';

import React from 'react';
import { RoleGate } from '@/features/auth';
import { RestaurantSuspendedGate } from '@/components/ui/RestaurantSuspendedGate';
import { OrdersBoardView } from '@/features/orders/OrdersBoardView';

export default function OrdersPage() {
  return (
    <RoleGate allowedRoles={['cashier', 'owner', 'super_admin']}>
      <RestaurantSuspendedGate>
        <OrdersBoardView />
      </RestaurantSuspendedGate>
    </RoleGate>
  );
}
