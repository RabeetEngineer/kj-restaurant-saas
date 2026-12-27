'use client';

import React, { useState } from 'react';

export const DEFAULT_BRAND_NAME = 'Karobar Jadeed';

export function getDisplayBrandName(tenantName?: string | null): string {
  return tenantName?.trim() || DEFAULT_BRAND_NAME;
}

export interface BrandLogoProps {
  /** Optional white-label tenant logo URL. Falls back to the KJ mark when absent or broken. */
  logoUrl?: string | null;
  /** Optional white-label tenant display name. Defaults to "Karobar Jadeed". */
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
  sm: { box: 'w-8 h-8 rounded-[9px] text-xs', text: 'text-sm' },
  md: { box: 'w-10 h-10 rounded-[10px] text-sm', text: 'text-base' },
  lg: { box: 'w-12 h-12 rounded-[14px] text-base', text: 'text-lg' },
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
  const displayName = tenantName?.trim() || 'Karobar Jadeed';
  const showImage = Boolean(logoUrl && logoUrl.trim() && !imgFailed);
  const sizing = SIZE_MAP[size];

  const primaryTextClass = tone === 'dark' ? 'text-white' : 'text-[#202C26] dark:text-[#F2F5F0]';
  const mutedTextClass =
    tone === 'dark' ? 'text-[#B8CEC4]' : 'text-[#68736C] dark:text-[#9AA89F]';

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      {showImage ? (
        <div
          className={`${sizing.box} shrink-0 overflow-hidden bg-white border border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-center shadow-card`}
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
          className={`${sizing.box} shrink-0 bg-white border border-[#E3E8DF] dark:border-[#25372E] p-0.5 flex items-center justify-center shadow-card overflow-hidden`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kj-mark.webp"
            alt="Karobar Jadeed"
            width={40}
            height={40}
            decoding="async"
            className="w-full h-full object-contain"
          />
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
