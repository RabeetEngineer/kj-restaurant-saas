'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from 'react';
import { MenuItem } from './types';
import { useTenant } from '@/features/tenants';
import {
  supabase,
  isSupabaseConfigured,
  DbCategory,
  DbMenuItem,
  DbRestaurantTable,
  mapDbMenuItemToMenuItem,
} from '@/shared/lib/supabase';

export type ImportMode = 'skip' | 'update';

export interface ImportResult {
  added: number;
  updated: number;
  skipped: number;
}

export interface CategoryRecord {
  id: string;
  name: string;
  nameUrdu?: string;
  sortOrder: number;
}

export interface TableRecord {
  id: string;
  label: string;
  isActive: boolean;
}

interface MenuContextValue {
  menu: MenuItem[];
  categories: string[];
  categoryRecords: CategoryRecord[];
  tables: string[];
  tableRecords: TableRecord[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  toggleMenuAvailability: (id: string) => void;
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (id: string, partial: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => Promise<void>;
  addCategory: (name: string, nameUrdu?: string) => Promise<void>;
  updateCategory: (id: string, name: string, nameUrdu?: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  addTable: (label: string) => Promise<void>;
  deleteTable: (id: string) => Promise<void>;
  uploadMenuImage: (file: File) => Promise<string | null>;
  setAllAvailability: (available: boolean) => void;
  importMenuItems: (rows: Omit<MenuItem, 'id'>[], mode: ImportMode) => ImportResult;
}

const dishKey = (name: string, category: string) =>
  `${name.trim().toLowerCase()}|${category.trim().toLowerCase()}`;

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

const MenuContext = createContext<MenuContextValue | undefined>(undefined);

export function MenuProvider({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [categoryRecords, setCategoryRecords] = useState<CategoryRecord[]>([]);
  const [tableRecords, setTableRecords] = useState<TableRecord[]>([]);
  const [tables, setTables] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadedTenantId, setLoadedTenantId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const categoryMapRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const nextMap = new Map<string, string>();
    categoryRecords.forEach((c) => nextMap.set(c.id, c.name));
    categoryMapRef.current = nextMap;
  }, [categoryRecords]);

  const { tenant, isLoading: tenantLoading, triggerToast } = useTenant();

  const refetch = useCallback(() => setReloadTick((n) => n + 1), []);

  useEffect(() => {
    if (tenantLoading) {
      setIsLoading(true);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      setError('Database connection is not configured.');
      setMenu([]);
      setTables([]);
      return;
    }

    if (!isUuid(tenant.id)) {
      setIsLoading(false);
      setMenu([]);
      setTables([]);
      setCategoryRecords([]);
      setTableRecords([]);
      return;
    }

    const client = supabase;
    let cancelled = false;
    const categoryMap = new Map<string, string>();

    const loadMenuAndTables = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const selectWithBadge =
          'id, restaurant_id, category_id, name, name_urdu, description, price, portions, addons, prep_time, spice_level, image_url, is_popular, is_available, badge, categories(id, name)';
        const selectBase =
          'id, restaurant_id, category_id, name, name_urdu, description, price, portions, addons, prep_time, spice_level, image_url, is_popular, is_available, categories(id, name)';

        const [catRes, initialItemRes, tblRes] = await Promise.all([
          client
            .from('categories')
            .select('id, restaurant_id, name, name_urdu, sort_order')
            .eq('restaurant_id', tenant.id)
            .order('sort_order', { ascending: true }),
          client
            .from('menu_items')
            .select(selectWithBadge)
            .eq('restaurant_id', tenant.id)
            .order('name', { ascending: true }),
          client
            .from('restaurant_tables')
            .select('id, restaurant_id, table_label, is_active')
            .eq('restaurant_id', tenant.id)
            .eq('is_active', true),
        ]);

        let itemRes = initialItemRes as { data: unknown[] | null; error: { code?: string; message?: string } | null };
        if (
          itemRes.error &&
          (itemRes.error.code === '42703' ||
            itemRes.error.code === 'PGRST204' ||
            (itemRes.error.message || '').includes('badge'))
        ) {
          itemRes = (await client
            .from('menu_items')
            .select(selectBase)
            .eq('restaurant_id', tenant.id)
            .order('name', { ascending: true })) as {
            data: unknown[] | null;
            error: { code?: string; message?: string } | null;
          };
        }

        if (cancelled) return;
        if (catRes.error) throw catRes.error;
        if (itemRes.error) throw itemRes.error;
        if (tblRes.error) throw tblRes.error;

        const cats = (catRes.data || []) as DbCategory[];
        cats.forEach((c) => categoryMap.set(c.id, c.name));
        categoryMapRef.current = new Map(categoryMap);
        setCategoryRecords(
          cats.map((c) => ({
            id: c.id,
            name: c.name,
            nameUrdu: c.name_urdu || undefined,
            sortOrder: c.sort_order,
          }))
        );

        const mapped = ((itemRes.data || []) as DbMenuItem[]).map((row) =>
          mapDbMenuItemToMenuItem(row, categoryMap)
        );
        setMenu(mapped);

        const tblRows = (tblRes.data || []) as DbRestaurantTable[];
        setTableRecords(
          tblRows.map((t) => ({ id: t.id, label: t.table_label, isActive: t.is_active }))
        );
        const labels = tblRows.map((t) => t.table_label);
        setTables(labels.length > 0 && !labels.includes('Takeaway') ? [...labels, 'Takeaway'] : labels);
        setLoadedTenantId(tenant.id);
        setIsLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load menu catalog.');
          setMenu([]);
          setTables([]);
          setLoadedTenantId(tenant.id);
          setIsLoading(false);
        }
      }
    };

    void loadMenuAndTables();

    const channel = client
      .channel(`realtime-menu-${tenant.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'menu_items',
          filter: `restaurant_id=eq.${tenant.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new as DbMenuItem;
            if (row.restaurant_id && row.restaurant_id !== tenant.id) return;
            const mapped = mapDbMenuItemToMenuItem(row, categoryMapRef.current);
            setMenu((prev) => {
              const exists = prev.some((m) => m.id === mapped.id);
              return exists
                ? prev.map((m) => (m.id === mapped.id ? { ...m, ...mapped } : m))
                : [mapped, ...prev];
            });
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const removedId = (payload.old as { id?: string }).id;
            if (removedId) {
              setMenu((prev) => prev.filter((m) => m.id !== removedId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
          filter: `restaurant_id=eq.${tenant.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new as DbCategory;
            if (row.restaurant_id && row.restaurant_id !== tenant.id) return;
            const prevName = categoryMapRef.current.get(row.id);
            categoryMapRef.current.set(row.id, row.name);
            setCategoryRecords((prev) => {
              const exists = prev.some((c) => c.id === row.id);
              const nextRec: CategoryRecord = {
                id: row.id,
                name: row.name,
                nameUrdu: row.name_urdu || undefined,
                sortOrder: row.sort_order,
              };
              return exists
                ? prev.map((c) => (c.id === row.id ? nextRec : c))
                : [...prev, nextRec];
            });
            if (payload.eventType === 'UPDATE' && prevName && prevName !== row.name) {
              setMenu((prev) =>
                prev.map((m) => (m.category === prevName ? { ...m, category: row.name } : m))
              );
            }
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const removedId = (payload.old as { id?: string }).id;
            if (removedId) {
              categoryMapRef.current.delete(removedId);
              setCategoryRecords((prev) => prev.filter((c) => c.id !== removedId));
            }
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [tenant.id, tenantLoading, reloadTick]);

  const toggleMenuAvailability = useCallback(
    (id: string) => {
      setMenu((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const nextState = !m.available;
          triggerToast(
            nextState ? 'Item Back in Stock' : 'Item Marked Sold Out',
            `${m.name} updated live on Customer QR Menu.`
          );
          if (supabase && isUuid(id) && isUuid(tenant.id)) {
            void supabase
              .from('menu_items')
              .update({ is_available: nextState })
              .eq('id', id)
              .eq('restaurant_id', tenant.id);
          }
          return { ...m, available: nextState };
        })
      );
    },
    [tenant.id, triggerToast]
  );

  const ensureCategoryId = useCallback(
    async (categoryName: string): Promise<string | null> => {
      const clean = categoryName.trim();
      if (!clean || !supabase || !isUuid(tenant.id)) return null;

      const existing = categoryRecords.find(
        (c) => c.name.trim().toLowerCase() === clean.toLowerCase()
      );
      if (existing) return existing.id;

      const { data, error: insErr } = await supabase
        .from('categories')
        .insert({
          restaurant_id: tenant.id,
          name: clean,
          name_urdu: null,
          sort_order: categoryRecords.length + 1,
        })
        .select('id, restaurant_id, name, name_urdu, sort_order')
        .single();

      if (insErr || !data) return null;
      const c = data as DbCategory;
      categoryMapRef.current.set(c.id, c.name);
      setCategoryRecords((prev) =>
        prev.some((x) => x.id === c.id)
          ? prev
          : [
              ...prev,
              {
                id: c.id,
                name: c.name,
                nameUrdu: c.name_urdu || undefined,
                sortOrder: c.sort_order,
              },
            ]
      );
      return c.id;
    },
    [tenant.id, categoryRecords]
  );

  const addMenuItem = useCallback(
    (item: Omit<MenuItem, 'id'>) => {
      const tempId = `m${Date.now()}`;
      const newItem: MenuItem = { ...item, id: tempId };
      setMenu((prev) => [newItem, ...prev]);

      if (supabase && isUuid(tenant.id)) {
        const client = supabase;
        void (async () => {
          try {
            const categoryId = await ensureCategoryId(item.category);
            const basePayload = {
              restaurant_id: tenant.id,
              category_id: categoryId,
              name: item.name,
              name_urdu: item.nameUrdu || null,
              description: item.description,
              price: item.pricePKR,
              portions: item.portions || [],
              addons: item.addons || [],
              prep_time: item.prepTime,
              spice_level: item.spice,
              image_url: item.image,
              is_popular: item.popular,
              is_available: item.available,
            };
            const baseSelect =
              'id, restaurant_id, category_id, name, name_urdu, description, price, portions, addons, prep_time, spice_level, image_url, is_popular, is_available';
            let { data, error: insErr } = await client
              .from('menu_items')
              .insert({ ...basePayload, badge: item.badge || null })
              .select(`${baseSelect}, badge`)
              .single();
            if (
              insErr &&
              (insErr.code === '42703' ||
                insErr.code === 'PGRST204' ||
                (insErr.message || '').includes('badge'))
            ) {
              ({ data, error: insErr } = await client
                .from('menu_items')
                .insert(basePayload)
                .select(baseSelect)
                .single());
            }
            if (insErr || !data) {
              setMenu((prev) => prev.filter((m) => m.id !== tempId));
              triggerToast(
                'Could Not Save Dish',
                insErr?.message || 'Permission denied or invalid dish data.',
                'error'
              );
              return;
            }
            const dbRow = data as DbMenuItem;
            setMenu((prev) =>
              prev.map((m) => (m.id === tempId ? { ...m, id: dbRow.id } : m))
            );
            triggerToast('New Dish Added', `${item.name} is now live on the QR Menu.`);
          } catch (err) {
            setMenu((prev) => prev.filter((m) => m.id !== tempId));
            triggerToast(
              'Could Not Save Dish',
              err instanceof Error ? err.message : 'Network error saving dish.',
              'error'
            );
          }
        })();
      } else {
        triggerToast('New Dish Added', `${item.name} added.`);
      }
    },
    [tenant.id, ensureCategoryId, triggerToast]
  );

  const updateMenuItem = useCallback(
    (id: string, partial: Partial<MenuItem>) => {
      const isCategoryOnly =
        partial.category !== undefined && Object.keys(partial).length === 1;
      setMenu((prev) => prev.map((m) => (m.id === id ? { ...m, ...partial } : m)));
      if (supabase && isUuid(id) && isUuid(tenant.id)) {
        const client = supabase;
        void (async () => {
          const dbPatch: Record<string, unknown> = {};
          if (partial.name !== undefined) dbPatch.name = partial.name;
          if (partial.nameUrdu !== undefined) dbPatch.name_urdu = partial.nameUrdu || null;
          if (partial.category !== undefined) {
            const categoryId = await ensureCategoryId(partial.category);
            if (categoryId) dbPatch.category_id = categoryId;
          }
          if (partial.description !== undefined) dbPatch.description = partial.description;
          if (partial.pricePKR !== undefined) dbPatch.price = partial.pricePKR;
          if (partial.available !== undefined) dbPatch.is_available = partial.available;
          if (partial.prepTime !== undefined) dbPatch.prep_time = partial.prepTime;
          if (partial.spice !== undefined) dbPatch.spice_level = partial.spice;
          if (partial.image !== undefined) dbPatch.image_url = partial.image;
          if (partial.badge !== undefined) dbPatch.badge = partial.badge || null;
          if (partial.portions !== undefined) dbPatch.portions = partial.portions;
          if (partial.addons !== undefined) dbPatch.addons = partial.addons;
          if (Object.keys(dbPatch).length > 0) {
            let { error: updErr } = await client
              .from('menu_items')
              .update(dbPatch)
              .eq('id', id)
              .eq('restaurant_id', tenant.id);
            if (
              updErr &&
              'badge' in dbPatch &&
              (updErr.code === '42703' ||
                updErr.code === 'PGRST204' ||
                (updErr.message || '').includes('badge'))
            ) {
              const fallbackPatch = { ...dbPatch };
              delete fallbackPatch.badge;
              ({ error: updErr } = await client
                .from('menu_items')
                .update(fallbackPatch)
                .eq('id', id)
                .eq('restaurant_id', tenant.id));
            }
            if (updErr) {
              triggerToast('Update Failed', updErr.message, 'error');
              return;
            }
            if (isCategoryOnly && partial.category) {
              triggerToast('Category Updated', `Moved to ${partial.category}.`);
            }
          }
        })();
      } else if (isCategoryOnly && partial.category) {
        triggerToast('Category Updated', `Moved to ${partial.category}.`);
      }
    },
    [tenant.id, ensureCategoryId, triggerToast]
  );

  const deleteMenuItem = useCallback(
    async (id: string) => {
      const prevMenu = menu;
      setMenu((prev) => prev.filter((m) => m.id !== id));
      if (supabase && isUuid(id) && isUuid(tenant.id)) {
        const { error: delErr } = await supabase
          .from('menu_items')
          .delete()
          .eq('id', id)
          .eq('restaurant_id', tenant.id);
        if (delErr) {
          setMenu(prevMenu);
          triggerToast('Delete Failed', delErr.message, 'error');
          return;
        }
      }
      triggerToast('Dish Deleted', 'Removed from menu.');
    },
    [menu, tenant.id, triggerToast]
  );

  const addCategory = useCallback(
    async (name: string, nameUrdu?: string) => {
      const clean = name.trim();
      if (!clean || !supabase || !isUuid(tenant.id)) return;
      const { data, error: insErr } = await supabase
        .from('categories')
        .insert({
          restaurant_id: tenant.id,
          name: clean,
          name_urdu: nameUrdu?.trim() || null,
          sort_order: categoryRecords.length + 1,
        })
        .select('id, restaurant_id, name, name_urdu, sort_order')
        .single();
      if (insErr) {
        triggerToast('Category Error', insErr.message, 'error');
        return;
      }
      const c = data as DbCategory;
      categoryMapRef.current.set(c.id, c.name);
      setCategoryRecords((prev) => [
        ...prev,
        { id: c.id, name: c.name, nameUrdu: c.name_urdu || undefined, sortOrder: c.sort_order },
      ]);
      triggerToast('Category Added', clean);
    },
    [tenant.id, categoryRecords.length, triggerToast]
  );

  const updateCategory = useCallback(
    async (id: string, name: string, nameUrdu?: string) => {
      const clean = name.trim();
      if (!clean || !supabase || !isUuid(id) || !isUuid(tenant.id)) return;
      const target = categoryRecords.find((c) => c.id === id);
      const prevCats = categoryRecords;
      const prevMenu = menu;

      categoryMapRef.current.set(id, clean);
      setCategoryRecords((list) =>
        list.map((c) =>
          c.id === id ? { ...c, name: clean, nameUrdu: nameUrdu?.trim() || undefined } : c
        )
      );
      if (target && target.name !== clean) {
        setMenu((list) =>
          list.map((m) => (m.category === target.name ? { ...m, category: clean } : m))
        );
      }

      const { error: updErr } = await supabase
        .from('categories')
        .update({
          name: clean,
          name_urdu: nameUrdu?.trim() || null,
        })
        .eq('id', id)
        .eq('restaurant_id', tenant.id);

      if (updErr) {
        if (target) categoryMapRef.current.set(id, target.name);
        setCategoryRecords(prevCats);
        setMenu(prevMenu);
        triggerToast('Update Category Failed', updErr.message, 'error');
        return;
      }
      triggerToast('Category Updated', clean);
    },
    [categoryRecords, menu, tenant.id, triggerToast]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      if (!supabase || !isUuid(id) || !isUuid(tenant.id)) return;
      const prev = categoryRecords;
      const removed = prev.find((c) => c.id === id);
      categoryMapRef.current.delete(id);
      setCategoryRecords((list) => list.filter((c) => c.id !== id));
      const { error: delErr } = await supabase
        .from('categories')
        .delete()
        .eq('id', id)
        .eq('restaurant_id', tenant.id);
      if (delErr) {
        if (removed) categoryMapRef.current.set(id, removed.name);
        setCategoryRecords(prev);
        triggerToast('Delete Category Failed', delErr.message, 'error');
        return;
      }
      triggerToast('Category Deleted', 'Category removed.');
    },
    [categoryRecords, tenant.id, triggerToast]
  );

  const addTable = useCallback(
    async (label: string) => {
      const clean = label.trim();
      if (!clean || !supabase || !isUuid(tenant.id)) return;
      const { data, error: insErr } = await supabase
        .from('restaurant_tables')
        .insert({ restaurant_id: tenant.id, table_label: clean, is_active: true })
        .select('id, restaurant_id, table_label, is_active')
        .single();
      if (insErr) {
        triggerToast('Table Error', insErr.message, 'error');
        return;
      }
      const t = data as DbRestaurantTable;
      setTableRecords((prev) => [...prev, { id: t.id, label: t.table_label, isActive: t.is_active }]);
      setTables((prev) => (prev.includes(t.table_label) ? prev : [...prev.filter((x) => x !== 'Takeaway'), t.table_label, 'Takeaway']));
      triggerToast('Table Added', clean);
    },
    [tenant.id, triggerToast]
  );

  const deleteTable = useCallback(
    async (id: string) => {
      if (!supabase || !isUuid(id) || !isUuid(tenant.id)) return;
      const target = tableRecords.find((t) => t.id === id);
      const prevRecords = tableRecords;
      setTableRecords((list) => list.filter((t) => t.id !== id));
      const { error: delErr } = await supabase
        .from('restaurant_tables')
        .delete()
        .eq('id', id)
        .eq('restaurant_id', tenant.id);
      if (delErr) {
        setTableRecords(prevRecords);
        triggerToast('Delete Table Failed', delErr.message, 'error');
        return;
      }
      if (target) {
        setTables((prev) => prev.filter((lbl) => lbl !== target.label));
      }
      triggerToast('Table Removed', target?.label || 'Table deleted.');
    },
    [tableRecords, tenant.id, triggerToast]
  );

  const uploadMenuImage = useCallback(
    async (file: File): Promise<string | null> => {
      if (!supabase || !isUuid(tenant.id)) return null;
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${tenant.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('menu-images')
        .upload(path, file, { upsert: false, contentType: file.type });
      if (upErr) {
        triggerToast('Image Upload Failed', upErr.message, 'error');
        return null;
      }
      const { data } = supabase.storage.from('menu-images').getPublicUrl(path);
      return data.publicUrl;
    },
    [tenant.id, triggerToast]
  );

  const setAllAvailability = useCallback(
    (available: boolean) => {
      setMenu((prev) => prev.map((m) => ({ ...m, available })));
      triggerToast(
        available ? 'All Dishes In Stock' : 'All Dishes Sold Out',
        'Customer QR menus updated live.'
      );
      if (supabase && isUuid(tenant.id)) {
        void supabase
          .from('menu_items')
          .update({ is_available: available })
          .eq('restaurant_id', tenant.id);
      }
    },
    [tenant.id, triggerToast]
  );

  const importMenuItems = useCallback(
    (rows: Omit<MenuItem, 'id'>[], mode: ImportMode): ImportResult => {
      const result: ImportResult = { added: 0, updated: 0, skipped: 0 };
      const batchId = Date.now();
      const index = new Map(menu.map((m, i) => [dishKey(m.name, m.category), i]));
      const next = [...menu];
      const created: MenuItem[] = [];

      rows.forEach((row, n) => {
        const key = dishKey(row.name, row.category);
        const at = index.get(key);
        if (at !== undefined) {
          if (mode === 'update') {
            next[at] = {
              ...next[at],
              pricePKR: row.pricePKR,
              priceAED: row.priceAED,
              description: row.description || next[at].description,
              prepTime: row.prepTime,
              spice: row.spice,
            };
            result.updated += 1;
            if (supabase && isUuid(next[at].id) && isUuid(tenant.id)) {
              void supabase
                .from('menu_items')
                .update({
                  price: row.pricePKR,
                  description: row.description || next[at].description,
                  prep_time: row.prepTime,
                  spice_level: row.spice,
                })
                .eq('id', next[at].id)
                .eq('restaurant_id', tenant.id);
            }
          } else {
            result.skipped += 1;
          }
          return;
        }
        created.push({ ...row, id: `imp-${batchId}-${n}` });
        index.set(key, next.length + created.length - 1);
        result.added += 1;
      });

      setMenu([...created, ...next]);

      if (supabase && isUuid(tenant.id) && created.length > 0) {
        const client = supabase;
        void (async () => {
          const catIdMap = new Map<string, string | null>();
          for (const item of created) {
            const key = item.category.trim().toLowerCase();
            if (!catIdMap.has(key)) {
              catIdMap.set(key, await ensureCategoryId(item.category));
            }
          }
          const { error: impErr } = await client.from('menu_items').insert(
            created.map((item) => ({
              restaurant_id: tenant.id,
              category_id: catIdMap.get(item.category.trim().toLowerCase()) ?? null,
              name: item.name,
              description: item.description,
              price: item.pricePKR,
              portions: item.portions || [],
              addons: item.addons || [],
              prep_time: item.prepTime,
              spice_level: item.spice,
              image_url: item.image,
              is_popular: item.popular,
              is_available: item.available,
            }))
          );
          if (impErr) {
            triggerToast('Import Sync Failed', impErr.message, 'error');
          }
        })();
      }

      triggerToast(
        'Menu Import Complete',
        `${result.added} added • ${result.updated} updated • ${result.skipped} skipped`
      );
      return result;
    },
    [menu, tenant.id, ensureCategoryId, triggerToast]
  );

  const categories = useMemo(() => {
    const present = new Set([
      ...categoryRecords.map((c) => c.name),
      ...menu.map((m) => m.category),
    ]);
    return ['All', ...Array.from(present)];
  }, [categoryRecords, menu]);

  const effectiveIsLoading = isLoading || (isUuid(tenant.id) && loadedTenantId !== tenant.id);

  const value = useMemo<MenuContextValue>(
    () => ({
      menu,
      categories,
      categoryRecords,
      tables,
      tableRecords,
      isLoading: effectiveIsLoading,
      error,
      refetch,
      toggleMenuAvailability,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      addCategory,
      updateCategory,
      deleteCategory,
      addTable,
      deleteTable,
      uploadMenuImage,
      setAllAvailability,
      importMenuItems,
    }),
    [
      menu,
      categories,
      categoryRecords,
      tables,
      tableRecords,
      effectiveIsLoading,
      error,
      refetch,
      toggleMenuAvailability,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      addCategory,
      updateCategory,
      deleteCategory,
      addTable,
      deleteTable,
      uploadMenuImage,
      setAllAvailability,
      importMenuItems,
    ]
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export function useMenu() {
  const ctx = useContext(MenuContext);
  if (!ctx) {
    throw new Error('useMenu must be used within a MenuProvider');
  }
  return ctx;
}
