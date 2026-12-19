'use client';

import React, { useMemo, useState } from 'react';
import {
  FolderPlus,
  Pencil,
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import {
  FALLBACK_DISH_IMAGE,
  MenuAddon,
  MenuItem,
  MenuPortion,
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
  onDeleteCategory,
  onUploadImage,
}: MenuCatalogManagerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [stock, setStock] = useState<StockFilter>('all');

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryUrdu, setNewCategoryUrdu] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  // Dish CRUD Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [dishName, setDishName] = useState('');
  const [dishUrdu, setDishUrdu] = useState('');
  const [dishCategory, setDishCategory] = useState('Signature Karahi & BBQ');
  const [dishPrice, setDishPrice] = useState('0');
  const [dishPrep, setDishPrep] = useState('15 mins');
  const [dishSpice, setDishSpice] = useState('Medium');
  const [dishDesc, setDishDesc] = useState('');
  const [dishImage, setDishImage] = useState('');
  const [portions, setPortions] = useState<MenuPortion[]>([]);
  const [addons, setAddons] = useState<MenuAddon[]>([]);

  const inStockCount = menu.filter((m) => m.available).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.filter(
      (m) =>
        (category === 'All' || m.category === category) &&
        (stock === 'all' || (stock === 'in' ? m.available : !m.available)) &&
        (q === '' || m.name.toLowerCase().includes(q))
    );
  }, [menu, query, category, stock]);

  const openNewDishDrawer = () => {
    setEditingItem(null);
    setDishName('');
    setDishUrdu('');
    setDishCategory(categories.find((c) => c !== 'All') || 'Main Course');
    setDishPrice('0');
    setDishPrep('15 mins');
    setDishSpice('Medium');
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
    <div className="space-y-5">
      {/* Category CRUD Card */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Menu Categories</h3>
          <p className="text-xs text-slate-500">
            {categoryRecords.length} database categories configured.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {categoryRecords.length === 0 ? (
            <p className="text-xs text-slate-400">No categories created yet.</p>
          ) : (
            categoryRecords.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-800"
              >
                <span>{c.name}</span>
                {c.nameUrdu && (
                  <span className="font-urdu text-slate-500" dir="rtl">
                    {c.nameUrdu}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void onDeleteCategory(c.id)}
                  aria-label={`Delete category ${c.name}`}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Category name (e.g., BBQ Platters)"
            aria-label="New category name"
            className="flex-1 px-3.5 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
          <input
            type="text"
            dir="rtl"
            value={newCategoryUrdu}
            onChange={(e) => setNewCategoryUrdu(e.target.value)}
            placeholder="اردو نام (اختیاری)"
            aria-label="New category Urdu name"
            className="font-urdu sm:w-48 px-3.5 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
          <button
            type="button"
            disabled={!newCategoryName.trim()}
            onClick={() => {
              void onAddCategory(newCategoryName, newCategoryUrdu);
              setNewCategoryName('');
              setNewCategoryUrdu('');
            }}
            className="min-h-[44px] px-4 rounded-xl bg-brand-primary text-brand-on-primary text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Dish Catalog & CRUD */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Menu Dishes &amp; Availability
            </h3>
            <p className="text-xs text-slate-500">
              {inStockCount} in stock • {menu.length - inStockCount} sold out.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openNewDishDrawer}
              className="px-4 min-h-[44px] rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
              style={{
                backgroundColor: 'var(--tenant-primary, #0B2559)',
                color: 'var(--tenant-on-primary, #FFFFFF)',
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Add Dish</span>
            </button>
            <button
              type="button"
              onClick={() => onSetAllAvailability(true)}
              className="px-3 min-h-[44px] rounded-xl text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
            >
              All in stock
            </button>
            <button
              type="button"
              onClick={() => onSetAllAvailability(false)}
              className="px-3 min-h-[44px] rounded-xl text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
            >
              All sold out
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes..."
              aria-label="Search dishes"
              className="w-full pl-9 pr-3 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="px-3 min-h-[44px] text-xs font-bold border border-slate-200 rounded-xl bg-white"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All categories' : c}
              </option>
            ))}
          </select>
          <select
            value={stock}
            onChange={(e) => setStock(e.target.value as StockFilter)}
            aria-label="Filter by stock status"
            className="px-3 min-h-[44px] text-xs font-bold border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All stock</option>
            <option value="in">In stock</option>
            <option value="out">Sold out</option>
          </select>
        </div>

        {menu.length === 0 ? (
          <EmptyState
            icon={<Utensils className="w-6 h-6" />}
            title="No dishes in menu"
            description="Add your first dish manually or import your menu via CSV."
            action={
              <button
                type="button"
                onClick={openNewDishDrawer}
                className="px-4 min-h-[44px] rounded-xl bg-brand-primary text-brand-on-primary text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add First Dish
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100 max-h-[30rem] overflow-y-auto pr-1">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_DISH_IMAGE;
                    }}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                      {item.name}
                    </p>
                    {item.nameUrdu && (
                      <p className="font-urdu text-xs text-slate-500 truncate" dir="rtl">
                        {item.nameUrdu}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 tabular-nums">
                      {item.category} •{' '}
                      <span className="font-bold text-slate-700">
                        {formatMoney(getItemPrice(item))}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditDishDrawer(item)}
                    aria-label={`Edit ${item.name}`}
                    className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteMenuItem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="w-11 h-11 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleAvailability(item.id)}
                    aria-pressed={item.available}
                    className={`flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-extrabold transition ${
                      item.available
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {item.available ? (
                      <>
                        <ToggleRight className="w-4 h-4" /> In Stock
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-4 h-4" /> Sold Out
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Dish Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-stretch sm:justify-end"
          onClick={() => setDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? 'Edit Dish' : 'Add Dish'}
        >
          <form
            onSubmit={handleSaveDish}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-none h-[90vh] sm:h-full shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingItem ? `Edit ${editingItem.name}` : 'Add New Dish'}
              </h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close dish drawer"
                className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Dish Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Urdu Dish Name (.font-urdu)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={dishUrdu}
                  onChange={(e) => setDishUrdu(e.target.value)}
                  placeholder="مٹن شنواری کڑاہی"
                  className="font-urdu w-full px-3 min-h-[44px] text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dish-category-input" className="block text-xs font-bold text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    id="dish-category-input"
                    type="text"
                    list="dish-category-options"
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value)}
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                  <datalist id="dish-category-options">
                    {categoryRecords.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Base Price ({tenant.currency}) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Prep Time
                  </label>
                  <input
                    type="text"
                    value={dishPrep}
                    onChange={(e) => setDishPrep(e.target.value)}
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Spice Level
                  </label>
                  <input
                    type="text"
                    value={dishSpice}
                    onChange={(e) => setDishSpice(e.target.value)}
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Dish Image (Upload to Supabase Storage or paste URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={dishImage}
                    onChange={(e) => setDishImage(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                  <label className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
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
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">
                    Portion Variants ({portions.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPortions((p) => [...p, { label: 'Full', pricePKR: 0, priceAED: 0 }])
                    }
                    className="text-xs font-extrabold text-brand-primary hover:underline"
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
                      className="flex-1 px-2.5 min-h-[38px] text-xs bg-white border border-slate-200 rounded-lg"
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
                      className="w-24 px-2.5 min-h-[38px] text-xs bg-white border border-slate-200 rounded-lg tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setPortions((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove portion"
                      className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add-ons Builder */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">
                    Add-Ons ({addons.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAddons((a) => [...a, { label: 'Extra Cheese', pricePKR: 0, priceAED: 0 }])
                    }
                    className="text-xs font-extrabold text-brand-primary hover:underline"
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
                      className="flex-1 px-2.5 min-h-[38px] text-xs bg-white border border-slate-200 rounded-lg"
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
                      className="w-24 px-2.5 min-h-[38px] text-xs bg-white border border-slate-200 rounded-lg tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setAddons((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove add-on"
                      className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 safe-bottom">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-brand-accent text-brand-on-accent text-xs font-extrabold shadow-sm"
              >
                {editingItem ? 'Save Dish Changes' : 'Create Dish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
