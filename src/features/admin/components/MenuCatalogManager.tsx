'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import {
  DISH_BADGE_OPTIONS,
  FALLBACK_DISH_IMAGE,
  MenuAddon,
  MenuItem,
  MenuPortion,
  getCategoryBadgeStyle,
  priceFromCurrency,
} from '@/features/menu';
import type { CategoryRecord } from '@/features/menu/MenuContext';
import { EmptyState } from '@/shared/components/ui/states';

type StockFilter = 'all' | 'in' | 'out';

interface MenuCatalogManagerProps {
  tenant: TenantConfig;
  menu: MenuItem[];
  categories: string[];
  categoryRecords: CategoryRecord[];
  getItemPrice: (item: MenuItem) => number;
  formatMoney: (amount: number) => string;
  onToggleAvailability: (id: string) => void;
  onSetAllAvailability: (available: boolean) => void;
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateMenuItem: (id: string, partial: Partial<MenuItem>) => void;
  onDeleteMenuItem: (id: string) => Promise<void>;
  onAddCategory: (name: string, nameUrdu?: string) => Promise<void>;
  onUpdateCategory?: (id: string, name: string, nameUrdu?: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onUploadImage: (file: File) => Promise<string | null>;
}

export function MenuCatalogManager({
  tenant,
  menu,
  categories,
  categoryRecords,
  getItemPrice,
  formatMoney,
  onToggleAvailability,
  onSetAllAvailability,
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onUploadImage,
}: MenuCatalogManagerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [stock, setStock] = useState<StockFilter>('all');
  const [activeView, setActiveView] = useState<'items' | 'categories'>('items');
  const [catSearch, setCatSearch] = useState('');
  const [selectedCatName, setSelectedCatName] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [categoryPicker, setCategoryPicker] = useState<{
    itemId: string;
    currentCategory: string;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!categoryPicker) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-cat-picker-root="true"]')) return;
      setCategoryPicker(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCategoryPicker(null);
      }
    };
    const onScroll = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-cat-picker-menu="true"]')) return;
      setCategoryPicker(null);
    };
    const onResize = () => setCategoryPicker(null);

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [categoryPicker]);

  const handleToggleCategoryPicker = (
    e: React.MouseEvent<HTMLButtonElement>,
    item: MenuItem
  ) => {
    if (categoryPicker?.itemId === item.id) {
      setCategoryPicker(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const openUpward = rect.bottom + 250 > window.innerHeight;
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - 228));
    const top = openUpward ? rect.top - 6 : rect.bottom + 6;
    setCategoryPicker({
      itemId: item.id,
      currentCategory: item.category,
      top,
      left,
      openUpward,
    });
  };

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryUrdu, setNewCategoryUrdu] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [dishName, setDishName] = useState('');
  const [dishUrdu, setDishUrdu] = useState('');
  const [dishCategory, setDishCategory] = useState('Signature Karahi & BBQ');
  const [dishPrice, setDishPrice] = useState('0');
  const [dishPrep, setDishPrep] = useState('15 mins');
  const [dishSpice, setDishSpice] = useState('Medium');
  const [dishBadge, setDishBadge] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishImage, setDishImage] = useState('');
  const [portions, setPortions] = useState<MenuPortion[]>([]);
  const [addons, setAddons] = useState<MenuAddon[]>([]);

  const inStockCount = menu.filter((m) => m.available).length;
  const soldOutCount = menu.length - inStockCount;
  const inStockPct = menu.length > 0 ? Math.round((inStockCount / menu.length) * 100) : 0;

  const categoryCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of menu) {
      map[m.category] = (map[m.category] || 0) + 1;
    }
    return map;
  }, [menu]);

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categoryRecords;
    return categoryRecords.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.nameUrdu ? c.nameUrdu.includes(catSearch.trim()) : false)
    );
  }, [categoryRecords, catSearch]);

  const assignableCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ name: string; nameUrdu?: string }> = [];
    for (const c of categoryRecords) {
      const key = c.name.trim().toLowerCase();
      if (!key || key === 'all' || seen.has(key)) continue;
      seen.add(key);
      list.push({ name: c.name, nameUrdu: c.nameUrdu });
    }
    for (const m of menu) {
      const key = m.category.trim().toLowerCase();
      if (!key || key === 'all' || seen.has(key)) continue;
      seen.add(key);
      list.push({ name: m.category });
    }
    return list;
  }, [categoryRecords, menu]);

  const splitDishes = useMemo(() => {
    if (selectedCatName === 'All') return menu;
    return menu.filter((m) => m.category === selectedCatName);
  }, [menu, selectedCatName]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rawQ = query.trim();
    return menu.filter(
      (m) =>
        (category === 'All' || m.category === category) &&
        (stock === 'all' || (stock === 'in' ? m.available : !m.available)) &&
        (q === '' ||
          m.name.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          (m.nameUrdu ? m.nameUrdu.includes(rawQ) : false))
    );
  }, [menu, query, category, stock]);

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((item) => selectedIds.has(item.id));

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const item of filtered) next.delete(item.id);
      } else {
        for (const item of filtered) next.add(item.id);
      }
      return next;
    });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkSetAvailability = (available: boolean) => {
    for (const id of Array.from(selectedIds)) {
      const item = menu.find((m) => m.id === id);
      if (item && item.available !== available) {
        onToggleAvailability(id);
      }
    }
    setSelectedIds(new Set());
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    try {
      for (const id of Array.from(selectedIds)) {
        await onDeleteMenuItem(id);
      }
      setSelectedIds(new Set());
    } finally {
      setBulkDeleting(false);
    }
  };

  const openNewDishDrawer = () => {
    setEditingItem(null);
    setDishName('');
    setDishUrdu('');
    setDishCategory(categories.find((c) => c !== 'All') || 'Main Course');
    setDishPrice('0');
    setDishPrep('15 mins');
    setDishSpice('Medium');
    setDishBadge('');
    setDishDesc('');
    setDishImage('');
    setPortions([]);
    setAddons([]);
    setDrawerOpen(true);
  };

  const openEditDishDrawer = (item: MenuItem) => {
    setEditingItem(item);
    setDishName(item.name);
    setDishUrdu(item.nameUrdu || '');
    setDishCategory(item.category);
    setDishPrice(String(getItemPrice(item)));
    setDishPrep(item.prepTime);
    setDishSpice(item.spice);
    setDishBadge(item.badge || '');
    setDishDesc(item.description);
    setDishImage(item.image);
    setPortions(item.portions ?? []);
    setAddons(item.addons ?? []);
    setDrawerOpen(true);
  };

  const handleSaveDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    const numericPrice = Math.max(0, Number(dishPrice) || 0);
    const { pricePKR, priceAED } = priceFromCurrency(numericPrice, tenant.currency);

    const payload: Omit<MenuItem, 'id'> = {
      name: dishName.trim(),
      nameUrdu: dishUrdu.trim() || undefined,
      category: dishCategory.trim() || 'Main Course',
      pricePKR,
      priceAED,
      prepTime: dishPrep.trim() || '15 mins',
      spice: dishSpice.trim() || 'Medium',
      popular: editingItem?.popular ?? false,
      available: editingItem?.available ?? true,
      badge: dishBadge.trim() || undefined,
      description: dishDesc.trim() || 'Freshly prepared in our kitchen.',
      image: dishImage.trim() || FALLBACK_DISH_IMAGE,
      portions: portions.length > 0 ? portions : undefined,
      addons: addons.length > 0 ? addons : undefined,
    };

    if (editingItem) {
      onUpdateMenuItem(editingItem.id, payload);
    } else {
      onAddMenuItem(payload);
    }
    setDrawerOpen(false);
  };

  return (
    <div className="space-y-2.5">
      {/* Unified Menu & Categories Card */}
      <div className="bg-white dark:bg-[#14201B] rounded-[15px] border border-[#CFDAD2] dark:border-[#25372E] shadow-[0_2px_12px_-4px_rgba(16,58,45,0.08)] overflow-hidden">
        {/* Row 1: View Switcher + Compact Inline Stat Chips + Primary Action */}
        <div className="px-3.5 py-2 border-b border-[#EDF1EC] dark:border-[#25372E] flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-[#F7FAF8] to-white dark:from-[#1A2922] dark:to-[#14201B]">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="inline-flex items-center p-0.5 rounded-full bg-[#EFF3EF] dark:bg-[#0D1512] border border-[#CFDAD2] dark:border-[#25372E]">
              <button
                type="button"
                onClick={() => setActiveView('items')}
                className={`h-7 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                  activeView === 'items'
                    ? 'bg-[#0F6B4E] text-white shadow-[0_3px_10px_-3px_rgba(15,107,78,0.45)]'
                    : 'text-[#55665E] dark:text-[#9AA89F] hover:text-[#14231C]'
                }`}
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>Menu Items</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none tabular-nums ${
                    activeView === 'items' ? 'bg-white/20 text-white' : 'bg-[#E1E8E3] text-[#55665E]'
                  }`}
                >
                  {menu.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('categories')}
                className={`h-7 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                  activeView === 'categories'
                    ? 'bg-[#0F6B4E] text-white shadow-[0_3px_10px_-3px_rgba(15,107,78,0.45)]'
                    : 'text-[#55665E] dark:text-[#9AA89F] hover:text-[#14231C]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Categories</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none tabular-nums ${
                    activeView === 'categories' ? 'bg-white/20 text-white' : 'bg-[#E1E8E3] text-[#55665E]'
                  }`}
                >
                  {categoryRecords.length}
                </span>
              </button>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1.5">
              <span className="h-7 px-2.5 rounded-full bg-[#F4F7F5] dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] text-[11px] font-semibold text-[#42524A] dark:text-[#9AA89F] inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                <Utensils className="w-3 h-3 text-[#0F6B4E]" />
                <span>Items</span>
                <strong className="text-[#14231C] dark:text-[#F2F5F0]">{menu.length}</strong>
              </span>
              <span className="h-7 px-2.5 rounded-full bg-[#F4F7F5] dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] text-[11px] font-semibold text-[#42524A] dark:text-[#9AA89F] inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                <Layers className="w-3 h-3 text-[#1E5B6B]" />
                <span>Categories</span>
                <strong className="text-[#14231C] dark:text-[#F2F5F0]">{categoryRecords.length}</strong>
              </span>
              <button
                type="button"
                onClick={() => setStock((s) => (s === 'in' ? 'all' : 'in'))}
                aria-pressed={stock === 'in'}
                title="Filter available dishes"
                className={`h-7 px-2.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap transition bg-[#E7F3EC] text-[#26845B] border-[#C3E2CF] hover:bg-[#D8EDE1] ${
                  stock === 'in' ? 'ring-2 ring-[#26845B]/35' : ''
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#26845B]" />
                <span>Available</span>
                <strong>{inStockCount}</strong>
                <span className="opacity-80">({inStockPct}%)</span>
              </button>
              <button
                type="button"
                onClick={() => setStock((s) => (s === 'out' ? 'all' : 'out'))}
                aria-pressed={stock === 'out'}
                title="Filter sold out dishes"
                className={`h-7 px-2.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap transition bg-[#FBEAEA] text-[#B94848] border-[#F0CDCD] hover:bg-[#F5D9D9] ${
                  stock === 'out' ? 'ring-2 ring-[#B94848]/35' : ''
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#B94848]" />
                <span>Sold Out</span>
                <strong>{soldOutCount}</strong>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={openNewDishDrawer}
              className="h-8 px-3.5 rounded-full bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_12px_-4px_rgba(15,107,78,0.5)] transition whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Dish</span>
            </button>
          </div>
        </div>

        {activeView === 'items' ? (
          <div className="px-3.5 pt-2.5 pb-3.5 space-y-2.5">
            {/* Row 2: Compact Filter & Bulk Stock Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dishes (English or Urdu)..."
                  aria-label="Search dishes"
                  className="w-full h-8 pl-9 pr-3 text-xs bg-[#F6F9F6] dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] rounded-full text-[#14231C] dark:text-[#F2F5F0] placeholder:text-[#929E97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E]"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by category"
                className="h-8 px-3 text-xs font-semibold border border-[#DCE5DE] dark:border-[#25372E] rounded-full bg-white dark:bg-[#0D1512] text-[#14231C] dark:text-[#F2F5F0] focus:outline-none focus:border-[#0F6B4E]"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
              <select
                value={stock}
                onChange={(e) => setStock(e.target.value as StockFilter)}
                aria-label="Filter by stock status"
                className="h-8 px-3 text-xs font-semibold border border-[#DCE5DE] dark:border-[#25372E] rounded-full bg-white dark:bg-[#0D1512] text-[#14231C] dark:text-[#F2F5F0] focus:outline-none focus:border-[#0F6B4E]"
              >
                <option value="all">All Status</option>
                <option value="in">Available</option>
                <option value="out">Sold Out</option>
              </select>
              <div className="flex items-center gap-1.5 ml-auto shrink-0">
                <button
                  type="button"
                  onClick={() => onSetAllAvailability(true)}
                  className="h-8 px-3 rounded-full text-[11px] font-semibold bg-[#E7F3EC] text-[#26845B] border border-[#C3E2CF] hover:bg-[#D8EDE1] transition whitespace-nowrap"
                >
                  All In Stock
                </button>
                <button
                  type="button"
                  onClick={() => onSetAllAvailability(false)}
                  className="h-8 px-3 rounded-full text-[11px] font-semibold bg-[#FBEAEA] text-[#B94848] border border-[#F0CDCD] hover:bg-[#F5D9D9] transition whitespace-nowrap"
                >
                  All Sold Out
                </button>
              </div>
            </div>

            {/* Bulk Action Bar (appears when 1+ rows are checked) */}
            {selectedIds.size > 0 && (
              <div className="px-3.5 py-2 rounded-[11px] bg-[#E8F3EE] dark:bg-[#172A23] border border-[#B8D7C7] dark:border-[#264739] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F6B4E] dark:text-[#6EE7B7] tabular-nums">
                  {selectedIds.size} {selectedIds.size === 1 ? 'dish' : 'dishes'} selected
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={() => handleBulkSetAvailability(true)}
                    className="h-7 px-2.5 rounded-full bg-white dark:bg-[#14201B] border border-[#C3E2CF] text-[#26845B] text-[11px] font-semibold hover:bg-[#E7F3EC] transition"
                  >
                    Mark Available
                  </button>
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={() => handleBulkSetAvailability(false)}
                    className="h-7 px-2.5 rounded-full bg-white dark:bg-[#14201B] border border-[#F0CDCD] text-[#B94848] text-[11px] font-semibold hover:bg-[#FBEAEA] transition"
                  >
                    Mark Sold Out
                  </button>
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={() => void handleBulkDelete()}
                    className="h-7 px-2.5 rounded-full bg-[#B94848] hover:bg-[#9B3B3B] text-white text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                    {bulkDeleting ? 'Deleting...' : 'Delete Selected'}
                  </button>
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={() => setSelectedIds(new Set())}
                    className="h-7 px-2 rounded-full text-[11px] font-semibold text-[#55665E] hover:text-[#14231C] transition"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {/* High-Density Menu Items Table */}
            {menu.length === 0 ? (
              <EmptyState
                icon={<Utensils className="w-6 h-6" />}
                title="No dishes in menu"
                description="Add your first dish manually or import your menu via CSV."
                action={
                  <button
                    type="button"
                    onClick={openNewDishDrawer}
                    className="px-4 h-9 rounded-full bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add First Dish
                  </button>
                }
              />
            ) : filtered.length === 0 ? (
              <div className="py-10 text-center rounded-[12px] border border-dashed border-[#D6E0D9] dark:border-[#25372E] bg-[#F8FAF8] dark:bg-[#0D1512]">
                <p className="text-xs font-semibold text-[#64736B]">No dishes match your filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-[12px] border border-[#E3EAE5] dark:border-[#25372E]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F6F9F6] dark:bg-[#0D1512] border-b border-[#E3EAE5] dark:border-[#25372E] text-[10.5px] font-bold uppercase tracking-wider text-[#64736B] dark:text-[#9AA89F]">
                      <th className="pl-3.5 pr-1 py-2.5 w-9">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          aria-label="Select all visible dishes"
                          className="w-3.5 h-3.5 rounded border-[#CBD6CE] accent-[#0F6B4E] cursor-pointer"
                        />
                      </th>
                      <th className="px-2.5 py-2.5 w-14">Image</th>
                      <th className="px-3.5 py-2.5">Dish Name (EN)</th>
                      <th className="px-3.5 py-2.5 text-right">Dish Name (UR)</th>
                      <th className="px-3.5 py-2.5">Category</th>
                      <th className="px-3.5 py-2.5 text-right">Price</th>
                      <th className="px-3.5 py-2.5 text-center">Status</th>
                      <th className="px-3.5 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF1EC] dark:divide-[#25372E] text-xs">
                    {filtered.map((item) => {
                      const catStyle = getCategoryBadgeStyle(item.category);
                      const CatIcon = catStyle.Icon;
                      const isChecked = selectedIds.has(item.id);
                      return (
                      <tr
                        key={item.id}
                        className={`transition ${
                          isChecked
                            ? 'bg-[#EDF6F1] dark:bg-[#172A23]/80'
                            : 'bg-white dark:bg-[#14201B] hover:bg-[#F5F9F6] dark:hover:bg-[#1B2A23]/60'
                        }`}
                      >
                        <td className="pl-3.5 pr-1 py-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectOne(item.id)}
                            aria-label={`Select ${item.name}`}
                            className="w-3.5 h-3.5 rounded border-[#CBD6CE] accent-[#0F6B4E] cursor-pointer"
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = FALLBACK_DISH_IMAGE;
                            }}
                            className="w-10 h-10 rounded-[10px] object-cover border border-[#DCE5DE] dark:border-[#25372E] bg-[#EDF1EA]"
                          />
                        </td>
                        <td className="px-3.5 py-2 font-bold text-[#14231C] dark:text-[#F2F5F0] whitespace-nowrap">
                          {item.name}
                        </td>
                        <td className="px-3.5 py-2 text-right">
                          {item.nameUrdu ? (
                            <span
                              dir="rtl"
                              className="font-urdu text-[15px] leading-[1.6] text-[#1E3028] dark:text-[#DCE6DF]"
                            >
                              {item.nameUrdu}
                            </span>
                          ) : (
                            <span className="text-[#A1AAA2]">—</span>
                          )}
                        </td>
                        <td className="px-3.5 py-2 whitespace-nowrap">
                          <button
                            type="button"
                            data-cat-picker-root="true"
                            onClick={(e) => handleToggleCategoryPicker(e, item)}
                            title="Click to change category"
                            aria-label={`Change category for ${item.name} (currently ${item.category})`}
                            aria-expanded={categoryPicker?.itemId === item.id}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10.5px] font-semibold hover:brightness-95 active:scale-[0.98] transition cursor-pointer ${catStyle.cls}`}
                          >
                            <CatIcon className="w-3 h-3 shrink-0" />
                            <span>{item.category}</span>
                            <ChevronDown className="w-2.5 h-2.5 opacity-70 shrink-0" />
                          </button>
                        </td>
                        <td className="px-3.5 py-2 text-right font-extrabold text-[#14231C] dark:text-[#F2F5F0] tabular-nums whitespace-nowrap">
                          {formatMoney(getItemPrice(item))}
                        </td>
                        <td className="px-3.5 py-2 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onToggleAvailability(item.id)}
                            aria-pressed={item.available}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition ${
                              item.available
                                ? 'bg-[#E7F3EC] text-[#26845B] border-[#C3E2CF] hover:bg-[#D8EDE1]'
                                : 'bg-[#FBEAEA] text-[#B94848] border-[#F0CDCD] hover:bg-[#F5D9D9]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.available ? 'bg-[#26845B]' : 'bg-[#B94848]'
                              }`}
                            />
                            {item.available ? 'Available' : 'Sold Out'}
                          </button>
                        </td>
                        <td className="px-3.5 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditDishDrawer(item)}
                              aria-label={`Edit ${item.name}`}
                              title="Edit dish"
                              className="w-8 h-8 rounded-[8px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-[#55665E] hover:text-[#0F6B4E] hover:border-[#9EC4B3] hover:bg-[#E6F1EB]/60 inline-flex items-center justify-center transition"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteMenuItem(item.id)}
                              aria-label={`Delete ${item.name}`}
                              title="Delete dish"
                              className="w-8 h-8 rounded-[8px] border border-[#F0CDCD] dark:border-[#4B2A2A] bg-white dark:bg-[#0D1512] text-[#B94848] hover:bg-[#FBEAEA] inline-flex items-center justify-center transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* Split Categories View (SimpleQR inspired) */
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#EDF1EC] dark:divide-[#25372E]">
            {/* Left: Categories Rail + Add Form */}
            <div className="lg:col-span-4 p-4 space-y-3 bg-[#FAFBF9] dark:bg-[#111B16]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#73837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="Search categories..."
                  aria-label="Search categories"
                  className="w-full h-9 pl-9 pr-3 text-xs bg-white dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] rounded-full focus:outline-none focus:border-[#0F6B4E]"
                />
              </div>

              <div className="space-y-1 max-h-[300px] overflow-y-auto pr-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedCatName('All')}
                  className={`w-full px-3 py-2 rounded-[10px] border text-left flex items-center justify-between gap-2 transition ${
                    selectedCatName === 'All'
                      ? 'bg-[#E6F1EB] border-[#9EC4B3] text-[#0E2F24]'
                      : 'bg-white dark:bg-[#14201B] border-[#E3EAE5] dark:border-[#25372E] text-[#14231C] dark:text-[#F2F5F0] hover:bg-[#F3F6F3]'
                  }`}
                >
                  <span className="text-xs font-bold">All Categories</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/80 text-[#0F6B4E] text-[10px] font-bold tabular-nums">
                    {menu.length}
                  </span>
                </button>

                {filteredCategories.map((c) => {
                  const active = selectedCatName === c.name;
                  const isEditing = editingCatId === c.id;
                  const count = categoryCountMap[c.name] ?? 0;
                  const catStyle = getCategoryBadgeStyle(c.name);
                  const CatIcon = catStyle.Icon;
                  return (
                    <div
                      key={c.id}
                      className={`px-2.5 py-2 rounded-[10px] border flex items-center gap-2 transition ${
                        isEditing
                          ? 'bg-[#FAF6EE] border-[#EAD3AC]'
                          : active
                          ? 'bg-[#E6F1EB] border-[#9EC4B3] text-[#0E2F24]'
                          : 'bg-white dark:bg-[#14201B] border-[#E3EAE5] dark:border-[#25372E] hover:bg-[#F3F6F3]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedCatName(c.name)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      >
                        <span
                          className={`w-7 h-7 rounded-[8px] border flex items-center justify-center shrink-0 ${catStyle.cls}`}
                        >
                          <CatIcon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#14231C] dark:text-[#F2F5F0] truncate">
                            {c.name}
                          </p>
                          {c.nameUrdu && (
                            <p
                              dir="rtl"
                              className="font-urdu text-[13px] leading-[1.45] text-[#283C33] dark:text-[#C7D4CC] text-right"
                            >
                              {c.nameUrdu}
                            </p>
                          )}
                        </div>
                      </button>
                      <span className="px-1.5 py-0.5 rounded-full bg-[#EDF2EE] text-[#4C5E55] text-[10px] font-bold tabular-nums shrink-0">
                        {count}
                      </span>
                      {onUpdateCategory && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(c.id);
                            setNewCategoryName(c.name);
                            setNewCategoryUrdu(c.nameUrdu || '');
                          }}
                          aria-label={`Edit category ${c.name}`}
                          title="Edit category"
                          className="w-7 h-7 rounded-[7px] text-[#55665E] hover:text-[#0F6B4E] hover:bg-[#E6F1EB] flex items-center justify-center shrink-0 transition"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (editingCatId === c.id) {
                            setEditingCatId(null);
                            setNewCategoryName('');
                            setNewCategoryUrdu('');
                          }
                          void onDeleteCategory(c.id);
                        }}
                        aria-label={`Delete category ${c.name}`}
                        title="Delete category"
                        className="w-7 h-7 rounded-[7px] text-[#8E9B93] hover:text-[#B94848] hover:bg-[#FBEAEA] flex items-center justify-center shrink-0 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#E3EAE5] dark:border-[#25372E] space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold text-[#14231C] dark:text-[#F2F5F0]">
                    {editingCatId ? 'Edit Category' : 'Add New Category'}
                  </p>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(null);
                        setNewCategoryName('');
                        setNewCategoryUrdu('');
                      }}
                      className="text-[10.5px] font-semibold text-[#64736B] hover:text-[#14231C]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="English name (e.g., BBQ Platters)"
                  aria-label="New category name"
                  className="w-full h-9 px-3 text-xs bg-white dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] rounded-[9px] focus:outline-none focus:border-[#0F6B4E]"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={newCategoryUrdu}
                  onChange={(e) => setNewCategoryUrdu(e.target.value)}
                  placeholder="اردو نام (اختیاری)"
                  aria-label="New category Urdu name"
                  className="font-urdu w-full h-9 px-3 text-[14px] leading-[1.55] bg-white dark:bg-[#0D1512] border border-[#DCE5DE] dark:border-[#25372E] rounded-[9px] focus:outline-none focus:border-[#0F6B4E]"
                />
                <button
                  type="button"
                  disabled={!newCategoryName.trim()}
                  onClick={() => {
                    if (editingCatId && onUpdateCategory) {
                      void onUpdateCategory(editingCatId, newCategoryName, newCategoryUrdu);
                      if (selectedCatName !== 'All') setSelectedCatName(newCategoryName.trim());
                      setEditingCatId(null);
                    } else {
                      void onAddCategory(newCategoryName, newCategoryUrdu);
                    }
                    setNewCategoryName('');
                    setNewCategoryUrdu('');
                  }}
                  className="w-full h-9 rounded-[9px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
                >
                  {editingCatId ? (
                    <>
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  ) : (
                    <>
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>Add Category</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right: Items in Selected Category */}
            <div className="lg:col-span-8 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {selectedCatName !== 'All' && (() => {
                    const hdrStyle = getCategoryBadgeStyle(selectedCatName);
                    const HdrIcon = hdrStyle.Icon;
                    return (
                      <span
                        className={`w-8 h-8 rounded-[9px] border flex items-center justify-center shrink-0 ${hdrStyle.cls}`}
                      >
                        <HdrIcon className="w-4 h-4" />
                      </span>
                    );
                  })()}
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-[#14231C] dark:text-[#F2F5F0] truncate">
                      {selectedCatName === 'All' ? 'All Menu Items' : selectedCatName}
                    </h4>
                    <p className="text-[11px] text-[#64736B] tabular-nums">
                      {splitDishes.length} {splitDishes.length === 1 ? 'dish' : 'dishes'}
                    </p>
                  </div>
                </div>
              </div>

              {splitDishes.length === 0 ? (
                <div className="py-10 text-center rounded-[12px] border border-dashed border-[#D6E0D9] bg-[#F8FAF8]">
                  <p className="text-xs font-semibold text-[#64736B]">
                    No dishes in this category yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
                  {splitDishes.map((item) => {
                    const dishCatStyle = getCategoryBadgeStyle(item.category);
                    const DishCatIcon = dishCatStyle.Icon;
                    return (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-[12px] border border-[#E3EAE5] dark:border-[#25372E] bg-white dark:bg-[#0D1512] hover:border-[#9EC4B3] flex items-center justify-between gap-3 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-11 h-11 rounded-[10px] object-cover border border-[#DCE5DE] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#14231C] dark:text-[#F2F5F0] truncate">
                            {item.name}
                          </p>
                          {item.nameUrdu && (
                            <p
                              dir="rtl"
                              className="font-urdu text-[13.5px] leading-[1.45] text-[#283C33] dark:text-[#DCE6DF]"
                            >
                              {item.nameUrdu}
                            </p>
                          )}
                          <p className="text-[11px] font-bold text-[#0F6B4E] tabular-nums">
                            {formatMoney(getItemPrice(item))}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-cat-picker-root="true"
                          onClick={(e) => handleToggleCategoryPicker(e, item)}
                          title="Click to change category"
                          aria-label={`Change category for ${item.name} (currently ${item.category})`}
                          aria-expanded={categoryPicker?.itemId === item.id}
                          className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-semibold hover:brightness-95 active:scale-[0.98] transition cursor-pointer ${dishCatStyle.cls}`}
                        >
                          <DishCatIcon className="w-3 h-3 shrink-0" />
                          <span className="max-w-[100px] truncate">{item.category}</span>
                          <ChevronDown className="w-2.5 h-2.5 opacity-70 shrink-0" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditDishDrawer(item)}
                          className="h-8 px-2.5 rounded-[8px] border border-[#DCE5DE] text-[11px] font-semibold text-[#14231C] hover:border-[#9EC4B3] hover:text-[#0F6B4E] inline-flex items-center gap-1 transition"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteMenuItem(item.id)}
                          className="w-8 h-8 rounded-[8px] border border-[#F0CDCD] text-[#B94848] hover:bg-[#FBEAEA] inline-flex items-center justify-center transition"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Dish Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[120] bg-[#0B221B]/50 backdrop-blur-[3px] flex items-end sm:items-stretch sm:justify-end"
          onClick={() => setDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? 'Edit Dish' : 'Add Dish'}
        >
          <form
            onSubmit={handleSaveDish}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white dark:bg-[#14201B] rounded-t-[22px] sm:rounded-none h-[90vh] sm:h-full shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] flex flex-col overflow-hidden border-l border-[#DCE5DE] dark:border-[#25372E]"
          >
            <div className="px-5 py-4 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
                {editingItem ? `Edit ${editingItem.name}` : 'Add New Dish'}
              </h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close dish drawer"
                className="w-9 h-9 rounded-[10px] bg-[#F6F7F3] border border-[#E3E8DF] text-[#68736C] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#202C26] mb-1">
                  Dish Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px] focus:outline-none focus:border-[#176B52]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202C26] mb-1">
                  Urdu Dish Name (.font-urdu)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={dishUrdu}
                  onChange={(e) => setDishUrdu(e.target.value)}
                  placeholder="مٹن شنواری کڑاہی"
                  className="font-urdu w-full px-3 min-h-[42px] text-[16px] leading-[1.7] border border-[#D2DAD0] rounded-[10px] focus:outline-none focus:border-[#176B52]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dish-category-input" className="block text-xs font-semibold text-[#202C26] mb-1">
                    Category
                  </label>
                  <input
                    id="dish-category-input"
                    type="text"
                    list="dish-category-options"
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value)}
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px]"
                  />
                  <datalist id="dish-category-options">
                    {categoryRecords.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] mb-1">
                    Base Price ({tenant.currency}) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px] tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] mb-1">
                    Prep Time
                  </label>
                  <input
                    type="text"
                    value={dishPrep}
                    onChange={(e) => setDishPrep(e.target.value)}
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] mb-1">
                    Spice Level
                  </label>
                  <input
                    type="text"
                    value={dishSpice}
                    onChange={(e) => setDishSpice(e.target.value)}
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px]"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="dish-badge-select"
                  className="block text-xs font-semibold text-[#202C26] mb-1"
                >
                  Dish Badge / Highlight <span className="font-normal text-[#68736C]">(optional)</span>
                </label>
                <select
                  id="dish-badge-select"
                  value={dishBadge}
                  onChange={(e) => setDishBadge(e.target.value)}
                  className="w-full px-3 min-h-[42px] text-xs font-semibold border border-[#D2DAD0] rounded-[10px] bg-white focus:outline-none focus:border-[#176B52]"
                >
                  <option value="">None</option>
                  {DISH_BADGE_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202C26] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#D2DAD0] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202C26] mb-1">
                  Dish Image (Upload to Supabase Storage or paste URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={dishImage}
                    onChange={(e) => setDishImage(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px]"
                  />
                  <label className="min-h-[42px] px-3.5 rounded-[10px] bg-[#EDF1EA] hover:bg-[#E3E8DF] text-[#202C26] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <span>{uploadingImg ? 'Uploading…' : 'Upload File'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={uploadingImg}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingImg(true);
                        const url = await onUploadImage(file);
                        setUploadingImg(false);
                        if (url) setDishImage(url);
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Portions Builder */}
              <div className="p-3 rounded-[12px] bg-[#F6F7F3] border border-[#E3E8DF] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#202C26]">
                    Portion Variants ({portions.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPortions((p) => [...p, { label: 'Full', pricePKR: 0, priceAED: 0 }])
                    }
                    className="text-xs font-bold text-[#176B52] hover:underline"
                  >
                    + Add Portion
                  </button>
                </div>
                {portions.map((p, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={p.label}
                      onChange={(e) =>
                        setPortions((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, label: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Label (e.g. Half)"
                      className="flex-1 px-2.5 min-h-[38px] text-xs bg-white border border-[#D2DAD0] rounded-[9px]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={tenant.currency === 'AED' ? p.priceAED : p.pricePKR}
                      onChange={(e) => {
                        const dual = priceFromCurrency(
                          Number(e.target.value) || 0,
                          tenant.currency
                        );
                        setPortions((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, ...dual } : row))
                        );
                      }}
                      className="w-24 px-2.5 min-h-[38px] text-xs bg-white border border-[#D2DAD0] rounded-[9px] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setPortions((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove portion"
                      className="w-9 h-9 rounded-[9px] bg-[#F9EAEA] text-[#C45454] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add-ons Builder */}
              <div className="p-3 rounded-[12px] bg-[#F6F7F3] border border-[#E3E8DF] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#202C26]">
                    Add-Ons ({addons.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAddons((a) => [...a, { label: 'Extra Cheese', pricePKR: 0, priceAED: 0 }])
                    }
                    className="text-xs font-bold text-[#176B52] hover:underline"
                  >
                    + Add Modifier
                  </button>
                </div>
                {addons.map((a, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={a.label}
                      onChange={(e) =>
                        setAddons((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, label: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Label"
                      className="flex-1 px-2.5 min-h-[38px] text-xs bg-white border border-[#D2DAD0] rounded-[9px]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={tenant.currency === 'AED' ? a.priceAED : a.pricePKR}
                      onChange={(e) => {
                        const dual = priceFromCurrency(
                          Number(e.target.value) || 0,
                          tenant.currency
                        );
                        setAddons((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, ...dual } : row))
                        );
                      }}
                      className="w-24 px-2.5 min-h-[38px] text-xs bg-white border border-[#D2DAD0] rounded-[9px] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setAddons((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove add-on"
                      className="w-9 h-9 rounded-[9px] bg-[#F9EAEA] text-[#C45454] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-[#E3E8DF] bg-[#F6F7F3] flex items-center justify-end gap-2 safe-bottom">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[42px] px-4 rounded-[10px] bg-white border border-[#D2DAD0] text-xs font-semibold text-[#202C26]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold shadow-card transition"
              >
                {editingItem ? 'Save Dish Changes' : 'Create Dish'}
              </button>
            </div>
          </form>
        </div>
      )}
      {mounted &&
        categoryPicker &&
        createPortal(
          <div
            data-cat-picker-root="true"
            role="listbox"
            aria-label="Change dish category"
            style={{
              left: categoryPicker.left,
              ...(categoryPicker.openUpward
                ? { bottom: window.innerHeight - categoryPicker.top }
                : { top: categoryPicker.top }),
            }}
            className="fixed z-[130] w-52 bg-white dark:bg-[#14201B] rounded-[13px] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_18px_40px_-12px_rgba(16,58,45,0.28)] py-1.5"
          >
            <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64736B] dark:text-[#9AA89F]">
              Change Category
            </p>
            <div
              data-cat-picker-menu="true"
              className="max-h-56 overflow-y-auto px-1.5 space-y-0.5"
            >
              {assignableCategories.map((opt) => {
                const isCurrent =
                  opt.name.trim().toLowerCase() ===
                  categoryPicker.currentCategory.trim().toLowerCase();
                const optStyle = getCategoryBadgeStyle(opt.name);
                const OptIcon = optStyle.Icon;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    role="option"
                    aria-selected={isCurrent}
                    onClick={() => {
                      if (opt.name !== categoryPicker.currentCategory) {
                        onUpdateMenuItem(categoryPicker.itemId, { category: opt.name });
                      }
                      setCategoryPicker(null);
                    }}
                    className={`w-full px-2 py-1.5 rounded-[9px] text-left flex items-center gap-2 transition ${
                      isCurrent
                        ? 'bg-[#E6F1EB] dark:bg-[#1B2E26] text-[#0F6B4E] dark:text-[#6EE7B7]'
                        : 'text-[#14231C] dark:text-[#F2F5F0] hover:bg-[#F3F6F3] dark:hover:bg-[#1B2A23]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-[7px] border flex items-center justify-center shrink-0 ${optStyle.cls}`}
                    >
                      <OptIcon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-tight truncate">{opt.name}</p>
                      {opt.nameUrdu && (
                        <p
                          dir="rtl"
                          className="font-urdu text-[12px] leading-[1.5] text-[#2D4238] dark:text-[#C7D4CC] text-right overflow-visible"
                        >
                          {opt.nameUrdu}
                        </p>
                      )}
                    </div>
                    {isCurrent && <Check className="w-3.5 h-3.5 text-[#0F6B4E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
