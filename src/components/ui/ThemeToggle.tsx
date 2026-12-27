'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export type KjTheme = 'light' | 'dark';

export interface ThemeToggleProps {
  /** Preferred default when no user choice is stored in localStorage. */
  defaultTheme?: KjTheme;
  /** Optional explicit localStorage key (defaults to route-aware `kj-pos-theme`). */
  storageKey?: string;
  /** Surface styling for embedding inside dark rail or light/dark headers. */
  tone?: 'auto' | 'dark';
  compact?: boolean;
  onChange?: (theme: KjTheme) => void;
  className?: string;
}

const DEFAULT_STORAGE_KEY = 'kj-pos-theme';

function resolveRouteDefault(): KjTheme {
  if (typeof window === 'undefined') return 'light';
  return window.location.pathname.startsWith('/kitchen') ? 'dark' : 'light';
}

function applyThemeClass(theme: KjTheme) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.setAttribute('data-theme', theme);
}

export function ThemeToggle({
  defaultTheme,
  storageKey = DEFAULT_STORAGE_KEY,
  tone = 'auto',
  compact = false,
  onChange,
  className = '',
}: ThemeToggleProps) {
  const [theme, setTheme] = useState<KjTheme>(defaultTheme ?? 'light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const fallback = defaultTheme ?? resolveRouteDefault();
    let initial: KjTheme = fallback;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === 'light' || saved === 'dark') {
        initial = saved;
      }
    } catch {
      // Ignore storage access errors in restricted webviews.
    }
    setTheme(initial);
    applyThemeClass(initial);
    setMounted(true);
  }, [defaultTheme, storageKey]);

  const toggle = () => {
    const next: KjTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyThemeClass(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // Ignore storage quota/access errors.
    }
    onChange?.(next);
  };

  const isDark = theme === 'dark';
  const surfaceClass =
    tone === 'dark'
      ? 'bg-[#176B52]/30 hover:bg-[#176B52]/50 text-[#F2F5F0] border-[#2B7A62]'
      : 'bg-white hover:bg-[#EDF1EA] text-[#202C26] border-[#E3E8DF] dark:bg-[#14201B] dark:hover:bg-[#1B2A23] dark:text-[#F2F5F0] dark:border-[#25372E]';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      data-theme-state={mounted ? theme : 'initializing'}
      className={`inline-flex items-center justify-center gap-1.5 min-h-[36px] ${
        compact ? 'w-9 px-0' : 'px-3'
      } rounded-[9px] border text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#176B52]/35 ${surfaceClass} ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#C48A32] shrink-0" />
      ) : (
        <Moon className="w-4 h-4 text-[#68736C] shrink-0" />
      )}
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
