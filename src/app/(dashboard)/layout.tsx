import React from 'react';
import { TopHeaderBar, AgencyFooter } from '@/shared/components/ui';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
