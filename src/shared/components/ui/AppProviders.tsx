'use client';

import React from 'react';
import { TenantProvider } from '@/features/tenants';
import { MenuProvider } from '@/features/menu';
import { OrdersProvider } from '@/features/orders';
import { ToastBanner } from './ToastBanner';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <TenantProvider>
      <MenuProvider>
        <OrdersProvider>
          <ToastBanner />
          {children}
        </OrdersProvider>
      </MenuProvider>
    </TenantProvider>
  );
}
