'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  Building2,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  ShieldCheck,
  Plus,
  Pencil,
  Upload,
  Check,
  X,
  Database,
  Globe,
  Palette,
  QrCode,
  Trash2,
} from 'lucide-react';
import {
  useTenant,
  FeatureFlags,
  TenantConfig,
  CurrencyCode,
} from '@/features/tenants';
import { isSupabaseConfigured, supabase } from '@/shared/lib/supabase';
import { AgencyFooter } from '@/shared/components/ui';

const FEATURE_FLAG_LABELS: Record<keyof FeatureFlags, { label: string; desc: string }> = {
  enable_portions: {
    label: 'Half / Full Portions',
    desc: 'Allow dishes to offer size/portion variants',
  },
  enable_addons: {
    label: 'Dish Add-Ons & Modifiers',
    desc: 'Extra cheese, garlic naan, raita, dips',
  },
  enable_delivery: {
    label: 'Delivery Orders',
    desc: 'Enable delivery order type alongside dine-in',
  },
  enable_split_bill: {
    label: 'POS Split Billing',
    desc: 'Allow counter cashiers to split table bills',
  },
  dual_language_urdu: {
    label: 'Urdu Dual-Language',
    desc: 'Render Nastaliq Urdu dish names on QR menu',
  },
};

const CURRENCIES: CurrencyCode[] = ['PKR', 'AED', 'GBP', 'USD'];

const COLOR_PRESETS = [
  { name: 'Karobar Navy', primary: '#0B2559', accent: '#059669', surface: '#F4F8FB' },
  { name: 'Lahore Crimson', primary: '#991B1B', accent: '#D97706', surface: '#FFFBEB' },
  { name: 'Dubai Teal', primary: '#0F766E', accent: '#059669', surface: '#F0FDFA' },
  { name: 'Royal Charcoal', primary: '#1E293B', accent: '#EA580C', surface: '#F8FAFC' },
  { name: 'Emerald Bistro', primary: '#065F46', accent: '#D97706', surface: '#ECFDF5' },
];

interface TenantFormState {
  id?: string;
  name: string;
  slug: string;
  tagline: string;
  city: string;
  logoText: string;
  logoUrl: string;
  primary: string;
  accent: string;
  surface: string;
  currency: CurrencyCode;
  taxRate: number;
  serviceChargeRate: number;
  whatsapp: string;
  isActive: boolean;
  featureFlags: FeatureFlags;
}

const EMPTY_FORM: TenantFormState = {
  name: '',
  slug: '',
  tagline: 'Authentic Dining & Smart QR Ordering',
  city: 'Lahore, Pakistan',
  logoText: 'KJ',
  logoUrl: '',
  primary: '#0B2559',
  accent: '#059669',
  surface: '#F4F8FB',
  currency: 'PKR',
  taxRate: 16,
  serviceChargeRate: 0,
  whatsapp: '923116343478',
  isActive: true,
  featureFlags: {
    enable_portions: true,
    enable_addons: true,
    enable_delivery: true,
    enable_split_bill: true,
    dual_language_urdu: true,
  },
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function AgencySuperAdminPage() {
  const {
    tenants,
    tenant,
    dataSource,
    setTenantId,
    toggleFeatureFlag,
    updateTenant,
    addTenant,
    triggerToast,
  } = useTenant();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TenantFormState>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSlugTouched(false);
    setModalOpen(true);
  };

  const openEditModal = (t: TenantConfig) => {
    setEditingId(t.id);
    setForm({
      id: t.id,
      name: t.name,
      slug: t.slug,
      tagline: t.tagline,
      city: t.city,
      logoText: t.logoText,
      logoUrl: t.logoUrl || '',
      primary: t.primary,
      accent: t.accent,
      surface: t.surface,
      currency: t.currency,
      taxRate: t.taxRate,
      serviceChargeRate: t.serviceChargeRate,
      whatsapp: t.whatsapp,
      isActive: t.isActive,
      featureFlags: { ...t.featureFlags },
    });
    setSlugTouched(true);
    setModalOpen(true);
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      triggerToast('Invalid File', 'Please select a PNG, JPG, SVG, or WebP image.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      triggerToast('File Too Large', 'Logo image must be under 2 MB.', 'error');
      return;
    }

    setUploadingLogo(true);
    try {
      // Try uploading to Supabase Storage bucket 'logos' if configured, otherwise fallback to Data URL
      if (supabase) {
        const ext = file.name.split('.').pop() || 'png';
        const path = `tenant-logos/${form.slug || 'brand'}-${Date.now()}.${ext}`;
        const { data, error } = await supabase.storage
          .from('logos')
          .upload(path, file, { upsert: true });

        if (!error && data) {
          const { data: pub } = supabase.storage.from('logos').getPublicUrl(data.path);
          if (pub?.publicUrl) {
            setForm((prev) => ({ ...prev, logoUrl: pub.publicUrl }));
            setUploadingLogo(false);
            triggerToast('Logo Uploaded', 'Saved to Supabase Storage.');
            return;
          }
        }
      }

      // Instant local Data URL fallback (works offline & without storage buckets)
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setForm((prev) => ({ ...prev, logoUrl: reader.result as string }));
          triggerToast('Logo Attached', 'Brand logo preview ready.');
        }
        setUploadingLogo(false);
      };
      reader.onerror = () => {
        setUploadingLogo(false);
        triggerToast('Upload Error', 'Could not read the image file.', 'error');
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingLogo(false);
    }
  };

  const handleSaveTenant = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const cleanSlug = slugify(form.slug || cleanName);
    if (!cleanName || !cleanSlug) {
      triggerToast('Missing Details', 'Restaurant Name and URL Slug are required.', 'error');
      return;
    }

    const duplicateSlug = tenants.some(
      (t) => t.slug === cleanSlug && t.id !== editingId
    );
    if (duplicateSlug) {
      triggerToast(
        'Duplicate Slug',
        `A tenant with slug "/m/${cleanSlug}" already exists.`,
        'error'
      );
      return;
    }

    const payload: TenantConfig = {
      id: editingId || cleanSlug,
      slug: cleanSlug,
      name: cleanName,
      tagline: form.tagline.trim() || 'Smart Digital Dining & POS',
      city: form.city.trim() || 'Lahore, Pakistan',
      logoText: (form.logoText.trim() || initialsFrom(cleanName)).slice(0, 3).toUpperCase(),
      logoUrl: form.logoUrl.trim() || undefined,
      primary: form.primary,
      accent: form.accent,
      surface: form.surface,
      currency: form.currency,
      taxRate: Math.max(0, Math.min(100, Number(form.taxRate) || 0)),
      serviceChargeRate: Math.max(0, Math.min(100, Number(form.serviceChargeRate) || 0)),
      whatsapp: form.whatsapp.trim() || '923116343478',
      featureFlags: { ...form.featureFlags },
      isActive: form.isActive,
    };

    if (editingId) {
      updateTenant(editingId, payload);
      triggerToast(
        `${payload.name} Updated`,
        `White-label branding & tax settings saved.`
      );
    } else {
      addTenant(payload);
      setTenantId(payload.id);
      triggerToast(
        `New Client Onboarded: ${payload.name}`,
        `Live at /m/${payload.slug} (${payload.currency}).`
      );
    }

    setModalOpen(false);
  };

  const activeCount = tenants.filter((t) => t.isActive).length;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-sm shadow-sm"
              style={{ backgroundColor: '#0B2559' }}
            >
              KJ
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Karobar Jadeed Super Admin
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                  <ShieldCheck className="w-3 h-3" /> Level 1 Agency Control
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    dataSource === 'supabase'
                      ? 'bg-sky-50 text-sky-700 border-sky-200'
                      : isSupabaseConfigured
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  <Database className="w-3 h-3" />
                  {dataSource === 'supabase'
                    ? 'Supabase Realtime Live'
                    : isSupabaseConfigured
                    ? 'Supabase Ready (Demo Seed Fallback)'
                    : 'Local Demo Mode'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Multi-Tenant White-Label Brand Onboarding, Logos, Currencies & Feature-Flag Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: '#059669' }}
            >
              <Plus className="w-4 h-4" />
              <span>Onboard Client Restaurant</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: tenant.primary }}
            >
              <span>Open Live Workspace</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Agency Summary Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500">Total White-Label Clients</span>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{tenants.length}</p>
              <span className="text-[11px] font-semibold text-emerald-600">
                {activeCount} Active • {tenants.length - activeCount} Suspended
              </span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500">Active Workspace Brand</span>
              <p className="text-lg font-extrabold text-slate-900 mt-1 truncate">{tenant.name}</p>
              <span className="text-[11px] font-semibold text-slate-500">
                /m/{tenant.slug} • {tenant.currency} ({tenant.taxRate}% Tax)
              </span>
            </div>
            <div
              className="w-11 h-11 rounded-2xl text-white font-extrabold flex items-center justify-center shrink-0 overflow-hidden"
              style={{ backgroundColor: tenant.primary }}
            >
              {tenant.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={tenant.logoUrl} alt={tenant.name} className="w-full h-full object-cover" />
              ) : (
                tenant.logoText
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500">Supported Currencies</span>
              <p className="text-lg font-extrabold text-slate-900 mt-1">PKR • AED • GBP • USD</p>
              <span className="text-[11px] font-semibold text-slate-500">
                Instant per-tenant tax & service charge
              </span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Tenant Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {tenants.map((t) => {
            const isSelected = t.id === tenant.id;
            return (
              <div
                key={t.id}
                className={`bg-white rounded-3xl p-5 border shadow-sm flex flex-col justify-between transition-all ${
                  isSelected ? 'ring-2 border-transparent' : 'border-slate-200'
                }`}
                style={
                  isSelected
                    ? ({ '--tw-ring-color': t.primary } as React.CSSProperties)
                    : {}
                }
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-extrabold text-sm shrink-0 overflow-hidden shadow-sm"
                        style={{ backgroundColor: t.primary }}
                      >
                        {t.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={t.logoUrl}
                            alt={`${t.name} logo`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          t.logoText
                        )}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-extrabold text-sm text-slate-900 truncate">
                          {t.name}
                        </h2>
                        <p className="text-[11px] text-slate-500 truncate">
                          /m/{t.slug} • {t.city}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => openEditModal(t)}
                        aria-label={`Edit ${t.name}`}
                        className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                        title="Edit Logo, Colors & Tax"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          updateTenant(t.id, { isActive: !t.isActive });
                          triggerToast(
                            `${t.name} Status Updated`,
                            `Tenant marked as ${!t.isActive ? 'Active' : 'Suspended'}.`
                          );
                        }}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                          t.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {t.isActive ? 'ACTIVE' : 'SUSPENDED'}
                      </button>
                    </div>
                  </div>

                  {/* Quick Inline Brand Palette, Currency & Tax Controls */}
                  <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs mb-4">
                    <div>
                      <label className="text-[10px] text-slate-400 font-bold block">
                        Primary Color
                      </label>
                      <div className="flex items-center gap-1.5 mt-1">
                        <input
                          type="color"
                          aria-label={`${t.name} primary color`}
                          value={t.primary}
                          onChange={(e) => updateTenant(t.id, { primary: e.target.value })}
                          className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="font-mono font-bold text-[11px] uppercase">
                          {t.primary}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 font-bold block">
                        Accent Color
                      </label>
                      <div className="flex items-center gap-1.5 mt-1">
                        <input
                          type="color"
                          aria-label={`${t.name} accent color`}
                          value={t.accent}
                          onChange={(e) => updateTenant(t.id, { accent: e.target.value })}
                          className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="font-mono font-bold text-[11px] uppercase">
                          {t.accent}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 font-bold block">
                        Currency / Tax
                      </label>
                      <div className="flex items-center gap-1 mt-1">
                        <select
                          aria-label={`${t.name} currency`}
                          value={t.currency}
                          onChange={(e) =>
                            updateTenant(t.id, { currency: e.target.value as CurrencyCode })
                          }
                          className="bg-white border border-slate-200 rounded px-1 py-0.5 text-[11px] font-extrabold text-slate-800"
                        >
                          {CURRENCIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <span className="text-[11px] font-extrabold text-slate-700">
                          {t.taxRate}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Feature Flags Controls */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Tenant Feature Flags
                    </p>
                    {(Object.keys(FEATURE_FLAG_LABELS) as Array<keyof FeatureFlags>).map(
                      (flagKey) => {
                        const enabled = t.featureFlags[flagKey];
                        return (
                          <div
                            key={flagKey}
                            className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0"
                          >
                            <span className="text-xs font-semibold text-slate-700">
                              {FEATURE_FLAG_LABELS[flagKey].label}
                            </span>
                            <button
                              onClick={() => {
                                toggleFeatureFlag(t.id, flagKey);
                                triggerToast(
                                  `Feature Flag Updated`,
                                  `${FEATURE_FLAG_LABELS[flagKey].label} toggled for ${t.name}.`
                                );
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                                enabled
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {enabled ? (
                                <>
                                  <ToggleRight className="w-3.5 h-3.5" /> Enabled
                                </>
                              ) : (
                                <>
                                  <ToggleLeft className="w-3.5 h-3.5" /> Disabled
                                </>
                              )}
                            </button>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <Link
                    href={`/m/${t.slug}`}
                    className="py-2.5 px-3 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center gap-1.5 transition"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>QR Menu</span>
                  </Link>

                  <button
                    onClick={() => setTenantId(t.id)}
                    className="py-2.5 px-3 rounded-xl text-xs font-extrabold text-white shadow-sm transition hover:opacity-95 flex items-center justify-center gap-1.5"
                    style={{ backgroundColor: t.primary }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isSelected ? 'Active Brand' : 'Activate'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* ==================================================================== */}
      {/* CREATE / EDIT WHITE-LABEL RESTAURANT MODAL                           */}
      {/* ==================================================================== */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Restaurant Tenant' : 'Onboard New Restaurant Tenant'}
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
            <div
              className="px-6 py-4 text-white flex items-center justify-between"
              style={{ backgroundColor: form.primary }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-sm overflow-hidden shadow-inner"
                  style={{ backgroundColor: form.accent }}
                >
                  {form.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.logoUrl} alt="Logo preview" className="w-full h-full object-cover" />
                  ) : (
                    form.logoText || initialsFrom(form.name)
                  )}
                </div>
                <div>
                  <h2 className="font-extrabold text-base">
                    {editingId ? `Edit ${form.name}` : 'Onboard New White-Label Restaurant'}
                  </h2>
                  <p className="text-xs text-white/80">
                    Configure brand identity, logo, colors, currency, GST & feature flags
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTenant} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
              {/* Identity & Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Restaurant Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name,
                        slug: slugTouched ? prev.slug : slugify(name),
                        logoText: initialsFrom(name),
                      }));
                    }}
                    placeholder="e.g., Peshawar Namkeen House"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    QR Menu URL Slug (/m/[slug]) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }));
                    }}
                    placeholder="peshawar-namkeen"
                    className="w-full px-3.5 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Brand Tagline
                  </label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
                    placeholder="Traditional Charsi Tikka & Rosh"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    City / Branch Location
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                    placeholder="Gulberg III, Lahore"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              {/* Logo Upload & Initials */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">
                    White-Label Logo & Badge
                  </span>
                  {form.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      <Trash2 className="w-3 h-3" /> Remove Logo
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingLogo}
                      className="w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 bg-white hover:bg-slate-50 text-xs font-extrabold text-slate-700 flex items-center justify-center gap-2"
                    >
                      <Upload className="w-4 h-4 text-slate-500" />
                      <span>{uploadingLogo ? 'Uploading…' : 'Upload Logo Image'}</span>
                    </button>
                  </div>

                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={form.logoUrl}
                      onChange={(e) => setForm((prev) => ({ ...prev, logoUrl: e.target.value }))}
                      placeholder="Or paste image URL (https://...)"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      maxLength={3}
                      value={form.logoText}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, logoText: e.target.value.toUpperCase() }))
                      }
                      placeholder="KJ"
                      title="Fallback Initials"
                      className="w-full px-2.5 py-2 text-xs font-extrabold text-center bg-white border border-slate-200 rounded-xl focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Brand Colors & Presets */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                    <Palette className="w-4 h-4 text-slate-500" /> Brand Color Theme
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            primary: preset.primary,
                            accent: preset.accent,
                            surface: preset.surface,
                          }))
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-700 hover:border-slate-400"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: preset.primary }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: preset.accent }}
                        />
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block">Primary</span>
                      <span className="text-xs font-mono font-bold">{form.primary}</span>
                    </div>
                    <input
                      type="color"
                      value={form.primary}
                      onChange={(e) => setForm((prev) => ({ ...prev, primary: e.target.value }))}
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block">Accent</span>
                      <span className="text-xs font-mono font-bold">{form.accent}</span>
                    </div>
                    <input
                      type="color"
                      value={form.accent}
                      onChange={(e) => setForm((prev) => ({ ...prev, accent: e.target.value }))}
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block">Surface</span>
                      <span className="text-xs font-mono font-bold">{form.surface}</span>
                    </div>
                    <input
                      type="color"
                      value={form.surface}
                      onChange={(e) => setForm((prev) => ({ ...prev, surface: e.target.value }))}
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Currency, Tax, Service Charge & WhatsApp */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Currency</label>
                  <select
                    value={form.currency}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, currency: e.target.value as CurrencyCode }))
                    }
                    className="w-full px-3 py-2 text-xs font-extrabold border border-slate-200 rounded-xl bg-white"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tax / GST (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={form.taxRate}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, taxRate: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service Charge (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={form.serviceChargeRate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        serviceChargeRate: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={form.whatsapp}
                    onChange={(e) => setForm((prev) => ({ ...prev, whatsapp: e.target.value }))}
                    placeholder="923116343478"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Per-Restaurant Feature Flags */}
              <div className="space-y-2">
                <span className="block text-xs font-extrabold text-slate-800">
                  Per-Restaurant Feature Flags
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(FEATURE_FLAG_LABELS) as Array<keyof FeatureFlags>).map((flag) => {
                    const enabled = form.featureFlags[flag];
                    return (
                      <button
                        key={flag}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            featureFlags: {
                              ...prev.featureFlags,
                              [flag]: !prev.featureFlags[flag],
                            },
                          }))
                        }
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition ${
                          enabled
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-extrabold text-slate-800">
                            {FEATURE_FLAG_LABELS[flag].label}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {FEATURE_FLAG_LABELS[flag].desc}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                            enabled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {enabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-md flex items-center gap-1.5 hover:opacity-95"
                  style={{ backgroundColor: form.accent }}
                >
                  <Check className="w-4 h-4" />
                  <span>{editingId ? 'Save Brand Changes' : 'Create & Launch Tenant'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AgencyFooter />
    </>
  );
}
