import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { getHomeRouteForRole, type StaffRole } from './types';
import { isUuidString, SUPPORT_TENANT_COOKIE } from './rbac';

export interface AuthenticatedStaffProfile {
  id: string;
  auth_user_id: string;
  role: StaffRole;
  restaurant_id: string | null;
  full_name: string | null;
  email: string | null;
  is_active: boolean;
}

export type ApiAuthResult =
  | {
      ok: true;
      staff: AuthenticatedStaffProfile;
      effectiveRestaurantId: string | null;
      supabaseAdmin: SupabaseClient | null;
      userClient: SupabaseClient;
    }
  | {
      ok: false;
      response: NextResponse;
    };

export interface AuthenticateApiOptions {
  allowedRoles: StaffRole[];
  targetRestaurantId?: string | null;
  requireAdminClient?: boolean;
}

export async function authenticateApiRequest(
  request: NextRequest,
  options: AuthenticateApiOptions
): Promise<ApiAuthResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabaseAdminKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Supabase client environment variables are missing.' },
        { status: 500 }
      ),
    };
  }

  if (options.requireAdminClient && !supabaseAdminKey) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            'Server is missing SUPABASE_SERVICE_ROLE_KEY. Add it to server environment variables (never NEXT_PUBLIC_).',
        },
        { status: 500 }
      ),
    };
  }

  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  let callerAuthUserId: string | null = null;
  let userClient: SupabaseClient | null = null;

  if (bearerToken) {
    const tokenClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${bearerToken}` } },
    });
    const { data, error } = await tokenClient.auth.getUser(bearerToken);
    if (!error && data.user) {
      callerAuthUserId = data.user.id;
      userClient = tokenClient;
    }
  }

  if (!callerAuthUserId) {
    const cookieClient = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {
          // Read-only verification inside route handler
        },
      },
    });
    const { data, error } = await cookieClient.auth.getUser();
    if (!error && data.user) {
      callerAuthUserId = data.user.id;
      userClient = cookieClient;
    }
  }

  if (!callerAuthUserId || !userClient) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Unauthorized: please sign in again.' },
        { status: 401 }
      ),
    };
  }

  const supabaseAdmin = supabaseAdminKey
    ? createClient(supabaseUrl, supabaseAdminKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

  const lookupClient = supabaseAdmin ?? userClient;
  const { data: callerStaff, error: callerErr } = await lookupClient
    .from('staff_users')
    .select('id, auth_user_id, role, restaurant_id, full_name, email, is_active')
    .eq('auth_user_id', callerAuthUserId)
    .eq('is_active', true)
    .maybeSingle();

  if (callerErr || !callerStaff) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: active staff profile not found.' },
        { status: 403 }
      ),
    };
  }

  const staffRole = (callerStaff.role || '').toLowerCase() as StaffRole;
  const staffProfile: AuthenticatedStaffProfile = {
    id: callerStaff.id,
    auth_user_id: callerStaff.auth_user_id,
    role: staffRole,
    restaurant_id: callerStaff.restaurant_id ?? null,
    full_name: callerStaff.full_name ?? null,
    email: callerStaff.email ?? null,
    is_active: callerStaff.is_active !== false,
  };

  if (!options.allowedRoles.includes(staffRole)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: insufficient role permissions.' },
        { status: 403 }
      ),
    };
  }

  const targetRestaurantId = options.targetRestaurantId?.trim() || null;

  if (staffRole !== 'super_admin') {
    if (!staffProfile.restaurant_id) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Forbidden: no restaurant assigned to this staff account.' },
          { status: 403 }
        ),
      };
    }

    if (targetRestaurantId && targetRestaurantId !== staffProfile.restaurant_id) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Forbidden: cross-tenant access denied.' },
          { status: 403 }
        ),
      };
    }

    return {
      ok: true,
      staff: staffProfile,
      effectiveRestaurantId: staffProfile.restaurant_id,
      supabaseAdmin,
      userClient,
    };
  }

  const supportCookieId = request.cookies.get(SUPPORT_TENANT_COOKIE)?.value?.trim() || null;
  const effectiveRestaurantId = targetRestaurantId || supportCookieId || null;

  return {
    ok: true,
    staff: staffProfile,
    effectiveRestaurantId,
    supabaseAdmin,
    userClient,
  };
}

export interface ServerPageAccessOptions {
  requireTenant?: boolean;
  tenantParam?: string | null;
}

export interface ServerPageAccessResult {
  role: StaffRole;
  restaurantId: string | null;
  activeTenantId: string | null;
}

export async function requireServerPageAccess(
  allowedRoles: StaffRole[],
  options?: ServerPageAccessOptions
): Promise<ServerPageAccessResult | null> {
  if (process.env.BUILD_TARGET === 'android') {
    return null;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  const cookieStore = cookies();
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // Server Components cannot mutate cookies during render
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: staff } = await supabase
    .from('staff_users')
    .select('role, restaurant_id, is_active')
    .eq('auth_user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  const role = staff?.role as StaffRole | undefined;
  if (!role) {
    redirect('/login');
  }

  if (!allowedRoles.includes(role)) {
    redirect(getHomeRouteForRole(role));
  }

  if (options?.requireTenant) {
    if (role === 'super_admin') {
      const supportTarget = (
        options.tenantParam ||
        cookieStore.get(SUPPORT_TENANT_COOKIE)?.value ||
        ''
      ).trim();

      if (!supportTarget) {
        redirect('/agency');
      }

      const query = isUuidString(supportTarget)
        ? supabase.from('restaurants').select('id').eq('id', supportTarget)
        : supabase.from('restaurants').select('id').eq('slug', supportTarget);

      const { data: targetRow } = await query.maybeSingle();
      if (!targetRow?.id) {
        redirect('/agency');
      }

      return {
        role,
        restaurantId: staff?.restaurant_id ?? null,
        activeTenantId: targetRow.id,
      };
    }

    if (!staff?.restaurant_id) {
      redirect('/login');
    }

    return {
      role,
      restaurantId: staff.restaurant_id,
      activeTenantId: staff.restaurant_id,
    };
  }

  return {
    role,
    restaurantId: staff?.restaurant_id ?? null,
    activeTenantId: role === 'super_admin' ? null : staff?.restaurant_id ?? null,
  };
}
