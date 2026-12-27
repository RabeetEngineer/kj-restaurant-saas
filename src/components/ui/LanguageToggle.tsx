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
        ? 'bg-[#176B52]/30 hover:bg-[#176B52]/50 text-[#F2F5F0] border-[#2B7A62]'
        : 'bg-white hover:bg-[#EDF1EA] text-[#202C26] border-[#E3E8DF] dark:bg-[#14201B] dark:hover:bg-[#1B2A23] dark:text-[#F2F5F0] dark:border-[#25372E]';

    return (
      <button
        type="button"
        onClick={() => selectLang(next)}
        aria-label={`Switch language to ${next === 'ur' ? 'Urdu' : 'English'}`}
        title={next === 'ur' ? 'اردو (RTL)' : 'English (LTR)'}
        className={`inline-flex items-center justify-center w-10 min-h-[38px] rounded-[10px] border text-[11px] font-bold transition focus:outline-none focus:ring-2 focus:ring-[#176B52]/40 ${surfaceClass} ${className}`}
      >
        <span className={lang === 'ur' ? 'font-urdu text-[15px] font-normal leading-none overflow-visible' : ''}>
          {lang === 'en' ? 'EN' : 'اردو'}
        </span>
      </button>
    );
  }

  const shellClass =
    tone === 'dark'
      ? 'bg-[#0D2E23] border-[#2B7A62]'
      : 'bg-[#EDF1EA] border-[#E3E8DF] dark:bg-[#14201B] dark:border-[#25372E]';

  const inactiveText =
    tone === 'dark'
      ? 'text-[#B8CEC4] hover:text-white'
      : 'text-[#68736C] hover:text-[#202C26] dark:text-[#9AA89F] dark:hover:text-[#F2F5F0]';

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
          lang === 'en' ? 'bg-[#176B52] text-white shadow-card' : inactiveText
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => selectLang('ur')}
        aria-pressed={lang === 'ur'}
        className={`px-2.5 py-1 rounded-full text-[15px] font-normal transition min-h-[30px] font-urdu leading-none flex items-center overflow-visible ${
          lang === 'ur' ? 'bg-[#176B52] text-white shadow-card' : inactiveText
        }`}
      >
        اردو
      </button>
    </div>
  );
}
