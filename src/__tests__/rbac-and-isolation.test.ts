import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { getHomeRouteForRole } from '@/features/auth/types';
import {
  resolveAuthorizedTenant,
  SUPPORT_TENANT_COOKIE,
} from '@/features/auth/rbac';
import { calculatePosBillSummary } from '@/features/pos-billing/utils';
import { getBrandMonogram } from '@/components/ui/BrandLogo';
import type { Order, OrderItem } from '@/features/orders';

const TENANT_HQ_ID = '11111111-1111-4111-8111-111111111111';
const TENANT_TIKKA_ID = '22222222-2222-4222-8222-222222222222';
const STAFF_HQ_ID = '33333333-3333-4333-8333-333333333333';
const STAFF_SUPER_ADMIN_ID = '44444444-4444-4444-8444-444444444444';

const mockGetUser = vi.fn();
const mockStaffMaybeSingle = vi.fn();
const mockAdminTableResponses: Record<string, unknown> = {};

function makeQueryBuilder(table: string) {
  const filters: Record<string, unknown> = {};
  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    eq: vi.fn((col: string, val: unknown) => {
      filters[col] = val;
      return builder;
    }),
    neq: vi.fn((col: string, val: unknown) => {
      filters[`neq:${col}`] = val;
      return builder;
    }),
    order: vi.fn(async () => {
      if (table === 'staff_users') {
        const rows = (mockAdminTableResponses['staff_users:list'] as Array<{ role?: string }>) ?? [];
        const neqRole = filters['neq:role'];
        const filtered = neqRole
          ? rows.filter((r) => r.role !== neqRole)
          : rows;
        return { data: filtered, error: null };
      }
      return { data: [], error: null };
    }),
    insert: vi.fn(() => builder),
    update: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    single: vi.fn(async () => ({
      data: mockAdminTableResponses[`${table}:single`] ?? null,
      error: null,
    })),
    maybeSingle: vi.fn(async () => {
      if (table === 'staff_users') {
        if (filters.id === STAFF_HQ_ID) {
          return {
            data: {
              id: STAFF_HQ_ID,
              restaurant_id: TENANT_HQ_ID,
              role: 'owner',
            },
            error: null,
          };
        }
        if (filters.id === STAFF_SUPER_ADMIN_ID) {
          return {
            data: {
              id: STAFF_SUPER_ADMIN_ID,
              restaurant_id: TENANT_TIKKA_ID,
              role: 'super_admin',
            },
            error: null,
          };
        }
        return mockStaffMaybeSingle();
      }
      if (table === 'restaurants') {
        return {
          data:
            mockAdminTableResponses[`restaurants:${String(filters.id)}`] ??
            { feature_flags: { saved_customers: [] } },
          error: null,
        };
      }
      return { data: null, error: null };
    }),
  };
  return builder;
}

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
    },
    from: vi.fn((table: string) => makeQueryBuilder(table)),
  })),
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
      admin: {
        createUser: vi.fn(),
        deleteUser: vi.fn(),
        updateUserById: vi.fn(),
      },
    },
    from: vi.fn((table: string) => makeQueryBuilder(table)),
  })),
}));

import { middleware } from '@/middleware';
import {
  GET as agencyRestaurantsGET,
  POST as agencyRestaurantsPOST,
} from '@/app/api/agency/restaurants/route';
import {
  GET as agencyOwnerGET,
  POST as agencyOwnerPOST,
} from '@/app/api/agency/owner/route';
import {
  GET as staffGET,
  POST as staffPOST,
  PATCH as staffPATCH,
} from '@/app/api/staff/route';
import {
  GET as posCustomersGET,
  POST as posCustomersPOST,
} from '@/app/api/pos/customers/route';
import { POST as deleteOrdersPOST } from '@/app/api/admin/orders/delete/route';

function makeRequest(
  pathname: string,
  options?: {
    method?: string;
    cookie?: Record<string, string>;
    body?: Record<string, unknown>;
    headers?: Record<string, string>;
  }
): NextRequest {
  const initHeaders = new Headers(options?.headers);
  if (options?.cookie) {
    const cookieStr = Object.entries(options.cookie)
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join('; ');
    initHeaders.set('cookie', cookieStr);
  }
  if (options?.body) {
    initHeaders.set('content-type', 'application/json');
  }
  return new NextRequest(`https://pos.karobar-jadeed.com${pathname}`, {
    method: options?.method ?? (options?.body ? 'POST' : 'GET'),
    headers: initHeaders,
    ...(options?.body ? { body: JSON.stringify(options.body) } : {}),
  });
}

describe('RBAC Role Home Routing & Middleware Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-example';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'admin-key-example';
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

  it('redirects unauthenticated requests on protected pages to /login?next=...', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    for (const route of [
      '/agency',
      '/admin',
      '/pos',
      '/orders',
      '/kitchen',
      '/tables',
      '/reservations',
    ]) {
      const res = await middleware(makeRequest(route));
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe(
        `https://pos.karobar-jadeed.com/login?next=${encodeURIComponent(route)}`
      );
    }
  });

  it('returns 401 JSON for unauthenticated requests to protected API routes', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const endpoints = [
      '/api/agency/restaurants',
      '/api/agency/owner',
      '/api/staff',
      '/api/pos/customers',
      '/api/admin/orders/delete',
    ];
    for (const ep of endpoints) {
      const res = await middleware(makeRequest(ep));
      expect(res.status).toBe(401);
      const json = (await res.json()) as { error?: string };
      expect(json.error).toMatch(/unauthorized/i);
    }

    expect((await agencyRestaurantsGET(makeRequest('/api/agency/restaurants'))).status).toBe(401);
    expect((await agencyOwnerGET(makeRequest(`/api/agency/owner?restaurantId=${TENANT_TIKKA_ID}`))).status).toBe(401);
    expect((await staffGET(makeRequest(`/api/staff?restaurantId=${TENANT_TIKKA_ID}`))).status).toBe(401);
    expect((await posCustomersGET(makeRequest(`/api/pos/customers?restaurantId=${TENANT_TIKKA_ID}`))).status).toBe(401);
    expect((await deleteOrdersPOST(makeRequest('/api/admin/orders/delete', { body: {} }))).status).toBe(401);
  });

  it('enforces explicit Agency Support Mode for super_admin (no silent fallback to HQ)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth-super' } } });
    mockStaffMaybeSingle.mockResolvedValue({
      data: {
        id: 'staff-super',
        auth_user_id: 'auth-super',
        role: 'super_admin',
        restaurant_id: TENANT_HQ_ID,
        is_active: true,
      },
    });

    // /agency allowed directly
    expect((await middleware(makeRequest('/agency'))).status).toBe(200);

    // Direct tenant routes WITHOUT support cookie or ?tenant= redirect back to /agency
    for (const route of ['/admin', '/pos', '/orders', '/kitchen', '/tables', '/reservations']) {
      const res = await middleware(makeRequest(route));
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('https://pos.karobar-jadeed.com/agency');
    }

    // Opening with ?tenant=<id> enters support mode & persists cookie
    const enterRes = await middleware(makeRequest(`/pos?tenant=${TENANT_TIKKA_ID}`));
    expect(enterRes.status).toBe(200);
    expect(enterRes.cookies.get(SUPPORT_TENANT_COOKIE)?.value).toBe(TENANT_TIKKA_ID);

    // Subsequent navigation across tenant routes WITH cookie (no query param) stays allowed
    for (const route of ['/admin', '/pos', '/orders', '/kitchen', '/tables', '/reservations']) {
      const res = await middleware(
        makeRequest(route, { cookie: { [SUPPORT_TENANT_COOKIE]: TENANT_TIKKA_ID } })
      );
      expect(res.status).toBe(200);
    }
  });

  it('enforces strict boundaries for owner, blocks /agency & /api/agency/*, and scrubs ?tenant=', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth-owner-b' } } });
    mockStaffMaybeSingle.mockResolvedValue({
      data: {
        id: 'staff-owner-b',
        auth_user_id: 'auth-owner-b',
        role: 'owner',
        restaurant_id: TENANT_TIKKA_ID,
        is_active: true,
      },
    });

    for (const allowed of ['/admin', '/pos', '/orders', '/kitchen', '/tables', '/reservations']) {
      expect((await middleware(makeRequest(allowed))).status).toBe(200);
    }

    const ownerAgency = await middleware(makeRequest('/agency'));
    expect(ownerAgency.status).toBe(307);
    expect(ownerAgency.headers.get('location')).toBe('https://pos.karobar-jadeed.com/admin');

    // Attempt to override tenant via query param -> scrubbed and cookie cleared
    const spoofRes = await middleware(
      makeRequest(`/pos?tenant=${TENANT_HQ_ID}`, {
        cookie: { [SUPPORT_TENANT_COOKIE]: TENANT_HQ_ID },
      })
    );
    expect(spoofRes.status).toBe(307);
    expect(spoofRes.headers.get('location')).toBe('https://pos.karobar-jadeed.com/pos');
    expect(spoofRes.cookies.get(SUPPORT_TENANT_COOKIE)?.value).toBe('');

    // API blocks on /api/agency/* and order delete
    expect((await middleware(makeRequest('/api/agency/restaurants'))).status).toBe(403);
    expect((await middleware(makeRequest('/api/agency/owner'))).status).toBe(403);
    expect((await agencyRestaurantsGET(makeRequest('/api/agency/restaurants'))).status).toBe(403);
    expect((await agencyRestaurantsPOST(makeRequest('/api/agency/restaurants', { body: {} }))).status).toBe(403);
    expect((await agencyOwnerGET(makeRequest(`/api/agency/owner?restaurantId=${TENANT_TIKKA_ID}`))).status).toBe(403);
    expect((await agencyOwnerPOST(makeRequest('/api/agency/owner', { body: {} }))).status).toBe(403);
    expect((await deleteOrdersPOST(makeRequest('/api/admin/orders/delete', { body: {} }))).status).toBe(403);

    // Owner cannot assign super_admin role
    const escalateRes = await staffPOST(
      makeRequest('/api/staff', {
        body: {
          fullName: 'Sneaky Admin',
          email: 'sneaky@example.com',
          password: 'password123',
          role: 'super_admin',
          restaurantId: TENANT_TIKKA_ID,
        },
      })
    );
    expect(escalateRes.status).toBe(403);
  });

  it('enforces strict boundaries for cashier (allows /pos, /orders, /tables, /reservations; blocks /agency, /admin, /kitchen)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth-cashier' } } });
    mockStaffMaybeSingle.mockResolvedValue({
      data: {
        id: 'staff-cashier',
        auth_user_id: 'auth-cashier',
        role: 'cashier',
        restaurant_id: TENANT_TIKKA_ID,
        is_active: true,
      },
    });

    for (const allowed of ['/pos', '/orders', '/tables', '/reservations']) {
      expect((await middleware(makeRequest(allowed))).status).toBe(200);
    }

    for (const blocked of ['/agency', '/admin', '/dashboard', '/kitchen']) {
      const res = await middleware(makeRequest(blocked));
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('https://pos.karobar-jadeed.com/pos');
    }

    expect((await middleware(makeRequest('/api/agency/restaurants'))).status).toBe(403);
    expect((await middleware(makeRequest('/api/staff'))).status).toBe(403);
    expect((await middleware(makeRequest('/api/admin/orders/delete'))).status).toBe(403);
  });

  it('enforces strict boundaries for kitchen (allows /kitchen only; blocks billing, admin & agency)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth-kitchen' } } });
    mockStaffMaybeSingle.mockResolvedValue({
      data: {
        id: 'staff-kitchen',
        auth_user_id: 'auth-kitchen',
        role: 'kitchen',
        restaurant_id: TENANT_TIKKA_ID,
        is_active: true,
      },
    });

    expect((await middleware(makeRequest('/kitchen'))).status).toBe(200);

    for (const blocked of ['/agency', '/admin', '/dashboard', '/pos', '/orders', '/tables', '/reservations']) {
      const res = await middleware(makeRequest(blocked));
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('https://pos.karobar-jadeed.com/kitchen');
    }

    expect((await middleware(makeRequest('/api/agency/restaurants'))).status).toBe(403);
    expect((await middleware(makeRequest('/api/staff'))).status).toBe(403);
    expect((await middleware(makeRequest('/api/pos/customers'))).status).toBe(403);
    expect((await middleware(makeRequest('/api/admin/orders/delete'))).status).toBe(403);
  });

  it('redirects already-authenticated staff away from /login to their home route', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth-owner' } } });
    mockStaffMaybeSingle.mockResolvedValue({
      data: { role: 'owner', restaurant_id: TENANT_TIKKA_ID, is_active: true },
    });

    const res = await middleware(makeRequest('/login'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('https://pos.karobar-jadeed.com/admin');
  });
});

describe('Cross-Tenant Isolation (Admin of Tenant B cannot read/write Tenant A)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-example';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'admin-key-example';

    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth-owner-tikka' } } });
    mockStaffMaybeSingle.mockResolvedValue({
      data: {
        id: 'staff-owner-tikka',
        auth_user_id: 'auth-owner-tikka',
        role: 'owner',
        restaurant_id: TENANT_TIKKA_ID,
        is_active: true,
      },
    });
  });

  it('blocks cross-tenant /api/staff GET, POST, and PATCH requests with 403', async () => {
    expect(
      (await staffGET(makeRequest(`/api/staff?restaurantId=${TENANT_HQ_ID}`))).status
    ).toBe(403);

    expect(
      (
        await staffPOST(
          makeRequest('/api/staff', {
            body: {
              fullName: 'Intruder',
              email: 'intruder@example.com',
              password: 'password123',
              role: 'cashier',
              restaurantId: TENANT_HQ_ID,
            },
          })
        )
      ).status
    ).toBe(403);

    expect(
      (
        await staffPATCH(
          makeRequest('/api/staff', {
            method: 'PATCH',
            body: {
              staffId: STAFF_HQ_ID,
              isActive: false,
            },
          })
        )
      ).status
    ).toBe(403);
  });

  it('hides super_admin rows from GET /api/staff and blocks modifying super_admin via PATCH', async () => {
    mockAdminTableResponses['staff_users:list'] = [
      {
        id: STAFF_SUPER_ADMIN_ID,
        restaurant_id: TENANT_TIKKA_ID,
        full_name: 'Agency Owner',
        email: 'karobarjadeed786@gmail.com',
        role: 'super_admin',
        is_active: true,
      },
      {
        id: 'staff-owner-tikka',
        restaurant_id: TENANT_TIKKA_ID,
        full_name: 'Tikka Owner',
        email: 'owner@tikka.com',
        role: 'owner',
        is_active: true,
      },
      {
        id: 'staff-cashier-tikka',
        restaurant_id: TENANT_TIKKA_ID,
        full_name: 'Tikka Cashier',
        email: 'cashier@tikka.com',
        role: 'cashier',
        is_active: true,
      },
    ];

    const listRes = await staffGET(makeRequest(`/api/staff?restaurantId=${TENANT_TIKKA_ID}`));
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      staff: Array<{ role: string; email: string }>;
    };
    expect(listJson.staff.map((s) => s.role)).toEqual(['owner', 'cashier']);
    expect(listJson.staff.some((s) => s.email === 'karobarjadeed786@gmail.com')).toBe(false);

    const patchSuperRes = await staffPATCH(
      makeRequest('/api/staff', {
        method: 'PATCH',
        body: {
          staffId: STAFF_SUPER_ADMIN_ID,
          isActive: false,
        },
      })
    );
    expect(patchSuperRes.status).toBe(403);
  });

  it('derives clean tenant monograms when a restaurant has no custom logo_url', () => {
    expect(getBrandMonogram('New Broast')).toBe('NB');
    expect(getBrandMonogram('Lahore Tikka Demo')).toBe('LT');
    expect(getBrandMonogram('Grill')).toBe('GR');
    expect(getBrandMonogram('')).toBe('KJ');
  });

  it('blocks cross-tenant /api/pos/customers GET and POST requests with 403', async () => {
    expect(
      (await posCustomersGET(makeRequest(`/api/pos/customers?restaurantId=${TENANT_HQ_ID}`))).status
    ).toBe(403);

    expect(
      (
        await posCustomersPOST(
          makeRequest('/api/pos/customers', {
            body: {
              restaurantId: TENANT_HQ_ID,
              customer: { name: 'Cross Tenant Guest', phone: '03001234567' },
            },
          })
        )
      ).status
    ).toBe(403);
  });

  it('locks resolveAuthorizedTenant strictly to assigned tenant for non-super-admin and requires supportTenantId for super_admin', () => {
    const tenants = [
      { id: TENANT_HQ_ID, slug: 'karobar-jadeed-hq', name: 'Karobar Jadeed HQ', taxRate: 16 },
      { id: TENANT_TIKKA_ID, slug: 'lahore-tikka-demo', name: 'Lahore Tikka Demo', taxRate: 5 },
    ];

    // Owner/Cashier/Kitchen of Tenant B ignore supportTenantId pointing at Tenant A
    for (const role of ['owner', 'cashier', 'kitchen'] as const) {
      const resolved = resolveAuthorizedTenant({
        tenants,
        role,
        authStatus: 'authenticated',
        assignedRestaurantId: TENANT_TIKKA_ID,
        supportTenantId: TENANT_HQ_ID,
      });
      expect(resolved?.id).toBe(TENANT_TIKKA_ID);
      expect(resolved?.taxRate).toBe(5);
    }

    // Super Admin with NO active support mode MUST NOT silently fall into HQ (tenants[0])
    expect(
      resolveAuthorizedTenant({
        tenants,
        role: 'super_admin',
        authStatus: 'authenticated',
        assignedRestaurantId: TENANT_HQ_ID,
        supportTenantId: '',
      })
    ).toBeNull();

    // Super Admin with explicit supportTenantId resolves strictly to Lahore Tikka Demo
    const supported = resolveAuthorizedTenant({
      tenants,
      role: 'super_admin',
      authStatus: 'authenticated',
      assignedRestaurantId: TENANT_HQ_ID,
      supportTenantId: TENANT_TIKKA_ID,
    });
    expect(supported?.id).toBe(TENANT_TIKKA_ID);
    expect(supported?.taxRate).toBe(5);
  });
});

describe('Active Tenant tax_rate & Menu Scoping on /pos', () => {
  const unitPrice = (item: OrderItem) => item.price ?? item.pricePKR;

  function makeOrder(items: OrderItem[]): Order {
    return {
      id: 'ORD-SCOPE-1',
      table: 'Table 01',
      orderType: 'Dine-In',
      customerName: 'Walk-in Guest',
      status: 'pending',
      createdAtMinutesAgo: 0,
      notes: '',
      items,
    };
  }

  it('computes 5% tax for Lahore Tikka Demo vs 16% tax for Karobar Jadeed HQ and isolates menu items', () => {
    const allMenuItems = [
      { id: 'hq-1', restaurant_id: TENANT_HQ_ID, name: 'HQ Zinger', pricePKR: 1000, priceAED: 12 },
      { id: 'tk-1', restaurant_id: TENANT_TIKKA_ID, name: 'Lahore Tikka Platter', pricePKR: 1000, priceAED: 12 },
    ];

    const tenants = [
      { id: TENANT_HQ_ID, slug: 'karobar-jadeed-hq', taxRate: 16 },
      { id: TENANT_TIKKA_ID, slug: 'lahore-tikka-demo', taxRate: 5 },
    ];

    // Active tenant = Lahore Tikka Demo (5% tax)
    const activeTikka = resolveAuthorizedTenant({
      tenants,
      role: 'super_admin',
      authStatus: 'authenticated',
      assignedRestaurantId: TENANT_HQ_ID,
      supportTenantId: TENANT_TIKKA_ID,
    })!;
    const tikkaMenu = allMenuItems.filter((m) => m.restaurant_id === activeTikka.id);
    expect(tikkaMenu.map((m) => m.name)).toEqual(['Lahore Tikka Platter']);

    const tikkaBill = calculatePosBillSummary(
      makeOrder([{ id: 'tk-1', name: 'Lahore Tikka Platter', qty: 1, pricePKR: 1000, priceAED: 12 }]),
      0,
      true,
      activeTikka.taxRate,
      unitPrice,
      0
    );
    expect(tikkaBill).toEqual({
      subtotal: 1000,
      discount: 0,
      serviceCharge: 0,
      tax: 50,
      grandTotal: 1050,
    });

    // Active tenant = Karobar Jadeed HQ (16% tax)
    const activeHq = resolveAuthorizedTenant({
      tenants,
      role: 'owner',
      authStatus: 'authenticated',
      assignedRestaurantId: TENANT_HQ_ID,
      supportTenantId: '',
    })!;
    const hqMenu = allMenuItems.filter((m) => m.restaurant_id === activeHq.id);
    expect(hqMenu.map((m) => m.name)).toEqual(['HQ Zinger']);

    const hqBill = calculatePosBillSummary(
      makeOrder([{ id: 'hq-1', name: 'HQ Zinger', qty: 1, pricePKR: 1000, priceAED: 12 }]),
      0,
      true,
      activeHq.taxRate,
      unitPrice,
      0
    );
    expect(hqBill).toEqual({
      subtotal: 1000,
      discount: 0,
      serviceCharge: 0,
      tax: 160,
      grandTotal: 1160,
    });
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
