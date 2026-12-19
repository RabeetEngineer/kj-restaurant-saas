'use client';

import React, { useState } from 'react';

export interface BrandLogoProps {
  /** Optional white-label tenant logo URL. Falls back to the KJ mark when absent or broken. */
  logoUrl?: string | null;
  /** Optional white-label tenant display name. Defaults to "Karobar Jadeed POS". */
  tenantName?: string | null;
  /** Optional compact subtitle below the brand name (hidden in compact mode). */
  subtitle?: string | null;
  /** Show icon mark only (ideal for collapsed/slim navigation rails). */
  compact?: boolean;
  /** Surface tone for text contrast. */
  tone?: 'light' | 'dark';
  /** Square mark size preset. */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, { box: string; text: string }> = {
  sm: { box: 'w-8 h-8 rounded-lg text-xs', text: 'text-sm' },
  md: { box: 'w-10 h-10 rounded-xl text-sm', text: 'text-base' },
  lg: { box: 'w-12 h-12 rounded-2xl text-base', text: 'text-lg' },
};

export function BrandLogo({
  logoUrl,
  tenantName,
  subtitle,
  compact = false,
  tone = 'light',
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const displayName = tenantName?.trim() || 'Karobar Jadeed POS';
  const showImage = Boolean(logoUrl && logoUrl.trim() && !imgFailed);
  const sizing = SIZE_MAP[size];

  const primaryTextClass = tone === 'dark' ? 'text-white' : 'text-slate-900 dark:text-white';
  const mutedTextClass =
    tone === 'dark' ? 'text-[#94A3B8]' : 'text-[#64748B] dark:text-[#94A3B8]';

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      {showImage ? (
        <div
          className={`${sizing.box} shrink-0 overflow-hidden bg-white border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center shadow-sm`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl!}
            alt={`${displayName} logo`}
            className="w-full h-full object-cover"
            onError={() => setImgFailed(true)}
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className={`${sizing.box} shrink-0 bg-[#10B981] text-white font-extrabold tracking-tight flex items-center justify-center shadow-sm`}
        >
          KJ
        </div>
      )}

      {!compact && (
        <div className="min-w-0 leading-tight">
          <p className={`${sizing.text} font-bold truncate ${primaryTextClass}`}>
            {displayName}
          </p>
          {subtitle ? (
            <p className={`text-[11px] truncate ${mutedTextClass}`}>{subtitle}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
