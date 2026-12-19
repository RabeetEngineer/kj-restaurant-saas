import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { getHomeRouteForRole } from '@/features/auth/types';

// Mock @supabase/ssr before importing middleware
const mockGetUser = vi.fn();
const mockMaybeSingle = vi.fn();

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: mockMaybeSingle,
          })),
        })),
      })),
    })),
  })),
}));

import { middleware } from '@/middleware';

function makeRequest(pathname: string): NextRequest {
  return new NextRequest(`https://pos.karobar-jadeed.com${pathname}`);
}

describe('RBAC Role Home Routing & Middleware Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-example';
  });

  it('maps each staff role to its exact home workspace', () => {
    expect(getHomeRouteForRole('super_admin')).toBe('/agency');
    expect(getHomeRouteForRole('owner')).toBe('/admin');
    expect(getHomeRouteForRole('cashier')).toBe('/pos');
    expect(getHomeRouteForRole('kitchen')).toBe('/kitchen');
    expect(getHomeRouteForRole(null)).toBe('/login');
  });

  it('allows public /m/[slug] storefront routes without authentication', async () => {
    const res = await middleware(makeRequest('/m/lahore-spice'));
    expect(res.status).toBe(200);
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated requests on protected routes to /login?next=...', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    for (const route of ['/pos', '/kitchen', '/admin', '/agency']) {
      const res = await middleware(makeRequest(route));
      expect(res.status).toBe(307);
      const location = res.headers.get('location');
      expect(location).toBe(`https://pos.karobar-jadeed.com/login?next=${encodeURIComponent(route)}`);
    }
  });

  it('enforces strict role-based route boundaries for cashier, kitchen, owner, and super_admin', async () => {
    // Cashier trying to access /admin -> redirected to /pos
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth-cashier' } } });
    mockMaybeSingle.mockResolvedValue({ data: { role: 'cashier', is_active: true } });

    const cashierAdmin = await middleware(makeRequest('/admin'));
    expect(cashierAdmin.status).toBe(307);
    expect(cashierAdmin.headers.get('location')).toBe('https://pos.karobar-jadeed.com/pos');

    const cashierPos = await middleware(makeRequest('/pos'));
    expect(cashierPos.status).toBe(200);

    // Kitchen trying to access /pos -> redirected to /kitchen
    mockMaybeSingle.mockResolvedValue({ data: { role: 'kitchen', is_active: true } });
    const kitchenPos = await middleware(makeRequest('/pos'));
    expect(kitchenPos.status).toBe(307);
    expect(kitchenPos.headers.get('location')).toBe('https://pos.karobar-jadeed.com/kitchen');

    // Owner trying to access /agency -> redirected to /admin; /admin & /pos allowed
    mockMaybeSingle.mockResolvedValue({ data: { role: 'owner', is_active: true } });
    const ownerAgency = await middleware(makeRequest('/agency'));
    expect(ownerAgency.status).toBe(307);
    expect(ownerAgency.headers.get('location')).toBe('https://pos.karobar-jadeed.com/admin');

    const ownerAdmin = await middleware(makeRequest('/admin'));
    expect(ownerAdmin.status).toBe(200);

    // Super admin accessing /agency -> allowed
    mockMaybeSingle.mockResolvedValue({ data: { role: 'super_admin', is_active: true } });
    const superAgency = await middleware(makeRequest('/agency'));
    expect(superAgency.status).toBe(200);
  });

  it('redirects already-authenticated staff away from /login to their home route', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth-owner' } } });
    mockMaybeSingle.mockResolvedValue({ data: { role: 'owner', is_active: true } });

    const res = await middleware(makeRequest('/login'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('https://pos.karobar-jadeed.com/admin');
  });
});

describe('Multi-Tenant RLS & Secret Hygiene Verification', () => {
  it('enforces restaurant_id isolation in Migration 004 without permissive USING (true)', () => {
    const rlsPath = path.resolve(process.cwd(), 'supabase/migrations/004_strict_tenant_rls.sql');
    const sql = fs.readFileSync(rlsPath, 'utf8');

    expect(sql).toContain('public.is_tenant_staff(restaurant_id)');
    expect(sql).toContain('restaurant_id = public.current_restaurant_id()');
    expect(sql).toContain('orders_tenant_staff_select');
    expect(sql).toContain('order_items_tenant_staff_select');
    expect(sql).toContain('order_payments_tenant_staff_select');
    expect(sql).not.toMatch(/CREATE POLICY[\s\S]*USING\s*\(\s*true\s*\)/i);
  });

  it('contains zero exposed secret keys or TODO(P6)/TODO(P7) markers in src/', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) files.push(full);
      }
    };
    walk(srcRoot);

    for (const file of files) {
      if (file.includes('__tests__')) continue;
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toContain('sb_secret_');
      expect(content).not.toContain('service_role');
      expect(content).not.toMatch(/TODO\(P[67]\)/);
    }
  });
});
