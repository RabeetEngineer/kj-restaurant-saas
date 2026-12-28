import { NextResponse, type NextRequest } from 'next/server';
import { authenticateApiRequest } from '@/features/auth/server';
import { isUuidString } from '@/features/auth/rbac';

const ALLOWED_ROLES = ['super_admin', 'owner', 'cashier', 'kitchen'] as const;
type AllowedRole = (typeof ALLOWED_ROLES)[number];

interface CreateStaffBody {
  fullName?: string;
  email?: string;
  password?: string;
  role?: string;
  restaurantId?: string;
}

interface PatchStaffBody {
  staffId?: string;
  restaurantId?: string;
  isActive?: boolean;
}

export async function GET(request: NextRequest) {
  const requestedRestaurantId =
    request.nextUrl.searchParams.get('restaurantId')?.trim() || null;

  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['owner', 'super_admin'],
    targetRestaurantId: requestedRestaurantId,
  });
  if (!auth.ok) return auth.response;

  const targetRestaurantId = auth.effectiveRestaurantId;
  if (!targetRestaurantId || !isUuidString(targetRestaurantId)) {
    return NextResponse.json(
      { error: 'A valid restaurantId UUID is required.' },
      { status: 400 }
    );
  }

  const db = auth.supabaseAdmin ?? auth.userClient;
  const { data, error } = await db
    .from('staff_users')
    .select('id, auth_user_id, restaurant_id, full_name, email, role, is_active, created_at')
    .eq('restaurant_id', targetRestaurantId)
    .neq('role', 'super_admin')
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const visibleStaff = (data || []).filter(
    (row) => (row.role || '').toLowerCase() !== 'super_admin'
  );

  return NextResponse.json({ staff: visibleStaff }, { status: 200 });
}

export async function POST(request: NextRequest) {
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

  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['owner', 'super_admin'],
    targetRestaurantId: restaurantId || null,
    requireAdminClient: true,
  });
  if (!auth.ok) return auth.response;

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

  if (auth.staff.role === 'owner' && role === 'super_admin') {
    return NextResponse.json(
      { error: 'Forbidden: only super_admin can assign super_admin role.' },
      { status: 403 }
    );
  }

  const effectiveRestaurantId =
    auth.staff.role === 'owner' ? auth.staff.restaurant_id! : restaurantId;

  const supabaseAdmin = auth.supabaseAdmin!;

  // Create Auth user with email_confirm: true to bypass email rate limits
  const { data: createdAuth, error: createAuthErr } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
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
      restaurant_id: effectiveRestaurantId,
      full_name: fullName,
      email,
      role,
      is_active: true,
    })
    .select('id, auth_user_id, restaurant_id, full_name, email, role, is_active, created_at')
    .single();

  if (insErr) {
    // Roll back auth user so no orphan auth account remains
    await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
    return NextResponse.json({ error: insErr.message }, { status: 400 });
  }

  return NextResponse.json({ staff: insertedStaff }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  let body: PatchStaffBody;
  try {
    body = (await request.json()) as PatchStaffBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const staffId = (body.staffId || '').trim();
  const restaurantId = (body.restaurantId || '').trim() || null;

  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['owner', 'super_admin'],
    targetRestaurantId: restaurantId,
  });
  if (!auth.ok) return auth.response;

  if (!isUuidString(staffId)) {
    return NextResponse.json({ error: 'Valid staffId UUID is required.' }, { status: 400 });
  }

  if (typeof body.isActive !== 'boolean') {
    return NextResponse.json({ error: 'Boolean isActive is required.' }, { status: 400 });
  }

  if (staffId === auth.staff.id) {
    return NextResponse.json(
      { error: 'Forbidden: you cannot suspend your own account.' },
      { status: 403 }
    );
  }

  const db = auth.supabaseAdmin ?? auth.userClient;
  const { data: targetRow, error: findErr } = await db
    .from('staff_users')
    .select('id, restaurant_id, role')
    .eq('id', staffId)
    .maybeSingle();

  if (findErr || !targetRow) {
    return NextResponse.json({ error: 'Staff member not found.' }, { status: 404 });
  }

  if ((targetRow.role || '').toLowerCase() === 'super_admin') {
    return NextResponse.json(
      { error: 'Forbidden: super_admin accounts are permanently protected.' },
      { status: 403 }
    );
  }

  if (
    auth.staff.role !== 'super_admin' &&
    targetRow.restaurant_id !== auth.staff.restaurant_id
  ) {
    return NextResponse.json(
      { error: 'Forbidden: cannot modify staff belonging to another restaurant.' },
      { status: 403 }
    );
  }

  if (
    restaurantId &&
    targetRow.restaurant_id &&
    targetRow.restaurant_id !== restaurantId
  ) {
    return NextResponse.json(
      { error: 'Forbidden: staff member does not belong to the specified restaurant.' },
      { status: 403 }
    );
  }

  const { data: updated, error: updErr } = await db
    .from('staff_users')
    .update({ is_active: body.isActive })
    .eq('id', staffId)
    .eq('restaurant_id', targetRow.restaurant_id)
    .neq('role', 'super_admin')
    .select('id, auth_user_id, restaurant_id, full_name, email, role, is_active, created_at')
    .single();

  if (updErr) {
    return NextResponse.json({ error: updErr.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, staff: updated }, { status: 200 });
}
