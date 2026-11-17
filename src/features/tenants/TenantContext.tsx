'use client';

import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
} from 'react';
import { FeatureFlags, TenantConfig, ToastMessage } from './types';
import { TENANTS } from './constants';
import {
  supabase,
  isSupabaseConfigured,
  DbRestaurant,
  mapDbRestaurantToTenant,
} from '@/shared/lib/supabase';

interface PriceableItem {
  pricePKR: number;
  priceAED: number;
  price?: number;
}

export type DataSourceMode = 'supabase' | 'demo';

interface TenantContextValue {
  tenants: TenantConfig[];
  tenantId: string;
  tenant: TenantConfig;
  featureFlags: FeatureFlags;
  dataSource: DataSourceMode;
  setTenantId: (id: string) => void;
  setTenantBySlug: (slug: string) => void;
  updateTenant: (tenantId: string, partial: Partial<TenantConfig>) => void;
  toggleFeatureFlag: (tenantId: string, flag: keyof FeatureFlags) => void;
  addTenant: (newTenant: TenantConfig) => void;
  getItemPrice: (item: PriceableItem) => number;
  formatMoney: (amount: number) => string;
  toast: ToastMessage | null;
  triggerToast: (title: string, subtitle: string, type?: ToastMessage['type']) => void;
  clearToast: () => void;
}

const STORAGE_KEY = 'kj_white_label_tenants_v1';

const TenantContext = createContext<TenantContextValue | undefined>(undefined);

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export function TenantProvider({
  children,
  initialSlug,
}: {
  children: React.ReactNode;
  initialSlug?: string;
}) {
  const [tenants, setTenants] = useState<TenantConfig[]>(TENANTS);
  const [tenantId, setTenantIdState] = useState<string>(initialSlug || 'kj-demo');
  const [dataSource, setDataSource] = useState<DataSourceMode>('demo');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Hydrate any locally saved/created tenants first, then query Supabase
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as TenantConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTenants(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Load tenants from Supabase PostgreSQL + subscribe to Realtime changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let cancelled = false;

    const loadRestaurants = async () => {
      try {
        const { data, error } = await client
          .from('restaurants')
          .select('*')
          .order('created_at', { ascending: true });

        if (cancelled) return;
        if (error || !data || data.length === 0) {
          // Automatic fallback to demo mode when tables are empty or unprovisioned
          setDataSource('demo');
          return;
        }

        const mapped = (data as DbRestaurant[]).map(mapDbRestaurantToTenant);
        setTenants(mapped);
        setDataSource('supabase');
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
        } catch {
          // ignore
        }
      } catch {
        if (!cancelled) setDataSource('demo');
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
              const next = exists
                ? prev.map((t) =>
                    t.id === updated.id || t.slug === updated.slug ? { ...t, ...updated } : t
                  )
                : [...prev, updated];
              try {
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
              } catch {
                // ignore
              }
              return next;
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
  }, []);

  const tenant = useMemo(
    () =>
      tenants.find((t) => t.id === tenantId || t.slug === tenantId) ||
      tenants[0],
    [tenants, tenantId]
  );

  // Sync dynamic CSS variables to :root for Tailwind & custom styling
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.style.setProperty('--tenant-primary', tenant.primary);
      root.style.setProperty('--tenant-accent', tenant.accent);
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

  const persistLocal = useCallback((next: TenantConfig[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const setTenantId = useCallback(
    (id: string) => {
      setTenantIdState(id);
      const chosen = tenants.find((t) => t.id === id || t.slug === id);
      if (chosen) {
        triggerToast(
          `White-Label Switched: ${chosen.name}`,
          `Theme colors & currency (${chosen.currency}) updated instantly.`
        );
      }
    },
    [tenants, triggerToast]
  );

  const setTenantBySlug = useCallback((slug: string) => {
    setTenantIdState(slug);
  }, []);

  const syncTenantUpdateToSupabase = useCallback(
    async (target: TenantConfig) => {
      if (!supabase) return;
      try {
        const dbPatch: Record<string, unknown> = {
          name: target.name,
          slug: target.slug,
          logo_url: target.logoUrl || null,
          primary_color: target.primary,
          accent_color: target.accent,
          currency: target.currency,
          tax_rate: target.taxRate,
          service_charge_rate: target.serviceChargeRate,
          whatsapp_number: target.whatsapp,
          feature_flags: target.featureFlags,
          is_active: target.isActive,
        };
        const query = supabase.from('restaurants').update(dbPatch);
        if (isUuid(target.id)) {
          await query.eq('id', target.id);
        } else {
          await query.eq('slug', target.slug);
        }
      } catch {
        // fallback gracefully in demo mode
      }
    },
    []
  );

  const updateTenant = useCallback(
    (targetId: string, partial: Partial<TenantConfig>) => {
      setTenants((prev) => {
        const next = prev.map((t) => {
          if (t.id !== targetId && t.slug !== targetId) return t;
          const updated = { ...t, ...partial };
          void syncTenantUpdateToSupabase(updated);
          return updated;
        });
        persistLocal(next);
        return next;
      });
    },
    [persistLocal, syncTenantUpdateToSupabase]
  );

  const toggleFeatureFlag = useCallback(
    (targetId: string, flag: keyof FeatureFlags) => {
      setTenants((prev) => {
        const next = prev.map((t) => {
          if (t.id !== targetId && t.slug !== targetId) return t;
          const nextVal = !t.featureFlags[flag];
          const updated: TenantConfig = {
            ...t,
            featureFlags: {
              ...t.featureFlags,
              [flag]: nextVal,
            },
          };
          void syncTenantUpdateToSupabase(updated);
          return updated;
        });
        persistLocal(next);
        return next;
      });
    },
    [persistLocal, syncTenantUpdateToSupabase]
  );

  const addTenant = useCallback(
    (newTenant: TenantConfig) => {
      setTenants((prev) => {
        const filtered = prev.filter((t) => t.slug !== newTenant.slug && t.id !== newTenant.id);
        const next = [...filtered, newTenant];
        persistLocal(next);
        return next;
      });

      if (supabase) {
        void (async () => {
          try {
            const { data, error } = await supabase
              .from('restaurants')
              .insert({
                name: newTenant.name,
                slug: newTenant.slug,
                logo_url: newTenant.logoUrl || null,
                primary_color: newTenant.primary,
                accent_color: newTenant.accent,
                currency: newTenant.currency,
                tax_rate: newTenant.taxRate,
                service_charge_rate: newTenant.serviceChargeRate,
                whatsapp_number: newTenant.whatsapp,
                feature_flags: newTenant.featureFlags,
                is_active: newTenant.isActive,
              })
              .select('*')
              .single();

            if (!error && data) {
              const dbTenant = mapDbRestaurantToTenant(data as DbRestaurant);
              setTenants((prev) => {
                const next = prev.map((t) =>
                  t.slug === newTenant.slug
                    ? {
                        ...newTenant,
                        id: dbTenant.id,
                      }
                    : t
                );
                persistLocal(next);
                return next;
              });
              setDataSource('supabase');
            }
          } catch {
            // graceful fallback to local state
          }
        })();
      }
    },
    [persistLocal]
  );

  const getItemPrice = useCallback(
    (item: PriceableItem) => {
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
      setTenantId,
      setTenantBySlug,
      updateTenant,
      toggleFeatureFlag,
      addTenant,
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
      setTenantId,
      setTenantBySlug,
      updateTenant,
      toggleFeatureFlag,
      addTenant,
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
