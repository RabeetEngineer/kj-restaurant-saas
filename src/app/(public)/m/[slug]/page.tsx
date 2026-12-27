import React from 'react';
import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import { CustomerMenuView } from '@/features/menu/CustomerMenuView';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

interface CustomerMenuPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({
  params,
}: CustomerMenuPageProps): Promise<Metadata> {
  noStore();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const url = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/restaurants?slug=eq.${encodeURIComponent(
        params.slug
      )}&is_active=eq.true&select=name,tagline&limit=1`;
      const res = await fetch(url, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        cache: 'no-store',
      });
      if (res.ok) {
        const rows = (await res.json()) as Array<{ name?: string; tagline?: string | null }>;
        const restaurant = rows?.[0];
        if (restaurant?.name) {
          const cleanTagline = (restaurant.tagline || '').trim();
          const hasCustomTagline =
            cleanTagline.length > 0 &&
            !/^smart digital dining & pos(\s+demo)?$/i.test(cleanTagline);
          return {
            title: `${restaurant.name} — Digital Menu`,
            description: hasCustomTagline
              ? `${cleanTagline} • Order online or from your table at ${restaurant.name}.`
              : `Order online or from your table at ${restaurant.name}.`,
          };
        }
      }
    } catch {
      // Fall back to generic metadata when offline or unreachable.
    }
  }

  return {
    title: 'Digital Menu — Karobar Jadeed',
    description: 'Scan, browse, and order from your table.',
  };
}

export default function CustomerMenuPage({ params }: CustomerMenuPageProps) {
  noStore();
  return (
    <div className="min-h-screen bg-[#F1F3EE] text-[#0E1F18]">
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-3 sm:px-5 py-3 sm:py-4">
        <CustomerMenuView standalone tenantSlug={params.slug} />
      </main>
    </div>
  );
}
