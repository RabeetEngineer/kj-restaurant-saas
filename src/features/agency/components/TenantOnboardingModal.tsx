'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Info, Loader2, Palette, ShieldCheck, Upload, X } from 'lucide-react';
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
  { name: 'Jade Heritage', primary: '#176B52', accent: '#176B52', surface: '#F6F7F3' },
  { name: 'Lahore Crimson', primary: '#991B1B', accent: '#B38A4A', surface: '#FFFBEB' },
  { name: 'Deep Forest', primary: '#103A2D', accent: '#26845B', surface: '#F6F7F3' },
  { name: 'Royal Charcoal', primary: '#202C26', accent: '#C48A32', surface: '#F6F7F3' },
];

interface TenantOnboardingModalProps {
  open: boolean;
  editingTenant: TenantConfig | null;
  existingSlugs?: string[];
  onClose: () => void;
  onSave: (tenant: TenantConfig, isEdit: boolean) => Promise<boolean>;
}

export function TenantOnboardingModal({
  open,
  editingTenant,
  existingSlugs = [],
  onClose,
  onSave,
}: TenantOnboardingModalProps) {
  const [tab, setTab] = useState<'brand' | 'account'>('brand');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('Authentic Dining & Smart QR Ordering');
  const [city, setCity] = useState('Lahore, Pakistan');
  const [primary, setPrimary] = useState('#176B52');
  const [accent, setAccent] = useState('#176B52');
  const [surface, setSurface] = useState('#F6F7F3');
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
  const [logoError, setLogoError] = useState<string | null>(null);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      setPrimary('#176B52');
      setAccent('#176B52');
      setSurface('#F6F7F3');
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
      setLogoUrl('');
    }
    setLogoError(null);
    setSlugError(null);
    setSaving(false);
  }, [editingTenant, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = (slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!name.trim() || !cleanSlug) {
      setSlugError('Please enter a valid restaurant name and URL slug.');
      setTab('brand');
      return;
    }

    const isDuplicate = existingSlugs.some(
      (s) =>
        s.toLowerCase() === cleanSlug.toLowerCase() &&
        (!editingTenant || editingTenant.slug.toLowerCase() !== cleanSlug.toLowerCase())
    );
    if (isDuplicate) {
      setSlugError(`Slug "/m/${cleanSlug}" is already in use. Choose a unique slug.`);
      setTab('brand');
      return;
    }

    setSlugError(null);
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

    setSaving(true);
    try {
      const ok = await onSave(payload, Boolean(editingTenant));
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#0B221B]/50 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingTenant ? 'Edit Client Restaurant' : 'Onboard Client Restaurant'}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl bg-white dark:bg-[#14201B] rounded-t-[22px] sm:rounded-[20px] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] flex flex-col overflow-hidden my-auto"
      >
        <div className="px-5 py-4 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
              {editingTenant ? `Edit ${editingTenant.name}` : 'Onboard Client Restaurant'}
            </h2>
            <p className="text-xs text-[#68736C] dark:text-[#9AA89F]">
              Configure white-label branding, theme, currency, and commercial modules.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-[10px] border border-[#E3E8DF] bg-[#F6F7F3] text-[#68736C] hover:text-[#202C26] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Tab Navigation */}
        <div className="px-4 pt-3 border-b border-[#E3E8DF] dark:border-[#25372E] flex gap-2">
          <button
            type="button"
            onClick={() => setTab('brand')}
            className={`px-4 min-h-[42px] text-xs font-semibold inline-flex items-center gap-1.5 border-b-2 transition ${
              tab === 'brand'
                ? 'border-[#176B52] text-[#176B52]'
                : 'border-transparent text-[#68736C]'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>1. Brand, Theme &amp; Currency</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('account')}
            className={`px-4 min-h-[42px] text-xs font-semibold inline-flex items-center gap-1.5 border-b-2 transition ${
              tab === 'account'
                ? 'border-[#176B52] text-[#176B52]'
                : 'border-transparent text-[#68736C]'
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
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Restaurant Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Spice Village"
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px] bg-white dark:bg-[#0D1512] text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:border-[#176B52]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0E1F18] dark:text-[#F2F5F0] mb-1">
                    URL Slug (/m/[slug]) *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      if (slugError) setSlugError(null);
                    }}
                    placeholder="spice-village"
                    aria-invalid={Boolean(slugError)}
                    className={`w-full px-3 min-h-[42px] text-xs border rounded-[10px] bg-white dark:bg-[#0D1512] text-[#0E1F18] dark:text-[#F2F5F0] focus:outline-none ${
                      slugError
                        ? 'border-[#B94848] bg-[#FDF6F6] focus:border-[#B94848]'
                        : 'border-[#CFDAD2] dark:border-[#25372E] focus:border-[#0F6B4E]'
                    }`}
                  />
                  {slugError && (
                    <p role="alert" className="mt-1 text-[11px] font-medium text-[#B94848] flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{slugError}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px] bg-white dark:bg-[#0D1512] text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:border-[#176B52]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px] bg-white dark:bg-[#0D1512] text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:border-[#176B52]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1.5">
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
                      className="px-3 min-h-[38px] rounded-[10px] border border-[#E3E8DF] text-xs font-semibold text-[#202C26] flex items-center gap-2 hover:bg-[#EDF1EA] transition"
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
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 min-h-[42px] text-xs font-semibold border border-[#D2DAD0] rounded-[10px] bg-white"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Service (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={serviceChargeRate}
                    onChange={(e) => setServiceChargeRate(Number(e.target.value))}
                    className="w-full px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                  Restaurant Logo (Supabase Storage)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3 min-h-[42px] text-xs border border-[#D2DAD0] rounded-[10px]"
                  />
                  <label className="min-h-[42px] px-3.5 rounded-[10px] bg-[#EDF1EA] hover:bg-[#E3E8DF] text-[#202C26] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <span>{uploadingLogo ? 'Uploading…' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      disabled={uploadingLogo}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (!supabase) {
                          setLogoError('Supabase storage is not configured.');
                          return;
                        }
                        setLogoError(null);
                        const folder = editingTenant?.id || slug || 'new';
                        const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
                        setUploadingLogo(true);
                        const path = `${folder}/${Date.now()}.${ext}`;
                        try {
                          const { error: upErr } = await supabase.storage
                            .from('restaurant-logos')
                            .upload(path, file, { upsert: false, contentType: file.type });
                          if (upErr) {
                            setLogoError(upErr.message || 'Logo upload failed. Check storage bucket permissions.');
                          } else {
                            const { data } = supabase.storage
                              .from('restaurant-logos')
                              .getPublicUrl(path);
                            setLogoUrl(data.publicUrl);
                          }
                        } catch (err) {
                          setLogoError(
                            err instanceof Error ? err.message : 'Unexpected error uploading logo.'
                          );
                        } finally {
                          setUploadingLogo(false);
                        }
                      }}
                    />
                  </label>
                </div>
                {logoError && (
                  <p role="alert" className="mt-1.5 text-[11px] font-medium text-[#B94848] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{logoError}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                  Storefront Theme
                </label>
                <select
                  value={menuTheme}
                  onChange={(e) => setMenuTheme(e.target.value as MenuThemeId)}
                  className="w-full px-3 min-h-[42px] text-xs font-semibold border border-[#D2DAD0] rounded-[10px] bg-white"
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
              <div className="p-3.5 rounded-[12px] bg-[#E3F0EA] border border-[#B8D4C6] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#0F6B4E] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#0E2F24]">
                    Owner Login Provisioned Separately
                  </p>
                  <p className="text-[11.5px] text-[#42524A] leading-relaxed">
                    To protect Supabase Auth security, owner login credentials are created
                    separately via Supabase Auth / the Owner Admin Staff tab after this
                    restaurant workspace is onboarded.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="p-3 rounded-[12px] border border-[#E3E8DF] flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#202C26]">
                    Enable Table QR Mode
                  </span>
                  <input
                    type="checkbox"
                    checked={enableTableQr}
                    onChange={(e) => setEnableTableQr(e.target.checked)}
                    className="w-4 h-4 accent-[#176B52]"
                  />
                </label>
                <label className="p-3 rounded-[12px] border border-[#E3E8DF] flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#202C26]">
                    Enable POS &amp; Kitchen KDS
                  </span>
                  <input
                    type="checkbox"
                    checked={enablePosKds}
                    onChange={(e) => setEnablePosKds(e.target.checked)}
                    className="w-4 h-4 accent-[#176B52]"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#202C26]">Feature Flags</p>
                {(Object.keys(featureFlags) as Array<keyof FeatureFlags>).map((flag) => (
                  <label
                    key={flag}
                    className="p-3 rounded-[10px] border border-[#E3E8DF] flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-[#68736C]">{flag}</span>
                    <input
                      type="checkbox"
                      checked={featureFlags[flag]}
                      onChange={(e) =>
                        setFeatureFlags((prev) => ({ ...prev, [flag]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#176B52]"
                    />
                  </label>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="p-4 border-t border-[#E3E8DF] bg-[#F6F7F3] flex items-center justify-end gap-2 safe-bottom">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-[10px] bg-white border border-[#D2DAD0] text-xs font-semibold text-[#202C26] hover:bg-[#EDF1EA] transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] px-5 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-semibold shadow-card inline-flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed transition"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {saving
                ? 'Saving…'
                : editingTenant
                ? 'Save Restaurant'
                : 'Create Restaurant'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
