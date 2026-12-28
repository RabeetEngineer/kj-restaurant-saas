import { NextResponse, type NextRequest } from 'next/server';
import { authenticateApiRequest } from '@/features/auth/server';
import { isUuidString } from '@/features/auth/rbac';
import type { CurrencyCode, FeatureFlags, MenuThemeId } from '@/features/tenants/types';

interface RestaurantInput {
  id?: string;
  name?: string;
  slug?: string;
  tagline?: string;
  city?: string;
  logoUrl?: string | null;
  logo_url?: string | null;
  primary?: string;
  primary_color?: string;
  accent?: string;
  accent_color?: string;
  currency?: CurrencyCode;
  taxRate?: number;
  tax_rate?: number;
  serviceChargeRate?: number;
  service_charge_rate?: number;
  whatsapp?: string;
  whatsapp_number?: string;
  menuTheme?: MenuThemeId;
  menu_theme?: MenuThemeId;
  enableTableQr?: boolean;
  enable_table_qr?: boolean;
  enablePosKds?: boolean;
  enable_pos_kds?: boolean;
  featureFlags?: Partial<FeatureFlags>;
  feature_flags?: Record<string, unknown>;
  isActive?: boolean;
  is_active?: boolean;
}

interface OwnerInput {
  fullName?: string;
  email?: string;
  password?: string;
}

function buildSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function buildFeatureFlagsJson(r: RestaurantInput): Record<string, unknown> {
  const baseFlags = r.featureFlags || {};
  const existingJson =
    r.feature_flags && typeof r.feature_flags === 'object' ? r.feature_flags : {};

  return {
    ...existingJson,
    enable_portions: baseFlags.enable_portions ?? existingJson.enable_portions ?? true,
    enable_addons: baseFlags.enable_addons ?? existingJson.enable_addons ?? true,
    enable_delivery: baseFlags.enable_delivery ?? existingJson.enable_delivery ?? true,
    enable_split_bill: baseFlags.enable_split_bill ?? existingJson.enable_split_bill ?? true,
    dual_language_urdu: baseFlags.dual_language_urdu ?? existingJson.dual_language_urdu ?? true,
    menu_theme: r.menuTheme || r.menu_theme || existingJson.menu_theme || 'qsr',
    enable_table_qr:
      typeof r.enableTableQr === 'boolean'
        ? r.enableTableQr
        : typeof r.enable_table_qr === 'boolean'
        ? r.enable_table_qr
        : Boolean(existingJson.enable_table_qr ?? true),
    enable_pos_kds:
      typeof r.enablePosKds === 'boolean'
        ? r.enablePosKds
        : typeof r.enable_pos_kds === 'boolean'
        ? r.enable_pos_kds
        : Boolean(existingJson.enable_pos_kds ?? true),
    city: (r.city ?? (existingJson.city as string | undefined) ?? '').trim(),
    tagline: (r.tagline ?? (existingJson.tagline as string | undefined) ?? '').trim(),
  };
}

export async function GET(request: NextRequest) {
  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['super_admin'],
  });
  if (!auth.ok) return auth.response;

  const db = auth.supabaseAdmin ?? auth.userClient;
  const { data, error } = await db
    .from('restaurants')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ restaurants: data || [] }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['super_admin'],
    requireAdminClient: true,
  });
  if (!auth.ok) return auth.response;

  const supabaseAdmin = auth.supabaseAdmin!;

  let body: { restaurant?: RestaurantInput; owner?: OwnerInput };
  try {
    body = (await request.json()) as { restaurant?: RestaurantInput; owner?: OwnerInput };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const restaurant = body.restaurant || {};
  const owner = body.owner || {};

  const name = (restaurant.name || '').trim();
  const slug = buildSlug(restaurant.slug || name);
  if (!name || !slug) {
    return NextResponse.json(
      { error: 'Valid restaurant name and slug are required.' },
      { status: 400 }
    );
  }

  const ownerFullName = (owner.fullName || '').trim();
  const ownerEmail = (owner.email || '').trim().toLowerCase();
  const ownerPassword = owner.password || '';

  if (!ownerFullName || !ownerEmail || !ownerPassword) {
    return NextResponse.json(
      { error: 'Owner fullName, email, and temp password are required during onboarding.' },
      { status: 400 }
    );
  }

  if (ownerPassword.length < 6) {
    return NextResponse.json(
      { error: 'Owner temporary password must be at least 6 characters.' },
      { status: 400 }
    );
  }

  // Check slug uniqueness before creating Auth user
  const { data: existingSlug } = await supabaseAdmin
    .from('restaurants')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (existingSlug) {
    return NextResponse.json(
      { error: `A restaurant with slug "/m/${slug}" already exists.` },
      { status: 409 }
    );
  }

  // Step A: Create Supabase Auth user with email_confirm: true
  const { data: createdAuth, error: authErr } =
    await supabaseAdmin.auth.admin.createUser({
      email: ownerEmail,
      password: ownerPassword,
      email_confirm: true,
      user_metadata: { full_name: ownerFullName },
    });

  if (authErr || !createdAuth.user) {
    return NextResponse.json(
      { error: authErr?.message || 'Unable to create Owner Auth account.' },
      { status: 400 }
    );
  }

  const createdAuthUserId = createdAuth.user.id;

  // Step B: Insert public.restaurants row
  const insertPayload = {
    name,
    slug,
    logo_url: restaurant.logoUrl || restaurant.logo_url || null,
    primary_color: restaurant.primary || restaurant.primary_color || '#176B52',
    accent_color: restaurant.accent || restaurant.accent_color || '#176B52',
    currency: restaurant.currency || 'PKR',
    tax_rate: Number(restaurant.taxRate ?? restaurant.tax_rate ?? 0),
    service_charge_rate: Number(
      restaurant.serviceChargeRate ?? restaurant.service_charge_rate ?? 0
    ),
    whatsapp_number: (restaurant.whatsapp ?? restaurant.whatsapp_number ?? '').trim(),
    feature_flags: buildFeatureFlagsJson(restaurant),
    is_active: restaurant.isActive ?? restaurant.is_active ?? true,
  };

  const { data: insertedRestaurant, error: restErr } = await supabaseAdmin
    .from('restaurants')
    .insert(insertPayload)
    .select('*')
    .single();

  if (restErr || !insertedRestaurant) {
    await supabaseAdmin.auth.admin.deleteUser(createdAuthUserId);
    return NextResponse.json(
      { error: restErr?.message || 'Failed to create restaurant record.' },
      { status: 400 }
    );
  }

  // Step C: Insert public.staff_users row with role 'owner'
  const { data: insertedOwner, error: staffErr } = await supabaseAdmin
    .from('staff_users')
    .insert({
      auth_user_id: createdAuthUserId,
      restaurant_id: insertedRestaurant.id,
      full_name: ownerFullName,
      email: ownerEmail,
      role: 'owner',
      is_active: true,
    })
    .select('id, auth_user_id, restaurant_id, full_name, email, role, is_active, created_at')
    .single();

  if (staffErr || !insertedOwner) {
    // Full rollback so no orphan restaurant or auth user remains
    await supabaseAdmin.from('restaurants').delete().eq('id', insertedRestaurant.id);
    await supabaseAdmin.auth.admin.deleteUser(createdAuthUserId);
    return NextResponse.json(
      { error: staffErr?.message || 'Failed to create Owner staff profile.' },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { ok: true, restaurant: insertedRestaurant, owner: insertedOwner },
    { status: 201 }
  );
}

export async function PATCH(request: NextRequest) {
  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['super_admin'],
  });
  if (!auth.ok) return auth.response;

  let body: { id?: string; restaurant?: RestaurantInput };
  try {
    body = (await request.json()) as { id?: string; restaurant?: RestaurantInput };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const targetId = (body.id || body.restaurant?.id || '').trim();
  const patch = body.restaurant || {};
  if (!isUuidString(targetId)) {
    return NextResponse.json({ error: 'Valid restaurant id UUID is required.' }, { status: 400 });
  }

  const db = auth.supabaseAdmin ?? auth.userClient;
  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name.trim();
  if (patch.slug !== undefined) dbPatch.slug = buildSlug(patch.slug);
  if (patch.logoUrl !== undefined || patch.logo_url !== undefined) {
    dbPatch.logo_url = patch.logoUrl ?? patch.logo_url ?? null;
  }
  if (patch.primary !== undefined || patch.primary_color !== undefined) {
    dbPatch.primary_color = patch.primary ?? patch.primary_color;
  }
  if (patch.accent !== undefined || patch.accent_color !== undefined) {
    dbPatch.accent_color = patch.accent ?? patch.accent_color;
  }
  if (patch.currency !== undefined) dbPatch.currency = patch.currency;
  if (patch.taxRate !== undefined || patch.tax_rate !== undefined) {
    dbPatch.tax_rate = Number(patch.taxRate ?? patch.tax_rate ?? 0);
  }
  if (patch.serviceChargeRate !== undefined || patch.service_charge_rate !== undefined) {
    dbPatch.service_charge_rate = Number(
      patch.serviceChargeRate ?? patch.service_charge_rate ?? 0
    );
  }
  if (patch.whatsapp !== undefined || patch.whatsapp_number !== undefined) {
    dbPatch.whatsapp_number = (patch.whatsapp ?? patch.whatsapp_number ?? '').trim();
  }
  if (patch.isActive !== undefined || patch.is_active !== undefined) {
    dbPatch.is_active = Boolean(patch.isActive ?? patch.is_active);
  }
  if (
    patch.featureFlags !== undefined ||
    patch.feature_flags !== undefined ||
    patch.menuTheme !== undefined ||
    patch.menu_theme !== undefined ||
    patch.enableTableQr !== undefined ||
    patch.enable_table_qr !== undefined ||
    patch.enablePosKds !== undefined ||
    patch.enable_pos_kds !== undefined ||
    patch.city !== undefined ||
    patch.tagline !== undefined
  ) {
    dbPatch.feature_flags = buildFeatureFlagsJson(patch);
  }

  const { data, error } = await db
    .from('restaurants')
    .update(dbPatch)
    .eq('id', targetId)
    .select('*')
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || 'Restaurant not found or update denied.' },
      { status: error ? 400 : 404 }
    );
  }

  return NextResponse.json({ ok: true, restaurant: data }, { status: 200 });
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateApiRequest(request, {
    allowedRoles: ['super_admin'],
  });
  if (!auth.ok) return auth.response;

  const targetId = request.nextUrl.searchParams.get('id')?.trim() || '';
  if (!isUuidString(targetId)) {
    return NextResponse.json({ error: 'Valid restaurant id UUID is required.' }, { status: 400 });
  }

  const db = auth.supabaseAdmin ?? auth.userClient;
  const { error } = await db.from('restaurants').delete().eq('id', targetId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, deletedId: targetId }, { status: 200 });
}
