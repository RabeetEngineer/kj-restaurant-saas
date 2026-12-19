'use client';

import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
} from 'react';
import { FeatureFlags, MenuThemeId, TenantConfig, ToastMessage } from './types';
import {
  supabase,
  isSupabaseConfigured,
  DbRestaurant,
  mapDbRestaurantToTenant,
} from '@/shared/lib/supabase';
import { getContrastTextColor } from '@/shared/lib/color';
import { useStaffSession } from '@/features/auth';

interface PriceableItem {
  pricePKR: number;
  priceAED: number;
  price?: number;
}

export type DataSourceMode = 'supabase' | 'error' | 'loading';

interface TenantContextValue {
  tenants: TenantConfig[];
  tenantId: string;
  tenant: TenantConfig;
  featureFlags: FeatureFlags;
  dataSource: DataSourceMode;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  setTenantId: (id: string) => void;
  setTenantBySlug: (slug: string) => void;
  updateTenant: (tenantId: string, partial: Partial<TenantConfig>) => void;
  toggleFeatureFlag: (tenantId: string, flag: keyof FeatureFlags) => void;
  setMenuTheme: (tenantId: string, theme: MenuThemeId) => void;
  toggleTableQr: (tenantId: string) => void;
  togglePosKds: (tenantId: string) => void;
  addTenant: (newTenant: TenantConfig) => void;
  deleteTenant?: (tenantId: string) => void;
  getItemPrice: (item: PriceableItem) => number;
  formatMoney: (amount: number) => string;
  toast: ToastMessage | null;
  triggerToast: (title: string, subtitle: string, type?: ToastMessage['type']) => void;
  clearToast: () => void;
}

const DEFAULT_TENANT_SHELL: TenantConfig = {
  id: '',
  slug: '',
  name: 'Karobar Jadeed',
  tagline: 'Smart Digital Dining & POS',
  city: '',
  primary: '#0B2559',
  accent: '#059669',
  surface: '#F4F8FB',
  currency: 'PKR',
  taxRate: 16,
  serviceChargeRate: 0,
  whatsapp: '923116343478',
  logoText: 'KJ',
  menuTheme: 'qsr',
  enableTableQr: false,
  enablePosKds: false,
  menu_theme: 'qsr',
  enable_table_qr: false,
  enable_pos_kds: false,
  featureFlags: {
    enable_portions: true,
    enable_addons: true,
    enable_delivery: true,
    enable_split_bill: true,
    dual_language_urdu: true,
  },
  isActive: true,
};

const TenantContext = createContext<TenantContextValue | undefined>(undefined);

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function normalizeTenantConfig(
  t: Partial<TenantConfig> & { id: string; slug: string; name: string }
): TenantConfig {
  const menuTheme: MenuThemeId = t.menuTheme || t.menu_theme || 'qsr';
  const enableTableQr =
    typeof t.enableTableQr === 'boolean'
      ? t.enableTableQr
      : typeof t.enable_table_qr === 'boolean'
      ? t.enable_table_qr
      : false;
  const enablePosKds =
    typeof t.enablePosKds === 'boolean'
      ? t.enablePosKds
      : typeof t.enable_pos_kds === 'boolean'
      ? t.enable_pos_kds
      : false;

  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    tagline: t.tagline || 'Smart Digital Dining & POS',
    city: t.city || '',
    primary: t.primary || '#0B2559',
    accent: t.accent || '#059669',
    surface: t.surface || '#F4F8FB',
    currency: t.currency || 'PKR',
    taxRate: Number(t.taxRate ?? 16),
    serviceChargeRate: Number(t.serviceChargeRate ?? 0),
    whatsapp: t.whatsapp || '',
    logoText: t.logoText || 'KJ',
    logoUrl: t.logoUrl,
    promos: t.promos,
    menuTheme,
    enableTableQr,
    enablePosKds,
    menu_theme: menuTheme,
    enable_table_qr: enableTableQr,
    enable_pos_kds: enablePosKds,
    featureFlags: {
      enable_portions: t.featureFlags?.enable_portions ?? true,
      enable_addons: t.featureFlags?.enable_addons ?? true,
      enable_delivery: t.featureFlags?.enable_delivery ?? true,
      enable_split_bill: t.featureFlags?.enable_split_bill ?? true,
      dual_language_urdu: t.featureFlags?.dual_language_urdu ?? true,
    },
    isActive: t.isActive !== false,
  };
}

export function TenantProvider({
  children,
  initialSlug,
}: {
  children: React.ReactNode;
  initialSlug?: string;
}) {
  const [tenants, setTenants] = useState<TenantConfig[]>([]);
  const [tenantId, setTenantIdState] = useState<string>(initialSlug || '');
  const [dataSource, setDataSource] = useState<DataSourceMode>('loading');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const { status: authStatus, role: authRole, restaurantId: authRestaurantId } = useStaffSession();

  const refetch = useCallback(() => setReloadTick((n) => n + 1), []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      setDataSource('error');
      setError('Database connection is not configured.');
      return;
    }

    const client = supabase;
    let cancelled = false;

    const loadRestaurants = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const { data, error: dbErr } = await client
          .from('restaurants')
          .select('*')
          .order('created_at', { ascending: true });

        if (cancelled) return;
        if (dbErr) {
          setDataSource('error');
          setError(dbErr.message || 'Failed to load restaurants.');
          setIsLoading(false);
          return;
        }

        const mapped = ((data || []) as DbRestaurant[]).map(mapDbRestaurantToTenant);
        setTenants(mapped);
        setDataSource('supabase');
        setIsLoading(false);
      } catch (err) {
        if (!cancelled) {
          setDataSource('error');
          setError(err instanceof Error ? err.message : 'Unable to reach database.');
          setIsLoading(false);
        }
      }
    };

    void loadRestaurants();

    const channel = client
      .channel('realtime-restaurants')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'restaurants' },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const updated = mapDbRestaurantToTenant(payload.new as DbRestaurant);
            setTenants((prev) => {
              const exists = prev.some((t) => t.id === updated.id || t.slug === updated.slug);
              return exists
                ? prev.map((t) =>
                    t.id === updated.id || t.slug === updated.slug ? { ...t, ...updated } : t
                  )
                : [...prev, updated];
            });
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const removedId = (payload.old as { id?: string }).id;
            if (removedId) {
              setTenants((prev) => prev.filter((t) => t.id !== removedId));
            }
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [reloadTick]);

  const tenant = useMemo(() => {
    if (tenants.length === 0) return DEFAULT_TENANT_SHELL;
    if (authStatus === 'authenticated' && authRole !== 'super_admin' && authRestaurantId) {
      const scoped = tenants.find((t) => t.id === authRestaurantId);
      if (scoped) return scoped;
    }
    if (tenantId) {
      const match = tenants.find((t) => t.id === tenantId || t.slug === tenantId);
      if (match) return match;
    }
    return tenants[0];
  }, [tenants, tenantId, authStatus, authRole, authRestaurantId]);

  // Sync dynamic CSS variables & WCAG contrast foregrounds to :root
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.style.setProperty('--tenant-primary', tenant.primary);
      root.style.setProperty('--tenant-on-primary', getContrastTextColor(tenant.primary));
      root.style.setProperty('--tenant-accent', tenant.accent);
      root.style.setProperty('--tenant-on-accent', getContrastTextColor(tenant.accent));
      root.style.setProperty('--tenant-surface', tenant.surface);
    }
  }, [tenant]);

  const triggerToast = useCallback(
    (title: string, subtitle: string, type: ToastMessage['type'] = 'success') => {
      setToast({ title, subtitle, type });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const clearToast = useCallback(() => setToast(null), []);

  const setTenantId = useCallback((id: string) => {
    setTenantIdState(id);
  }, []);

  const setTenantBySlug = useCallback((slug: string) => {
    setTenantIdState(slug);
  }, []);

  const buildEnrichedFlags = useCallback((target: TenantConfig) => ({
    enable_portions: Boolean(target.featureFlags.enable_portions),
    enable_addons: Boolean(target.featureFlags.enable_addons),
    enable_delivery: Boolean(target.featureFlags.enable_delivery),
    enable_split_bill: Boolean(target.featureFlags.enable_split_bill),
    dual_language_urdu: Boolean(target.featureFlags.dual_language_urdu),
    menu_theme: target.menuTheme,
    enable_table_qr: Boolean(target.enableTableQr),
    enable_pos_kds: Boolean(target.enablePosKds),
  }), []);

  const syncTenantUpdateToSupabase = useCallback(
    async (
      target: TenantConfig,
      previous: TenantConfig,
      patchKeys?: Array<
        | 'name'
        | 'slug'
        | 'logo_url'
        | 'primary_color'
        | 'accent_color'
        | 'currency'
        | 'tax_rate'
        | 'service_charge_rate'
        | 'whatsapp_number'
        | 'feature_flags'
        | 'is_active'
      >
    ) => {
      if (!supabase) return;
      try {
        const enrichedFlags = buildEnrichedFlags(target);
        // Only write verified live public.restaurants columns.
        // menu_theme, enable_table_qr & enable_pos_kds are persisted inside feature_flags JSONB.
        const fullPatch: Record<string, unknown> = {
          name: target.name,
          slug: target.slug,
          logo_url: target.logoUrl || null,
          primary_color: target.primary,
          accent_color: target.accent,
          currency: target.currency,
          tax_rate: target.taxRate,
          service_charge_rate: target.serviceChargeRate,
          whatsapp_number: target.whatsapp,
          feature_flags: enrichedFlags,
          is_active: target.isActive,
        };

        const dbPatch: Record<string, unknown> =
          patchKeys && patchKeys.length > 0
            ? patchKeys.reduce<Record<string, unknown>>((acc, key) => {
                acc[key] = fullPatch[key];
                return acc;
              }, {})
            : fullPatch;

        const query = isUuid(target.id)
          ? supabase.from('restaurants').update(dbPatch).eq('id', target.id)
          : supabase.from('restaurants').update(dbPatch).eq('slug', target.slug);

        const { data, error: updErr } = await query.select('*').maybeSingle();

        if (updErr || !data) {
          setTenants((prev) =>
            prev.map((t) =>
              t.id === previous.id || t.slug === previous.slug ? previous : t
            )
          );
          triggerToast(
            'Save Failed',
            updErr?.message ||
              'Permission denied or restaurant row not updated. Check RLS policy.',
            'error'
          );
          return;
        }

        const synced = mapDbRestaurantToTenant(data as DbRestaurant);
        setTenants((prev) =>
          prev.map((t) =>
            t.id === synced.id || t.slug === synced.slug ? synced : t
          )
        );
      } catch (err) {
        setTenants((prev) =>
          prev.map((t) =>
            t.id === previous.id || t.slug === previous.slug ? previous : t
          )
        );
        triggerToast(
          'Save Failed',
          err instanceof Error ? err.message : 'Unable to persist change to Supabase.',
          'error'
        );
      }
    },
    [buildEnrichedFlags, triggerToast]
  );

  const updateTenant = useCallback(
    (targetId: string, partial: Partial<TenantConfig>) => {
      const current = tenants.find((t) => t.id === targetId || t.slug === targetId);
      if (!current) return;

      const merged: TenantConfig = {
        ...current,
        ...partial,
        featureFlags: {
          ...current.featureFlags,
          ...(partial.featureFlags || {}),
        },
      };
      if (partial.menu_theme && !partial.menuTheme) merged.menuTheme = partial.menu_theme;
      if (partial.menuTheme) merged.menu_theme = partial.menuTheme;
      if (
        typeof partial.enable_table_qr === 'boolean' &&
        typeof partial.enableTableQr !== 'boolean'
      ) {
        merged.enableTableQr = partial.enable_table_qr;
      }
      if (typeof merged.enableTableQr === 'boolean') {
        merged.enable_table_qr = merged.enableTableQr;
      }
      if (
        typeof partial.enable_pos_kds === 'boolean' &&
        typeof partial.enablePosKds !== 'boolean'
      ) {
        merged.enablePosKds = partial.enable_pos_kds;
      }
      if (typeof merged.enablePosKds === 'boolean') {
        merged.enable_pos_kds = merged.enablePosKds;
      }

      const updated = normalizeTenantConfig(merged);
      setTenants((prev) =>
        prev.map((t) => (t.id === targetId || t.slug === targetId ? updated : t))
      );

      // Compute targeted DB patch keys so single-toggle clicks never overwrite unrelated fields
      const patchKeys: Array<
        | 'name'
        | 'slug'
        | 'logo_url'
        | 'primary_color'
        | 'accent_color'
        | 'currency'
        | 'tax_rate'
        | 'service_charge_rate'
        | 'whatsapp_number'
        | 'feature_flags'
        | 'is_active'
      > = [];
      if (partial.name !== undefined) patchKeys.push('name');
      if (partial.slug !== undefined) patchKeys.push('slug');
      if (partial.logoUrl !== undefined) patchKeys.push('logo_url');
      if (partial.primary !== undefined) patchKeys.push('primary_color');
      if (partial.accent !== undefined) patchKeys.push('accent_color');
      if (partial.currency !== undefined) patchKeys.push('currency');
      if (partial.taxRate !== undefined) patchKeys.push('tax_rate');
      if (partial.serviceChargeRate !== undefined) patchKeys.push('service_charge_rate');
      if (partial.whatsapp !== undefined) patchKeys.push('whatsapp_number');
      if (partial.isActive !== undefined) patchKeys.push('is_active');
      if (
        partial.featureFlags !== undefined ||
        partial.menuTheme !== undefined ||
        partial.menu_theme !== undefined ||
        partial.enableTableQr !== undefined ||
        partial.enable_table_qr !== undefined ||
        partial.enablePosKds !== undefined ||
        partial.enable_pos_kds !== undefined
      ) {
        patchKeys.push('feature_flags');
      }

      void syncTenantUpdateToSupabase(updated, current, patchKeys);
    },
    [tenants, syncTenantUpdateToSupabase]
  );

  const toggleFeatureFlag = useCallback(
    (targetId: string, flag: keyof FeatureFlags) => {
      const current = tenants.find((t) => t.id === targetId || t.slug === targetId);
      if (!current) return;
      const nextFlags: FeatureFlags = {
        ...current.featureFlags,
        [flag]: !current.featureFlags[flag],
      };
      updateTenant(targetId, { featureFlags: nextFlags });
    },
    [tenants, updateTenant]
  );

  const setMenuTheme = useCallback(
    (targetId: string, theme: MenuThemeId) => {
      updateTenant(targetId, { menuTheme: theme, menu_theme: theme });
    },
    [updateTenant]
  );

  const toggleTableQr = useCallback(
    (targetId: string) => {
      const target = tenants.find((t) => t.id === targetId || t.slug === targetId);
      if (!target) return;
      const nextVal = !target.enableTableQr;
      updateTenant(targetId, { enableTableQr: nextVal, enable_table_qr: nextVal });
    },
    [tenants, updateTenant]
  );

  const togglePosKds = useCallback(
    (targetId: string) => {
      const target = tenants.find((t) => t.id === targetId || t.slug === targetId);
      if (!target) return;
      const nextVal = !target.enablePosKds;
      updateTenant(targetId, { enablePosKds: nextVal, enable_pos_kds: nextVal });
    },
    [tenants, updateTenant]
  );

  const addTenant = useCallback((newTenant: TenantConfig) => {
    const normalized = normalizeTenantConfig(newTenant);
    setTenants((prev) => {
      const filtered = prev.filter((t) => t.slug !== normalized.slug && t.id !== normalized.id);
      return [...filtered, normalized];
    });

    if (supabase) {
      void (async () => {
        try {
          const enrichedFlags = {
            ...normalized.featureFlags,
            menu_theme: normalized.menuTheme,
            enable_table_qr: normalized.enableTableQr,
            enable_pos_kds: normalized.enablePosKds,
          };
          const { data, error: insErr } = await supabase
            .from('restaurants')
            .insert({
              name: normalized.name,
              slug: normalized.slug,
              logo_url: normalized.logoUrl || null,
              primary_color: normalized.primary,
              accent_color: normalized.accent,
              currency: normalized.currency,
              tax_rate: normalized.taxRate,
              service_charge_rate: normalized.serviceChargeRate,
              whatsapp_number: normalized.whatsapp,
              feature_flags: enrichedFlags,
              is_active: normalized.isActive,
            })
            .select('*')
            .single();

          if (!insErr && data) {
            const dbTenant = mapDbRestaurantToTenant(data as DbRestaurant);
            setTenants((prev) =>
              prev.map((t) =>
                t.slug === normalized.slug ? { ...normalized, id: dbTenant.id } : t
              )
            );
          }
        } catch {
          // handled in Priority 6
        }
      })();
    }
  }, []);

  const deleteTenant = useCallback(
    async (targetId: string) => {
      const prevSnapshot = tenants;
      setTenants((prev) => prev.filter((t) => t.id !== targetId && t.slug !== targetId));
      if (supabase && isUuid(targetId)) {
        const { error: delErr } = await supabase
          .from('restaurants')
          .delete()
          .eq('id', targetId);
        if (delErr) {
          setTenants(prevSnapshot);
          triggerToast('Delete Failed', delErr.message, 'error');
          return;
        }
      }
      triggerToast('Restaurant Deleted', 'Tenant record removed from database.');
    },
    [tenants, triggerToast]
  );

  const getItemPrice = useCallback(
    (item: PriceableItem) => {
      if (typeof item.price === 'number') return item.price;
      if (tenant.currency === 'AED') return item.priceAED;
      if (tenant.currency === 'PKR') return item.pricePKR;
      if (tenant.currency === 'USD') return Math.max(1, Math.round(item.priceAED / 3.67));
      if (tenant.currency === 'GBP') return Math.max(1, Math.round(item.priceAED / 4.65));
      return item.pricePKR;
    },
    [tenant.currency]
  );

  const formatMoney = useCallback(
    (amount: number) => {
      const val = Math.round(amount);
      return `${tenant.currency} ${val.toLocaleString()}`;
    },
    [tenant.currency]
  );

  const value = useMemo<TenantContextValue>(
    () => ({
      tenants,
      tenantId: tenant.id,
      tenant,
      featureFlags: tenant.featureFlags,
      dataSource,
      isLoading,
      error,
      refetch,
      setTenantId,
      setTenantBySlug,
      updateTenant,
      toggleFeatureFlag,
      setMenuTheme,
      toggleTableQr,
      togglePosKds,
      addTenant,
      deleteTenant,
      getItemPrice,
      formatMoney,
      toast,
      triggerToast,
      clearToast,
    }),
    [
      tenants,
      tenant,
      dataSource,
      isLoading,
      error,
      refetch,
      setTenantId,
      setTenantBySlug,
      updateTenant,
      toggleFeatureFlag,
      setMenuTheme,
      toggleTableQr,
      togglePosKds,
      addTenant,
      deleteTenant,
      getItemPrice,
      formatMoney,
      toast,
      triggerToast,
      clearToast,
    ]
  );

  return (
    <TenantContext.Provider value={value}>
      <div
        className="min-h-screen flex flex-col text-slate-800 transition-colors duration-300"
        style={{
          backgroundColor: tenant.surface,
          fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
        }}
      >
        {children}
      </div>
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return ctx;
}
