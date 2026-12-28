import { NextResponse, type NextRequest } from 'next/server';
import { authenticateApiRequest } from '@/features/auth/server';
import { isUuidString, SUPPORT_TENANT_COOKIE } from '@/features/auth/rbac';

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

function checkSupportTenantMismatch(
  request: NextRequest,
  role: string,
  targetRestaurantId: string
): NextResponse | null {
  if (role !== 'super_admin') return null;
  const supportCookie = request.cookies.get(SUPPORT_TENANT_COOKIE)?.value?.trim();
  if (
    supportCookie &&
    isUuidString(supportCookie) &&
    isUuidString(targetRestaurantId) &&
    supportCookie !== targetRestaurantId
  ) {
    return NextResponse.json(
      { error: 'Forbidden: target restaurant does not match active Agency Support Mode tenant.' },
      { status: 403 }
    );
  }
  return null;
}

export async function GET(request: NextRequest) {
  const requestedRestaurantId =
    request.nextUrl.searchParams.get('restaurantId')?.trim() || null;

  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['cashier', 'owner', 'super_admin'],
    targetRestaurantId: requestedRestaurantId,
  });
  if (!auth.ok) return auth.response;

  const restaurantId = auth.effectiveRestaurantId;
  if (!restaurantId) {
    return NextResponse.json(
      { error: 'restaurantId is required.' },
      { status: 400 }
    );
  }

  const mismatch = checkSupportTenantMismatch(request, auth.staff.role, restaurantId);
  if (mismatch) return mismatch;

  const db = auth.supabaseAdmin ?? auth.userClient;
  const { data: restaurantRow, error: readErr } = await db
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

  const savedCustomers = Array.isArray(currentFlags.saved_customers)
    ? currentFlags.saved_customers
    : [];

  return NextResponse.json({ ok: true, savedCustomers }, { status: 200 });
}

async function handleSaveCustomer(request: NextRequest) {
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

  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['cashier', 'owner', 'super_admin'],
    targetRestaurantId: restaurantId || null,
    requireAdminClient: true,
  });
  if (!auth.ok) return auth.response;

  if (!restaurantId || !name) {
    return NextResponse.json(
      { error: 'restaurantId and customer.name are required.' },
      { status: 400 }
    );
  }

  const mismatch = checkSupportTenantMismatch(request, auth.staff.role, restaurantId);
  if (mismatch) return mismatch;

  const effectiveRestaurantId =
    auth.staff.role === 'super_admin' ? restaurantId : auth.staff.restaurant_id!;
  const supabaseAdmin = auth.supabaseAdmin!;

  // Read ONLY feature_flags so branding, tax, currency, and other columns are never touched
  const { data: restaurantRow, error: readErr } = await supabaseAdmin
    .from('restaurants')
    .select('feature_flags')
    .eq('id', effectiveRestaurantId)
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
    .eq('id', effectiveRestaurantId);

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
