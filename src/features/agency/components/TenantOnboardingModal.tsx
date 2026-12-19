'use client';

import React, { useEffect, useState } from 'react';
import { Palette, ShieldCheck, Upload, X } from 'lucide-react';
import {
  CurrencyCode,
  FeatureFlags,
  MenuThemeId,
  STOREFRONT_THEMES,
  TenantConfig,
} from '@/features/tenants';
import { supabase } from '@/shared/lib/supabase';

const CURRENCIES: CurrencyCode[] = ['PKR', 'AED', 'GBP', 'USD'];

const COLOR_PRESETS = [
  { name: 'Karobar Navy', primary: '#0B2559', accent: '#059669', surface: '#F4F8FB' },
  { name: 'Lahore Crimson', primary: '#991B1B', accent: '#D97706', surface: '#FFFBEB' },
  { name: 'Dubai Teal', primary: '#0F766E', accent: '#059669', surface: '#F0FDFA' },
  { name: 'Royal Charcoal', primary: '#1E293B', accent: '#EA580C', surface: '#F8FAFC' },
];

interface TenantOnboardingModalProps {
  open: boolean;
  editingTenant: TenantConfig | null;
  onClose: () => void;
  onSave: (tenant: TenantConfig, isEdit: boolean) => void;
}

export function TenantOnboardingModal({
  open,
  editingTenant,
  onClose,
  onSave,
}: TenantOnboardingModalProps) {
  const [tab, setTab] = useState<'brand' | 'account'>('brand');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('Authentic Dining & Smart QR Ordering');
  const [city, setCity] = useState('Lahore, Pakistan');
  const [primary, setPrimary] = useState('#0B2559');
  const [accent, setAccent] = useState('#059669');
  const [surface, setSurface] = useState('#F4F8FB');
  const [currency, setCurrency] = useState<CurrencyCode>('PKR');
  const [taxRate, setTaxRate] = useState(16);
  const [serviceChargeRate, setServiceChargeRate] = useState(0);
  const [whatsapp, setWhatsapp] = useState('923116343478');
  const [menuTheme, setMenuTheme] = useState<MenuThemeId>('qsr');
  const [enableTableQr, setEnableTableQr] = useState(true);
  const [enablePosKds, setEnablePosKds] = useState(true);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags>({
    enable_portions: true,
    enable_addons: true,
    enable_delivery: true,
    enable_split_bill: true,
    dual_language_urdu: true,
  });

  const [logoUrl, setLogoUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');

  useEffect(() => {
    setTab('brand');
    if (editingTenant) {
      setName(editingTenant.name);
      setSlug(editingTenant.slug);
      setTagline(editingTenant.tagline);
      setCity(editingTenant.city);
      setPrimary(editingTenant.primary);
      setAccent(editingTenant.accent);
      setSurface(editingTenant.surface);
      setCurrency(editingTenant.currency);
      setTaxRate(editingTenant.taxRate);
      setServiceChargeRate(editingTenant.serviceChargeRate);
      setWhatsapp(editingTenant.whatsapp);
      setMenuTheme(editingTenant.menuTheme);
      setEnableTableQr(editingTenant.enableTableQr);
      setEnablePosKds(editingTenant.enablePosKds);
      setFeatureFlags(editingTenant.featureFlags);
      setLogoUrl(editingTenant.logoUrl || '');
    } else {
      setName('');
      setSlug('');
      setTagline('Authentic Dining & Smart QR Ordering');
      setCity('Lahore, Pakistan');
      setPrimary('#0B2559');
      setAccent('#059669');
      setSurface('#F4F8FB');
      setCurrency('PKR');
      setTaxRate(16);
      setServiceChargeRate(0);
      setWhatsapp('923116343478');
      setMenuTheme('qsr');
      setEnableTableQr(true);
      setEnablePosKds(true);
      setFeatureFlags({
        enable_portions: true,
        enable_addons: true,
        enable_delivery: true,
        enable_split_bill: true,
        dual_language_urdu: true,
      });
      setOwnerName('');
      setOwnerEmail('');
      setOwnerPassword('');
      setLogoUrl('');
    }
  }, [editingTenant, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = (slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!name.trim() || !cleanSlug) return;

    const payload: TenantConfig = {
      id: editingTenant?.id || `tenant-${Date.now()}`,
      slug: cleanSlug,
      name: name.trim(),
      tagline: tagline.trim() || 'Smart Digital Dining & POS',
      city: city.trim() || 'Lahore, Pakistan',
      primary,
      accent,
      surface,
      currency,
      taxRate: Number(taxRate) || 0,
      serviceChargeRate: Number(serviceChargeRate) || 0,
      whatsapp: whatsapp.trim(),
      logoText: name.trim().slice(0, 2).toUpperCase(),
      logoUrl: logoUrl.trim() || editingTenant?.logoUrl,
      menuTheme,
      enableTableQr,
      enablePosKds,
      menu_theme: menuTheme,
      enable_table_qr: enableTableQr,
      enable_pos_kds: enablePosKds,
      featureFlags,
      isActive: editingTenant?.isActive ?? true,
    };

    onSave(payload, Boolean(editingTenant));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingTenant ? 'Edit Client Restaurant' : 'Onboard Client Restaurant'}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {editingTenant ? `Edit ${editingTenant.name}` : 'Onboard Client Restaurant'}
            </h2>
            <p className="text-xs text-slate-500">
              Configure white-label branding, theme, currency, and commercial modules.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Tab Navigation */}
        <div className="px-4 pt-3 border-b border-slate-100 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('brand')}
            className={`px-4 min-h-[42px] rounded-t-xl text-xs font-extrabold inline-flex items-center gap-1.5 border-b-2 transition ${
              tab === 'brand'
                ? 'border-[#0B2559] text-[#0B2559]'
                : 'border-transparent text-slate-500'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>1. Brand, Theme &amp; Currency</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('account')}
            className={`px-4 min-h-[42px] rounded-t-xl text-xs font-extrabold inline-flex items-center gap-1.5 border-b-2 transition ${
              tab === 'account'
                ? 'border-[#0B2559] text-[#0B2559]'
                : 'border-transparent text-slate-500'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>2. Owner Account &amp; Flags</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === 'brand' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Restaurant Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Spice Village"
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    URL Slug (/m/[slug]) *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="spice-village"
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Color Presets
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setPrimary(p.primary);
                        setAccent(p.accent);
                        setSurface(p.surface);
                      }}
                      className="px-3 min-h-[38px] rounded-xl border border-slate-200 text-xs font-bold flex items-center gap-2 hover:bg-slate-50"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: p.primary }}
                      />
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 min-h-[44px] text-xs font-bold border border-slate-200 rounded-xl bg-white"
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
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={serviceChargeRate}
                    onChange={(e) => setServiceChargeRate(Number(e.target.value))}
                    className="w-full px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Restaurant Logo (Supabase Storage)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3 min-h-[44px] text-xs border border-slate-200 rounded-xl"
                  />
                  <label className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <span>{uploadingLogo ? 'Uploading…' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      disabled={uploadingLogo}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !supabase) return;
                        const folder = editingTenant?.id || slug || 'new';
                        const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
                        setUploadingLogo(true);
                        const path = `${folder}/${Date.now()}.${ext}`;
                        const { error: upErr } = await supabase.storage
                          .from('restaurant-logos')
                          .upload(path, file, { upsert: false, contentType: file.type });
                        setUploadingLogo(false);
                        if (!upErr) {
                          const { data } = supabase.storage
                            .from('restaurant-logos')
                            .getPublicUrl(path);
                          setLogoUrl(data.publicUrl);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Storefront Theme
                </label>
                <select
                  value={menuTheme}
                  onChange={(e) => setMenuTheme(e.target.value as MenuThemeId)}
                  className="w-full px-3 min-h-[44px] text-xs font-bold border border-slate-200 rounded-xl bg-white"
                >
                  {STOREFRONT_THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5">
                <p className="text-xs font-extrabold text-sky-900">
                  Initial Owner Account (Optional — creates Owner login in Owner Admin Staff tab if omitted)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Owner Full Name"
                    className="px-3 min-h-[44px] text-xs bg-white border border-sky-200 rounded-xl"
                  />
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@restaurant.com"
                    className="px-3 min-h-[44px] text-xs bg-white border border-sky-200 rounded-xl"
                  />
                  <input
                    type="password"
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="Temp Password"
                    className="px-3 min-h-[44px] text-xs bg-white border border-sky-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="p-3 rounded-2xl border border-slate-200 flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-extrabold text-slate-800">
                    Enable Table QR Mode
                  </span>
                  <input
                    type="checkbox"
                    checked={enableTableQr}
                    onChange={(e) => setEnableTableQr(e.target.checked)}
                    className="w-4 h-4 accent-[#059669]"
                  />
                </label>
                <label className="p-3 rounded-2xl border border-slate-200 flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-extrabold text-slate-800">
                    Enable POS &amp; Kitchen KDS
                  </span>
                  <input
                    type="checkbox"
                    checked={enablePosKds}
                    onChange={(e) => setEnablePosKds(e.target.checked)}
                    className="w-4 h-4 accent-[#059669]"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-700">Feature Flags</p>
                {(Object.keys(featureFlags) as Array<keyof FeatureFlags>).map((flag) => (
                  <label
                    key={flag}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-700">{flag}</span>
                    <input
                      type="checkbox"
                      checked={featureFlags[flag]}
                      onChange={(e) =>
                        setFeatureFlags((prev) => ({ ...prev, [flag]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#059669]"
                    />
                  </label>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 safe-bottom">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#059669] text-white text-xs font-extrabold shadow-sm"
          >
            {editingTenant ? 'Save Restaurant' : 'Create Restaurant'}
          </button>
        </div>
      </form>
    </div>
  );
}
