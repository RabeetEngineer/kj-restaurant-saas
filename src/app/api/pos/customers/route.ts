import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';

const ALLOWED_ROLES = ['cashier', 'owner', 'super_admin'] as const;
const MAX_SAVED_CUSTOMERS = 100;

interface CustomerPayload {
  name?: string;
  phone?: string;
  address?: string;
}

interface SaveCustomerBody {
  restaurantId?: string;
  customer?: CustomerPayload;
}

async function handleSaveCustomer(request: NextRequest) {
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
          'Server is missing SUPABASE_SERVICE_ROLE_KEY. Add it to .env.local (never NEXT_PUBLIC_) to save POS customers securely.',
      },
      { status: 500 }
    );
  }

  let body: SaveCustomerBody;
  try {
    body = (await request.json()) as SaveCustomerBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const restaurantId = (body.restaurantId || '').trim();
  const rawCustomer = body.customer || {};
  const name = (rawCustomer.name || '').trim();
  const phone = rawCustomer.phone?.trim() || undefined;
  const address = rawCustomer.address?.trim() || undefined;

  if (!restaurantId || !name) {
    return NextResponse.json(
      { error: 'restaurantId and customer.name are required.' },
      { status: 400 }
    );
  }

  // Authenticate caller from Authorization Bearer token OR SSR cookies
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

  // Verify caller is an active staff member with cashier, owner, or super_admin role for this restaurant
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
  if (!ALLOWED_ROLES.includes(callerRole as (typeof ALLOWED_ROLES)[number])) {
    return NextResponse.json(
      { error: 'Forbidden: role cannot manage POS customers.' },
      { status: 403 }
    );
  }

  if (callerRole !== 'super_admin' && callerStaff.restaurant_id !== restaurantId) {
    return NextResponse.json(
      { error: 'Forbidden: cannot update customers for another restaurant.' },
      { status: 403 }
    );
  }

  // Read ONLY feature_flags so branding, tax, currency, and other columns are never touched
  const { data: restaurantRow, error: readErr } = await supabaseAdmin
    .from('restaurants')
    .select('feature_flags')
    .eq('id', restaurantId)
    .maybeSingle();

  if (readErr || !restaurantRow) {
    return NextResponse.json(
      { error: readErr?.message || 'Restaurant not found.' },
      { status: 404 }
    );
  }

  const currentFlags =
    restaurantRow.feature_flags && typeof restaurantRow.feature_flags === 'object'
      ? (restaurantRow.feature_flags as Record<string, unknown>)
      : {};

  const existingSaved = Array.isArray(currentFlags.saved_customers)
    ? (currentFlags.saved_customers as CustomerPayload[])
        .filter((c) => c && typeof c.name === 'string' && c.name.trim().length > 0)
        .map((c) => ({
          name: c.name!.trim(),
          ...(c.phone?.trim() ? { phone: c.phone.trim() } : {}),
          ...(c.address?.trim() ? { address: c.address.trim() } : {}),
        }))
    : [];

  const normalized = {
    name,
    ...(phone ? { phone } : {}),
    ...(address ? { address } : {}),
  };

  const nextSaved = [
    normalized,
    ...existingSaved.filter((c) => c.name.toLowerCase() !== name.toLowerCase()),
  ].slice(0, MAX_SAVED_CUSTOMERS);

  const nextFlags = {
    ...currentFlags,
    saved_customers: nextSaved,
  };

  const { error: updErr } = await supabaseAdmin
    .from('restaurants')
    .update({ feature_flags: nextFlags })
    .eq('id', restaurantId);

  if (updErr) {
    return NextResponse.json({ error: updErr.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, savedCustomers: nextSaved }, { status: 200 });
}

export async function POST(request: NextRequest) {
  return handleSaveCustomer(request);
}

export async function PATCH(request: NextRequest) {
  return handleSaveCustomer(request);
}
