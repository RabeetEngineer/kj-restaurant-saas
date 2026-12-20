'use client';

import React, { useEffect, useState } from 'react';

export type KjLanguage = 'en' | 'ur';

export interface LanguageToggleProps {
  defaultLang?: KjLanguage;
  storageKey?: string;
  tone?: 'auto' | 'dark';
  compact?: boolean;
  onChange?: (lang: KjLanguage) => void;
  className?: string;
}

const DEFAULT_STORAGE_KEY = 'kj-pos-lang';

function applyLanguageAttrs(lang: KjLanguage) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('dir', lang === 'ur' ? 'rtl' : 'ltr');
}

export function LanguageToggle({
  defaultLang = 'en',
  storageKey = DEFAULT_STORAGE_KEY,
  tone = 'auto',
  compact = false,
  onChange,
  className = '',
}: LanguageToggleProps) {
  const [lang, setLang] = useState<KjLanguage>(defaultLang);

  useEffect(() => {
    let initial: KjLanguage = defaultLang;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === 'en' || saved === 'ur') {
        initial = saved;
      }
    } catch {
      // Ignore storage access errors in restricted webviews.
    }
    setLang(initial);
    applyLanguageAttrs(initial);
  }, [defaultLang, storageKey]);

  const selectLang = (next: KjLanguage) => {
    if (next === lang) return;
    setLang(next);
    applyLanguageAttrs(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // Ignore storage errors.
    }
    onChange?.(next);
  };

  if (compact) {
    const next: KjLanguage = lang === 'en' ? 'ur' : 'en';
    const surfaceClass =
      tone === 'dark'
        ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-100 border-slate-700'
        : 'bg-white hover:bg-slate-50 text-slate-700 border-[#E2E8F0] dark:bg-[#111A2E] dark:hover:bg-slate-800 dark:text-slate-100 dark:border-[#1E293B]';

    return (
      <button
        type="button"
        onClick={() => selectLang(next)}
        aria-label={`Switch language to ${next === 'ur' ? 'Urdu' : 'English'}`}
        title={next === 'ur' ? 'اردو (RTL)' : 'English (LTR)'}
        className={`inline-flex items-center justify-center w-10 min-h-[38px] rounded-xl border text-[11px] font-bold transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/50 ${surfaceClass} ${className}`}
      >
        <span className={lang === 'ur' ? 'font-urdu text-xs leading-none' : ''}>
          {lang === 'en' ? 'EN' : 'اردو'}
        </span>
      </button>
    );
  }

  const shellClass =
    tone === 'dark'
      ? 'bg-slate-800/90 border-slate-700'
      : 'bg-slate-100 border-[#E2E8F0] dark:bg-[#111A2E] dark:border-[#1E293B]';

  const inactiveText =
    tone === 'dark' ? 'text-[#94A3B8] hover:text-white' : 'text-[#64748B] hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white';

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center p-0.5 rounded-full border ${shellClass} ${className}`}
    >
      <button
        type="button"
        onClick={() => selectLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition min-h-[30px] ${
          lang === 'en' ? 'bg-[#0D6EFD] text-white shadow-sm' : inactiveText
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => selectLang('ur')}
        aria-pressed={lang === 'ur'}
        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition min-h-[30px] font-urdu leading-none flex items-center ${
          lang === 'ur' ? 'bg-[#0D6EFD] text-white shadow-sm' : inactiveText
        }`}
      >
        اردو
      </button>
    </div>
  );
}
