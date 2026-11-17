import React from 'react';
import type { Metadata } from 'next';
import { CustomerMenuView } from '@/features/menu/CustomerMenuView';
import { TENANTS } from '@/features/tenants/constants';

interface CustomerMenuPageProps {
  params: {
    slug: string;
  };
}

export function generateStaticParams() {
  return [
    ...TENANTS.map((t) => ({ slug: t.slug })),
    { slug: 'karobar-bistro' },
  ];
}

export function generateMetadata({ params }: CustomerMenuPageProps): Metadata {
  const tenant = TENANTS.find((t) => t.slug === params.slug);
  return {
    title: tenant ? `${tenant.name} — Digital Menu` : 'Digital Menu',
    description: tenant
      ? `${tenant.tagline} • Order from your table at ${tenant.name}.`
      : undefined,
  };
}

export default function CustomerMenuPage({ params }: CustomerMenuPageProps) {
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5">
      <CustomerMenuView standalone tenantSlug={params.slug} />
    </main>
  );
}
