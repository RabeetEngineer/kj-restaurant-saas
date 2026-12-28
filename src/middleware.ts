import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { getHomeRouteForRole, type StaffRole } from '@/features/auth/types';
import {
  getAllowedRolesForApi,
  getAllowedRolesForPage,
  isProtectedPage,
  isTenantScopedPage,
  SUPPORT_TENANT_COOKIE,
  SUPPORT_TENANT_COOKIE_MAX_AGE,
} from '@/features/auth/rbac';

function homeForRole(role?: string | null): string {
  return getHomeRouteForRole((role as StaffRole | undefined) ?? null);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith('/api/');
  const isProtected = !isApi && isProtectedPage(pathname);
  const isLogin = pathname === '/login' || pathname.startsWith('/login/');

  if (isApi) {
    const allowedApiRoles = getAllowedRolesForApi(pathname);
    if (!allowedApiRoles) {
      return NextResponse.next();
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: 'Supabase configuration is missing.' },
        { status: 500 }
      );
    }

    const authHeader = request.headers.get('authorization');
    const bearerToken = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

    let user: { id: string } | null = null;
    let staffLookupClient = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {
          // Middleware JSON responses do not mutate auth cookies for API calls
        },
      },
    });

    if (bearerToken) {
      const tokenClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${bearerToken}` } },
      });
      const { data } = await tokenClient.auth.getUser(bearerToken);
      if (data.user) {
        user = data.user;
        staffLookupClient = tokenClient;
      }
    }

    if (!user) {
      const { data } = await staffLookupClient.auth.getUser();
      user = data.user ?? null;
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized: authentication required.' },
        { status: 401 }
      );
    }

    const { data: staff } = await staffLookupClient
      .from('staff_users')
      .select('role, restaurant_id, is_active')
      .eq('auth_user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    const role = (staff?.role as StaffRole | undefined) ?? undefined;
    if (!role || !allowedApiRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Forbidden: insufficient role permissions.' },
        { status: 403 }
      );
    }

    if (role !== 'super_admin') {
      const requestedRestaurantId = request.nextUrl.searchParams.get('restaurantId')?.trim();
      const staffRestaurantId = (staff as { restaurant_id?: string | null } | null)?.restaurant_id;
      if (
        requestedRestaurantId &&
        staffRestaurantId &&
        requestedRestaurantId !== staffRestaurantId
      ) {
        return NextResponse.json(
          { error: 'Forbidden: cross-tenant access denied.' },
          { status: 403 }
        );
      }
    }

    return NextResponse.next();
  }

  if (!isProtected && !isLogin) {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: { headers: request.headers } });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtected && !user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    const { data: staff } = await supabase
      .from('staff_users')
      .select('role, restaurant_id, is_active')
      .eq('auth_user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    const role = staff?.role as StaffRole | undefined;

    if (isLogin && role) {
      return NextResponse.redirect(new URL(homeForRole(role), request.url));
    }

    if (isProtected) {
      const allowedRoles = getAllowedRolesForPage(pathname);
      if (allowedRoles && (!role || !allowedRoles.includes(role))) {
        const fallback = role ? homeForRole(role) : '/login';
        return NextResponse.redirect(new URL(fallback, request.url));
      }

      if (role && isTenantScopedPage(pathname)) {
        const urlTenant = request.nextUrl.searchParams.get('tenant')?.trim() || '';
        const urlRestaurantId =
          request.nextUrl.searchParams.get('restaurant_id')?.trim() || '';
        const cookieTenant =
          request.cookies.get(SUPPORT_TENANT_COOKIE)?.value?.trim() || '';

        if (role === 'super_admin') {
          if (!urlTenant && !cookieTenant) {
            return NextResponse.redirect(new URL('/agency', request.url));
          }
          if (urlTenant) {
            request.cookies.set(SUPPORT_TENANT_COOKIE, urlTenant);
            response.cookies.set(SUPPORT_TENANT_COOKIE, urlTenant, {
              path: '/',
              sameSite: 'lax',
              maxAge: SUPPORT_TENANT_COOKIE_MAX_AGE,
            });
          }
        } else {
          // Non-super-admin staff cannot override their assigned restaurant via query param or cookie
          if (urlTenant || urlRestaurantId) {
            const cleanUrl = new URL(request.url);
            cleanUrl.searchParams.delete('tenant');
            cleanUrl.searchParams.delete('restaurant_id');
            const redirectRes = NextResponse.redirect(cleanUrl);
            if (cookieTenant) {
              redirectRes.cookies.set(SUPPORT_TENANT_COOKIE, '', {
                path: '/',
                sameSite: 'lax',
                maxAge: 0,
              });
            }
            return redirectRes;
          }
          if (cookieTenant) {
            response.cookies.set(SUPPORT_TENANT_COOKIE, '', {
              path: '/',
              sameSite: 'lax',
              maxAge: 0,
            });
          }
        }
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/pos/:path*',
    '/orders/:path*',
    '/kitchen/:path*',
    '/reservations/:path*',
    '/tables/:path*',
    '/dashboard/:path*',
    '/admin/:path*',
    '/agency/:path*',
    '/login',
    '/api/agency/:path*',
    '/api/admin/:path*',
    '/api/staff/:path*',
    '/api/pos/:path*',
  ],
};
