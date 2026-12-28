import type { SessionStatus, StaffRole } from './types';

export const SUPPORT_TENANT_COOKIE = 'kj_support_tenant_id';

export const SUPPORT_TENANT_COOKIE_MAX_AGE = 60 * 60 * 8; // 8 hours

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidString(value?: string | null): value is string {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

export const TENANT_SCOPED_PREFIXES = [
  '/pos',
  '/orders',
  '/kitchen',
  '/reservations',
  '/tables',
  '/dashboard',
  '/admin',
] as const;

export const PROTECTED_PAGE_PREFIXES = ['/agency', ...TENANT_SCOPED_PREFIXES] as const;

export const ROUTE_ROLE_MATRIX: Record<string, StaffRole[]> = {
  '/agency': ['super_admin'],
  '/admin': ['owner', 'super_admin'],
  '/dashboard': ['owner', 'super_admin'],
  '/pos': ['cashier', 'owner', 'super_admin'],
  '/orders': ['cashier', 'owner', 'super_admin'],
  '/tables': ['cashier', 'owner', 'super_admin'],
  '/reservations': ['cashier', 'owner', 'super_admin'],
  '/kitchen': ['kitchen', 'owner', 'super_admin'],
};

/**
 * Longest-prefix-first API authorization matrix.
 */
export const API_ROLE_MATRIX: ReadonlyArray<readonly [string, StaffRole[]]> = [
  ['/api/agency', ['super_admin']],
  ['/api/admin/orders/delete', ['super_admin']],
  ['/api/admin', ['owner', 'super_admin']],
  ['/api/staff', ['owner', 'super_admin']],
  ['/api/pos', ['cashier', 'owner', 'super_admin']],
];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedPage(pathname: string): boolean {
  return PROTECTED_PAGE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isTenantScopedPage(pathname: string): boolean {
  return TENANT_SCOPED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function getAllowedRolesForPage(pathname: string): StaffRole[] | null {
  for (const [prefix, roles] of Object.entries(ROUTE_ROLE_MATRIX)) {
    if (matchesPrefix(pathname, prefix)) {
      return roles;
    }
  }
  return null;
}

export function getAllowedRolesForApi(pathname: string): StaffRole[] | null {
  for (const [prefix, roles] of API_ROLE_MATRIX) {
    if (matchesPrefix(pathname, prefix)) {
      return roles;
    }
  }
  return null;
}

export function readSupportTenantCookie(): string {
  if (typeof document === 'undefined') return '';
  const prefix = `${SUPPORT_TENANT_COOKIE}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length)).trim();
      } catch {
        return trimmed.slice(prefix.length).trim();
      }
    }
  }
  return '';
}

export function writeSupportTenantCookie(tenantId: string): void {
  if (typeof document === 'undefined') return;
  const clean = tenantId.trim();
  if (!clean) {
    clearSupportTenantCookie();
    return;
  }
  document.cookie = `${SUPPORT_TENANT_COOKIE}=${encodeURIComponent(clean)}; Path=/; Max-Age=${SUPPORT_TENANT_COOKIE_MAX_AGE}; SameSite=Lax`;
}

export function clearSupportTenantCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${SUPPORT_TENANT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export interface ResolveTenantParams<T extends { id: string; slug: string }> {
  tenants: T[];
  role: StaffRole | null;
  authStatus: SessionStatus;
  assignedRestaurantId: string | null;
  supportTenantId: string;
  publicStorefrontSlug?: string | null;
}

/**
 * Pure strict multi-tenant resolver.
 * - Public storefront (`/m/[slug]`): exact slug/id match only (never falls back to tenants[0]).
 * - Non-super-admin staff (`owner`, `cashier`, `kitchen`): strictly locked to `assignedRestaurantId`.
 *   Ignores `supportTenantId` and URL overrides completely.
 * - Super Admin: strictly requires an explicit `supportTenantId` (never silently falls into HQ).
 */
export function resolveAuthorizedTenant<T extends { id: string; slug: string }>(
  params: ResolveTenantParams<T>
): T | null {
  const {
    tenants,
    role,
    authStatus,
    assignedRestaurantId,
    supportTenantId,
    publicStorefrontSlug,
  } = params;

  if (tenants.length === 0) return null;

  const publicSlug = publicStorefrontSlug?.trim();
  if (publicSlug) {
    return (
      tenants.find((t) => t.slug === publicSlug || t.id === publicSlug) ?? null
    );
  }

  if (authStatus !== 'authenticated' || !role) {
    return null;
  }

  if (role !== 'super_admin') {
    if (!assignedRestaurantId) return null;
    return tenants.find((t) => t.id === assignedRestaurantId) ?? null;
  }

  const target = supportTenantId.trim();
  if (!target) {
    return null;
  }

  return tenants.find((t) => t.id === target || t.slug === target) ?? null;
}
