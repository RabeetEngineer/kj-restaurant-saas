'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export type KjTheme = 'light' | 'dark';

export interface ThemeToggleProps {
  /** Preferred default when no user choice is stored in localStorage. */
  defaultTheme?: KjTheme;
  /** Optional explicit localStorage key (defaults to route-aware `kj-pos-theme`). */
  storageKey?: string;
  /** Surface styling for embedding inside dark navy rail or light/dark headers. */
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
      ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-100 border-slate-700'
      : 'bg-white hover:bg-[#F3F4F6] text-[#111827] border-[#E5E7EB] dark:bg-[#111A2E] dark:hover:bg-slate-800 dark:text-slate-100 dark:border-[#1E293B]';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      data-theme-state={mounted ? theme : 'initializing'}
      className={`inline-flex items-center justify-center gap-1.5 min-h-[36px] ${
        compact ? 'w-9 px-0' : 'px-3'
      } rounded-lg border text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/40 ${surfaceClass} ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#F59E0B] shrink-0" />
      ) : (
        <Moon className="w-4 h-4 text-[#6B7280] shrink-0" />
      )}
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
