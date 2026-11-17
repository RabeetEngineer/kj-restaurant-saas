'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from 'react';
import { MenuItem } from './types';
import { INITIAL_MENU, CATEGORIES, TABLES } from './constants';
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

interface MenuContextValue {
  menu: MenuItem[];
  categories: string[];
  tables: string[];
  toggleMenuAvailability: (id: string) => void;
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (id: string, partial: Partial<MenuItem>) => void;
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
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU);
  const [tables, setTables] = useState<string[]>(TABLES);
  const { tenant, triggerToast } = useTenant();

  // Load menu & tables from Supabase PostgreSQL + subscribe to Realtime changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let cancelled = false;
    const categoryMap = new Map<string, string>();

    const loadMenuAndTables = async () => {
      try {
        // 1. Categories
        const catQuery = client
          .from('categories')
          .select('*')
          .order('sort_order', { ascending: true });
        if (isUuid(tenant.id)) {
          catQuery.eq('restaurant_id', tenant.id);
        }
        const { data: catData } = await catQuery;
        if (Array.isArray(catData)) {
          (catData as DbCategory[]).forEach((c) => categoryMap.set(c.id, c.name));
        }

        // 2. Menu Items
        const itemQuery = client.from('menu_items').select('*');
        if (isUuid(tenant.id)) {
          itemQuery.eq('restaurant_id', tenant.id);
        }
        const { data: itemData, error: itemError } = await itemQuery;

        if (!cancelled) {
          if (!itemError && Array.isArray(itemData) && itemData.length > 0) {
            const mapped = (itemData as DbMenuItem[]).map((row) =>
              mapDbMenuItemToMenuItem(row, categoryMap)
            );
            setMenu(mapped);
          } else {
            // Automatic fallback to demo menu if table is empty
            setMenu(INITIAL_MENU);
          }
        }

        // 3. Restaurant Tables
        const tblQuery = client
          .from('restaurant_tables')
          .select('*')
          .eq('is_active', true);
        if (isUuid(tenant.id)) {
          tblQuery.eq('restaurant_id', tenant.id);
        }
        const { data: tblData, error: tblError } = await tblQuery;

        if (!cancelled) {
          if (!tblError && Array.isArray(tblData) && tblData.length > 0) {
            const labels = (tblData as DbRestaurantTable[]).map((t) => t.table_label);
            setTables(labels.includes('Takeaway') ? labels : [...labels, 'Takeaway']);
          } else {
            setTables(TABLES);
          }
        }
      } catch {
        // Automatic fallback to demo mode on network/schema error
        if (!cancelled) {
          setMenu(INITIAL_MENU);
          setTables(TABLES);
        }
      }
    };

    void loadMenuAndTables();

    // Realtime subscription on menu_items so "Sold Out" toggles sync instantly
    const channel = client
      .channel(`realtime-menu-${tenant.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'menu_items' },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new as DbMenuItem;
            if (isUuid(tenant.id) && row.restaurant_id && row.restaurant_id !== tenant.id) {
              return;
            }
            const mapped = mapDbMenuItemToMenuItem(row, categoryMap);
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
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [tenant.id]);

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
          if (supabase && isUuid(id)) {
            void supabase
              .from('menu_items')
              .update({ is_available: nextState })
              .eq('id', id);
          }
          return { ...m, available: nextState };
        })
      );
    },
    [triggerToast]
  );

  const addMenuItem = useCallback(
    (item: Omit<MenuItem, 'id'>) => {
      const tempId = `m${Date.now()}`;
      const newItem: MenuItem = {
        ...item,
        id: tempId,
      };
      setMenu((prev) => [newItem, ...prev]);
      triggerToast('New Dish Added', `${item.name} is now live on the QR Menu.`);

      if (supabase && isUuid(tenant.id)) {
        void (async () => {
          try {
            const { data, error } = await supabase
              .from('menu_items')
              .insert({
                restaurant_id: tenant.id,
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
              })
              .select('*')
              .single();
            if (!error && data) {
              const dbRow = data as DbMenuItem;
              setMenu((prev) =>
                prev.map((m) => (m.id === tempId ? { ...m, id: dbRow.id } : m))
              );
            }
          } catch {
            // keep local item
          }
        })();
      }
    },
    [tenant.id, triggerToast]
  );

  const updateMenuItem = useCallback((id: string, partial: Partial<MenuItem>) => {
    setMenu((prev) => prev.map((m) => (m.id === id ? { ...m, ...partial } : m)));
    if (supabase && isUuid(id)) {
      const dbPatch: Record<string, unknown> = {};
      if (partial.name !== undefined) dbPatch.name = partial.name;
      if (partial.description !== undefined) dbPatch.description = partial.description;
      if (partial.pricePKR !== undefined) dbPatch.price = partial.pricePKR;
      if (partial.available !== undefined) dbPatch.is_available = partial.available;
      if (partial.prepTime !== undefined) dbPatch.prep_time = partial.prepTime;
      if (partial.spice !== undefined) dbPatch.spice_level = partial.spice;
      if (Object.keys(dbPatch).length > 0) {
        void supabase.from('menu_items').update(dbPatch).eq('id', id);
      }
    }
  }, []);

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
            if (supabase && isUuid(next[at].id)) {
              void supabase
                .from('menu_items')
                .update({
                  price: row.pricePKR,
                  description: row.description || next[at].description,
                  prep_time: row.prepTime,
                  spice_level: row.spice,
                })
                .eq('id', next[at].id);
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
        void supabase.from('menu_items').insert(
          created.map((item) => ({
            restaurant_id: tenant.id,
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
      }

      triggerToast(
        'Menu Import Complete',
        `${result.added} added • ${result.updated} updated • ${result.skipped} skipped`
      );
      return result;
    },
    [menu, tenant.id, triggerToast]
  );

  const categories = useMemo(() => {
    const present = new Set(menu.map((m) => m.category));
    const known = CATEGORIES.filter((c) => c !== 'All' && present.has(c));
    const extra = Array.from(present).filter((c) => !CATEGORIES.includes(c));
    return ['All', ...known, ...extra];
  }, [menu]);

  const value = useMemo<MenuContextValue>(
    () => ({
      menu,
      categories,
      tables,
      toggleMenuAvailability,
      addMenuItem,
      updateMenuItem,
      setAllAvailability,
      importMenuItems,
    }),
    [
      menu,
      categories,
      tables,
      toggleMenuAvailability,
      addMenuItem,
      updateMenuItem,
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
