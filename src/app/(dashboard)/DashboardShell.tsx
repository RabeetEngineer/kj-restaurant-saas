'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { AppShellRail } from '@/components/layout/AppShellRail';
import { TopHeaderBar, AgencyFooter } from '@/shared/components/ui';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPosV2 = pathname === '/pos' || pathname?.startsWith('/pos/');

  if (isPosV2) {
    return (
      <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
        <div className="hidden md:block shrink-0 sticky top-0 h-screen z-40">
          <Suspense
            fallback={<div className="w-[72px] h-screen bg-[#0F172A] border-e border-[#1E293B]" />}
          >
            <AppShellRail showUtilities={false} className="h-screen" />
          </Suspense>
        </div>
        <div className="flex-1 min-w-0 flex flex-col">
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </div>
    );
  }

  return (
    <>
      <TopHeaderBar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5">
        {children}
      </main>
      <AgencyFooter />
    </>
  );
}
