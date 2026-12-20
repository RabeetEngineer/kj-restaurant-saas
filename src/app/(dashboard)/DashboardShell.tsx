'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { PosShell, BackOfficeShell } from '@/components/layout';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPos = pathname === '/pos' || pathname?.startsWith('/pos/');

  if (isPos) {
    return (
      <PosShell>
        <Suspense fallback={null}>{children}</Suspense>
      </PosShell>
    );
  }

  return (
    <BackOfficeShell>
      <Suspense fallback={null}>{children}</Suspense>
    </BackOfficeShell>
  );
}
