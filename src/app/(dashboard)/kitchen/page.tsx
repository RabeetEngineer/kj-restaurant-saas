'use client';

import React from 'react';
import { RoleGate } from '@/features/auth';
import { RestaurantSuspendedGate } from '@/components/ui/RestaurantSuspendedGate';
import { KitchenDisplay } from '@/features/orders/KitchenDisplay';
import { useTenant } from '@/features/tenants';
import { EmptyState } from '@/shared/components/ui/states';
import { ChefHat } from 'lucide-react';

export default function KitchenDisplayPage() {
  const { tenant } = useTenant();
  const posKdsEnabled = Boolean(tenant.enablePosKds ?? tenant.enable_pos_kds);

  return (
    <RoleGate allowedRoles={['kitchen', 'owner', 'super_admin']}>
      <RestaurantSuspendedGate>
        {!posKdsEnabled && tenant.id ? (
          <EmptyState
            icon={<ChefHat className="w-6 h-6" />}
            title="Kitchen Display (KDS) Disabled"
            description="This restaurant is currently configured for Online Ordering Website Only. Enable Complete Restaurant OS in Owner Admin or Agency Hub to use KDS."
          />
        ) : (
          <KitchenDisplay />
        )}
      </RestaurantSuspendedGate>
    </RoleGate>
  );
}
