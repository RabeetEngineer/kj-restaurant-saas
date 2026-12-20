import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PROTECTED_PREFIXES = [
  '/pos',
  '/orders',
  '/kitchen',
  '/reservations',
  '/tables',
  '/dashboard',
  '/admin',
  '/agency',
];

const ROUTE_ROLES: Record<string, string[]> = {
  '/agency': ['super_admin'],
  '/admin': ['owner', 'super_admin'],
  '/dashboard': ['owner', 'super_admin'],
  '/pos': ['cashier', 'owner', 'super_admin'],
  '/orders': ['cashier', 'kitchen', 'owner', 'super_admin'],
  '/reservations': ['cashier', 'owner', 'super_admin'],
  '/tables': ['cashier', 'owner', 'super_admin'],
  '/kitchen': ['kitchen', 'owner', 'super_admin'],
};

function homeForRole(role?: string | null): string {
  switch (role) {
    case 'super_admin':
      return '/agency';
    case 'owner':
      return '/admin';
    case 'cashier':
      return '/pos';
    case 'kitchen':
      return '/kitchen';
    default:
      return '/login';
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isLogin = pathname.startsWith('/login');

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
      .select('role, is_active')
      .eq('auth_user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    const role = staff?.role as string | undefined;

    if (isLogin && role) {
      return NextResponse.redirect(new URL(homeForRole(role), request.url));
    }

    if (isProtected) {
      const matchedPrefix = Object.keys(ROUTE_ROLES).find((p) => pathname.startsWith(p));
      if (matchedPrefix && (!role || !ROUTE_ROLES[matchedPrefix].includes(role))) {
        const fallback = role ? homeForRole(role) : '/login';
        return NextResponse.redirect(new URL(fallback, request.url));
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
  ],
};
