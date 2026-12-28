import { NextResponse, type NextRequest } from 'next/server';
import { authenticateApiRequest } from '@/features/auth/server';
import { isUuidString } from '@/features/auth/rbac';

interface OwnerUpsertBody {
  restaurantId?: string;
  staffUserId?: string;
  fullName?: string;
  email?: string;
  password?: string;
}

export async function GET(request: NextRequest) {
  const restaurantId = request.nextUrl.searchParams.get('restaurantId')?.trim() || '';
  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['super_admin'],
  });
  if (!auth.ok) return auth.response;

  if (!isUuidString(restaurantId)) {
    return NextResponse.json(
      { error: 'Valid restaurantId UUID is required.' },
      { status: 400 }
    );
  }

  const db = auth.supabaseAdmin ?? auth.userClient;
  const { data, error } = await db
    .from('staff_users')
    .select('id, auth_user_id, restaurant_id, full_name, email, role, is_active, created_at')
    .eq('restaurant_id', restaurantId)
    .eq('role', 'owner')
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ owners: data || [] }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['super_admin'],
    requireAdminClient: true,
  });
  if (!auth.ok) return auth.response;

  const supabaseAdmin = auth.supabaseAdmin!;

  let body: OwnerUpsertBody;
  try {
    body = (await request.json()) as OwnerUpsertBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const restaurantId = (body.restaurantId || '').trim();
  const staffUserId = (body.staffUserId || '').trim();
  const fullName = (body.fullName || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  if (!isUuidString(restaurantId)) {
    return NextResponse.json(
      { error: 'Valid restaurantId UUID is required.' },
      { status: 400 }
    );
  }

  if (!fullName || !email) {
    return NextResponse.json(
      { error: 'Owner fullName and email are required.' },
      { status: 400 }
    );
  }

  // Confirm target restaurant exists
  const { data: restaurantRow, error: restErr } = await supabaseAdmin
    .from('restaurants')
    .select('id')
    .eq('id', restaurantId)
    .maybeSingle();

  if (restErr || !restaurantRow) {
    return NextResponse.json({ error: 'Restaurant not found.' }, { status: 404 });
  }

  // Determine whether we are updating an existing owner or creating a new one
  let targetOwner: {
    id: string;
    auth_user_id: string;
    restaurant_id: string;
    role: string;
    email: string | null;
  } | null = null;

  if (staffUserId) {
    if (!isUuidString(staffUserId)) {
      return NextResponse.json({ error: 'Invalid staffUserId UUID.' }, { status: 400 });
    }
    const { data: found, error: findErr } = await supabaseAdmin
      .from('staff_users')
      .select('id, auth_user_id, restaurant_id, role, email')
      .eq('id', staffUserId)
      .maybeSingle();

    if (findErr || !found) {
      return NextResponse.json({ error: 'Owner account not found.' }, { status: 404 });
    }
    if (found.restaurant_id !== restaurantId || (found.role || '').toLowerCase() !== 'owner') {
      return NextResponse.json(
        { error: 'Forbidden: target account is not an owner of this restaurant.' },
        { status: 403 }
      );
    }
    targetOwner = found;
  } else {
    const { data: existingByEmail } = await supabaseAdmin
      .from('staff_users')
      .select('id, auth_user_id, restaurant_id, role, email')
      .eq('restaurant_id', restaurantId)
      .eq('role', 'owner')
      .eq('email', email)
      .maybeSingle();
    if (existingByEmail) {
      targetOwner = existingByEmail;
    }
  }

  if (targetOwner) {
    if (password && password.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const emailChanged = (targetOwner.email || '').toLowerCase() !== email;
    if (password || emailChanged) {
      const authUpdate: {
        password?: string;
        email?: string;
        email_confirm?: boolean;
        user_metadata?: { full_name: string };
      } = {
        user_metadata: { full_name: fullName },
      };
      if (password) authUpdate.password = password;
      if (emailChanged) {
        authUpdate.email = email;
        authUpdate.email_confirm = true;
      }

      const { error: updAuthErr } = await supabaseAdmin.auth.admin.updateUserById(
        targetOwner.auth_user_id,
        authUpdate
      );
      if (updAuthErr) {
        return NextResponse.json({ error: updAuthErr.message }, { status: 400 });
      }
    }

    const { data: updatedOwner, error: updStaffErr } = await supabaseAdmin
      .from('staff_users')
      .update({
        full_name: fullName,
        email,
        is_active: true,
      })
      .eq('id', targetOwner.id)
      .eq('restaurant_id', restaurantId)
      .eq('role', 'owner')
      .select('id, auth_user_id, restaurant_id, full_name, email, role, is_active, created_at')
      .single();

    if (updStaffErr) {
      return NextResponse.json({ error: updStaffErr.message }, { status: 400 });
    }

    return NextResponse.json(
      { ok: true, mode: 'updated', owner: updatedOwner },
      { status: 200 }
    );
  }

  // Create new Owner account
  if (!password || password.length < 6) {
    return NextResponse.json(
      { error: 'Temporary password (at least 6 characters) is required to create a new owner login.' },
      { status: 400 }
    );
  }

  const { data: createdAuth, error: createAuthErr } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (createAuthErr || !createdAuth.user) {
    return NextResponse.json(
      { error: createAuthErr?.message || 'Unable to create Owner Auth user.' },
      { status: 400 }
    );
  }

  const { data: insertedOwner, error: insErr } = await supabaseAdmin
    .from('staff_users')
    .insert({
      auth_user_id: createdAuth.user.id,
      restaurant_id: restaurantId,
      full_name: fullName,
      email,
      role: 'owner',
      is_active: true,
    })
    .select('id, auth_user_id, restaurant_id, full_name, email, role, is_active, created_at')
    .single();

  if (insErr || !insertedOwner) {
    await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
    return NextResponse.json(
      { error: insErr?.message || 'Failed to save Owner staff profile.' },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { ok: true, mode: 'created', owner: insertedOwner },
    { status: 201 }
  );
}
