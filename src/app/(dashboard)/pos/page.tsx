'use client';

import React from 'react';
import { RoleGate } from '@/features/auth';
import { RestaurantSuspendedGate } from '@/components/ui/RestaurantSuspendedGate';
import { PosTerminal } from '@/features/pos-billing/PosTerminal';
import { useTenant } from '@/features/tenants';
import { EmptyState } from '@/shared/components/ui/states';
import { CreditCard } from 'lucide-react';

export default function CounterPosPage() {
  const { tenant } = useTenant();
  const posKdsEnabled = Boolean(tenant.enablePosKds ?? tenant.enable_pos_kds);

  return (
    <RoleGate allowedRoles={['cashier', 'owner', 'super_admin']}>
      <RestaurantSuspendedGate>
        {!posKdsEnabled && tenant.id ? (
          <EmptyState
            icon={<CreditCard className="w-6 h-6" />}
            title="Counter POS Module Disabled"
            description="This restaurant is currently configured for Online Ordering Website Only. Enable Complete Restaurant OS in Owner Admin or Agency Hub to use POS."
          />
        ) : (
          <PosTerminal />
        )}
      </RestaurantSuspendedGate>
    </RoleGate>
  );
}
