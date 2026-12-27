import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHILD_TABLES = ['order_items', 'order_payments'] as const;

interface DeleteOrderBody {
  mode?: 'single' | 'all';
  orderId?: string;
  orderCode?: string;
  restaurantId?: string;
}

function isUuid(value?: string): value is string {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

async function resolveCallerAuthUserId(
  request: NextRequest,
  supabaseUrl: string,
  supabaseAnonKey: string
): Promise<string | null> {
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  if (bearerToken) {
    const tokenClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await tokenClient.auth.getUser(bearerToken);
    if (!error && data.user) return data.user.id;
  }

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
  if (!error && data.user) return data.user.id;

  return null;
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
          'Server is missing SUPABASE_SERVICE_ROLE_KEY. Add it to .env.local (never NEXT_PUBLIC_) to permanently delete orders.',
      },
      { status: 500 }
    );
  }

  const callerAuthUserId = await resolveCallerAuthUserId(request, supabaseUrl, supabaseAnonKey);
  if (!callerAuthUserId) {
    return NextResponse.json({ error: 'Unauthorized: please sign in again.' }, { status: 401 });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseAdminKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Strict RBAC: ONLY active super_admin in public.staff_users may permanently delete orders
  const { data: callerStaff, error: callerErr } = await supabaseAdmin
    .from('staff_users')
    .select('role, is_active')
    .eq('auth_user_id', callerAuthUserId)
    .eq('is_active', true)
    .maybeSingle();

  if (callerErr || !callerStaff || (callerStaff.role || '').toLowerCase() !== 'super_admin') {
    return NextResponse.json(
      { error: 'Forbidden: only super_admin may permanently delete orders.' },
      { status: 403 }
    );
  }

  let body: DeleteOrderBody;
  try {
    body = (await request.json()) as DeleteOrderBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const mode = body.mode;
  const restaurantId = (body.restaurantId || '').trim();
  const orderId = (body.orderId || '').trim();
  const orderCode = (body.orderCode || '').trim();

  if (mode !== 'single' && mode !== 'all') {
    return NextResponse.json(
      { error: 'Invalid mode. Expected "single" or "all".' },
      { status: 400 }
    );
  }

  if (!isUuid(restaurantId)) {
    return NextResponse.json(
      { error: 'A valid restaurantId UUID is required.' },
      { status: 400 }
    );
  }

  if (mode === 'single') {
    if (!isUuid(orderId) && !orderCode) {
      return NextResponse.json(
        { error: 'A valid orderId UUID or orderCode is required for single delete.' },
        { status: 400 }
      );
    }

    // Confirm order exists for this restaurant before cleaning children
    const lookupQuery = supabaseAdmin
      .from('orders')
      .select('id, order_code')
      .eq('restaurant_id', restaurantId);

    const { data: existingOrder, error: findErr } = isUuid(orderId)
      ? await lookupQuery.eq('id', orderId).maybeSingle()
      : await lookupQuery.eq('order_code', orderCode).maybeSingle();

    if (findErr) {
      return NextResponse.json({ error: findErr.message }, { status: 500 });
    }
    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found for this restaurant.' },
        { status: 404 }
      );
    }

    const resolvedOrderUuid = existingOrder.id;

    // Clean dependent child tables first (order_items, order_payments)
    for (const table of CHILD_TABLES) {
      const { error: childErr } = await supabaseAdmin
        .from(table)
        .delete()
        .eq('restaurant_id', restaurantId)
        .eq('order_id', resolvedOrderUuid);

      if (childErr) {
        return NextResponse.json(
          { error: `Failed to delete related rows from ${table}: ${childErr.message}` },
          { status: 500 }
        );
      }
    }

    const { data: deletedRows, error: delErr } = await supabaseAdmin
      .from('orders')
      .delete()
      .eq('restaurant_id', restaurantId)
      .eq('id', resolvedOrderUuid)
      .select('id');

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    if (!deletedRows || deletedRows.length === 0) {
      return NextResponse.json(
        { error: 'No order row was deleted.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      mode: 'single',
      deletedCount: deletedRows.length,
      deletedOrderIds: deletedRows.map((r) => r.id),
      childTablesCleaned: [...CHILD_TABLES],
    });
  }

  // mode === 'all': Clear all orders for this specific restaurant
  const { data: restaurantOrders, error: listErr } = await supabaseAdmin
    .from('orders')
    .select('id')
    .eq('restaurant_id', restaurantId);

  if (listErr) {
    return NextResponse.json({ error: listErr.message }, { status: 500 });
  }

  const orderIds = (restaurantOrders || []).map((o) => o.id);
  if (orderIds.length === 0) {
    return NextResponse.json({
      ok: true,
      mode: 'all',
      deletedCount: 0,
      deletedOrderIds: [],
      childTablesCleaned: [...CHILD_TABLES],
    });
  }

  for (const table of CHILD_TABLES) {
    const { error: childErr } = await supabaseAdmin
      .from(table)
      .delete()
      .eq('restaurant_id', restaurantId)
      .in('order_id', orderIds);

    if (childErr) {
      return NextResponse.json(
        { error: `Failed to delete related rows from ${table}: ${childErr.message}` },
        { status: 500 }
      );
    }
  }

  const { data: deletedRows, error: delErr } = await supabaseAdmin
    .from('orders')
    .delete()
    .eq('restaurant_id', restaurantId)
    .select('id');

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: 'all',
    deletedCount: deletedRows?.length ?? 0,
    deletedOrderIds: (deletedRows || []).map((r) => r.id),
    childTablesCleaned: [...CHILD_TABLES],
  });
}
