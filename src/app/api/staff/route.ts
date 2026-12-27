import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';

const ALLOWED_ROLES = ['super_admin', 'owner', 'cashier', 'kitchen'] as const;
type AllowedRole = (typeof ALLOWED_ROLES)[number];

interface CreateStaffBody {
  fullName?: string;
  email?: string;
  password?: string;
  role?: string;
  restaurantId?: string;
}

export async function POST(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabaseAdminKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      { error: 'Supabase client environment variables are missing.' },
      { status: 500 }
    );
  }

  if (!supabaseAdminKey) {
    return NextResponse.json(
      {
        error:
          'Server is missing SUPABASE_SERVICE_ROLE_KEY. Add it to .env.local (never NEXT_PUBLIC_) to create staff accounts without email rate limits.',
      },
      { status: 500 }
    );
  }

  let body: CreateStaffBody;
  try {
    body = (await request.json()) as CreateStaffBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const fullName = (body.fullName || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  const role = (body.role || '').trim().toLowerCase() as AllowedRole;
  const restaurantId = (body.restaurantId || '').trim();

  if (!fullName || !email || !password || !restaurantId) {
    return NextResponse.json(
      { error: 'fullName, email, password, and restaurantId are required.' },
      { status: 400 }
    );
  }

  if (password.length < 6) {
    return NextResponse.json(
      { error: 'Temporary password must be at least 6 characters.' },
      { status: 400 }
    );
  }

  if (!ALLOWED_ROLES.includes(role)) {
    return NextResponse.json(
      { error: `Invalid role. Allowed values: ${ALLOWED_ROLES.join(', ')}.` },
      { status: 400 }
    );
  }

  // Authenticate caller from cookie session OR Authorization Bearer token
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  let callerAuthUserId: string | null = null;

  if (bearerToken) {
    const tokenClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await tokenClient.auth.getUser(bearerToken);
    if (!error && data.user) {
      callerAuthUserId = data.user.id;
    }
  }

  if (!callerAuthUserId) {
    const cookieClient = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {
          // Read-only inside route handler verification
        },
      },
    });
    const { data, error } = await cookieClient.auth.getUser();
    if (!error && data.user) {
      callerAuthUserId = data.user.id;
    }
  }

  if (!callerAuthUserId) {
    return NextResponse.json({ error: 'Unauthorized: please sign in again.' }, { status: 401 });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseAdminKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Verify caller has active owner or super_admin role
  const { data: callerStaff, error: callerErr } = await supabaseAdmin
    .from('staff_users')
    .select('role, restaurant_id, is_active')
    .eq('auth_user_id', callerAuthUserId)
    .eq('is_active', true)
    .maybeSingle();

  if (callerErr || !callerStaff) {
    return NextResponse.json(
      { error: 'Forbidden: active staff profile not found.' },
      { status: 403 }
    );
  }

  const callerRole = (callerStaff.role || '').toLowerCase();
  if (callerRole !== 'owner' && callerRole !== 'super_admin') {
    return NextResponse.json(
      { error: 'Forbidden: only owner or super_admin can create staff accounts.' },
      { status: 403 }
    );
  }

  if (callerRole === 'owner') {
    if (callerStaff.restaurant_id !== restaurantId) {
      return NextResponse.json(
        { error: 'Forbidden: owners can only create staff for their own restaurant.' },
        { status: 403 }
      );
    }
    if (role === 'super_admin') {
      return NextResponse.json(
        { error: 'Forbidden: only super_admin can assign super_admin role.' },
        { status: 403 }
      );
    }
  }

  // Create Auth user with email_confirm: true to bypass email rate limits
  const { data: createdAuth, error: createAuthErr } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (createAuthErr || !createdAuth.user) {
    return NextResponse.json(
      { error: createAuthErr?.message || 'Unable to create auth user.' },
      { status: 400 }
    );
  }

  const { data: insertedStaff, error: insErr } = await supabaseAdmin
    .from('staff_users')
    .insert({
      auth_user_id: createdAuth.user.id,
      restaurant_id: restaurantId,
      full_name: fullName,
      email,
      role,
      is_active: true,
    })
    .select('*')
    .single();

  if (insErr) {
    // Roll back auth user so no orphan auth account remains
    await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
    return NextResponse.json({ error: insErr.message }, { status: 400 });
  }

  return NextResponse.json({ staff: insertedStaff }, { status: 201 });
}
