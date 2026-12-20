'use client';

import React from 'react';
import {
  QsrTheme,
  BbqDarkTheme,
  DesiSpotlightTheme,
  StorefrontThemeProps,
} from '@/components/storefront/themes';
import { MenuThemeId } from '@/features/tenants';

interface StorefrontThemeRouterProps extends StorefrontThemeProps {
  activeTheme: MenuThemeId;
}

export function StorefrontThemeRouter({
  activeTheme,
  ...themeProps
}: StorefrontThemeRouterProps) {
  const themeVars = {
    '--storefront-header-bg':
      activeTheme === 'bbq_dark'
        ? '#18181B'
        : activeTheme === 'desi_spotlight'
        ? '#1E1B4B'
        : '#0D6EFD',
    '--storefront-cta-bg':
      activeTheme === 'bbq_dark'
        ? '#F59E0B'
        : activeTheme === 'desi_spotlight'
        ? '#E11D48'
        : '#0D6EFD',
    '--storefront-cta-fg': activeTheme === 'bbq_dark' ? '#09090B' : '#FFFFFF',
  } as React.CSSProperties;

  return (
    <div style={themeVars}>
      {activeTheme === 'bbq_dark' ? (
        <BbqDarkTheme {...themeProps} />
      ) : activeTheme === 'desi_spotlight' ? (
        <DesiSpotlightTheme {...themeProps} />
      ) : (
        <QsrTheme {...themeProps} />
      )}
    </div>
  );
}
