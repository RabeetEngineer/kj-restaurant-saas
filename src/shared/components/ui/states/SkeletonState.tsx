'use client';

import React from 'react';

interface SkeletonStateProps {
  variant?: 'cards' | 'kpis' | 'tickets' | 'list';
  count?: number;
}

export function SkeletonState({
  variant = 'cards',
  count = 6,
}: SkeletonStateProps) {
  if (variant === 'kpis') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-[#14201B] rounded-[14px] p-5 border border-[#E3E8DF] dark:border-[#25372E] shadow-card animate-pulse space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 bg-[#EDF1EA] dark:bg-[#1B2A23] rounded" />
              <div className="w-9 h-9 rounded-[10px] bg-[#EDF1EA] dark:bg-[#1B2A23]" />
            </div>
            <div className="h-7 w-32 bg-[#EDF1EA] dark:bg-[#1B2A23] rounded" />
            <div className="h-2.5 w-20 bg-[#F6F7F3] dark:bg-[#1B2A23]/60 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div className="space-y-3" aria-busy="true">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-[#14201B] rounded-[14px] p-4 border border-[#E3E8DF] dark:border-[#25372E] animate-pulse flex items-center justify-between gap-4 shadow-card"
          >
            <div className="flex items-center gap-3 flex-1">
              <div className="w-12 h-12 rounded-[10px] bg-[#EDF1EA] dark:bg-[#1B2A23] shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-40 bg-[#EDF1EA] dark:bg-[#1B2A23] rounded" />
                <div className="h-2.5 w-24 bg-[#F6F7F3] dark:bg-[#1B2A23]/60 rounded" />
              </div>
            </div>
            <div className="h-8 w-20 bg-[#EDF1EA] dark:bg-[#1B2A23] rounded-[10px]" />
          </div>
        ))}
      </div>
    );
  }

  const cols =
    variant === 'tickets'
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className={`grid ${cols} gap-4`} aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-[#14201B] rounded-[14px] p-5 border border-[#E3E8DF] dark:border-[#25372E] shadow-card animate-pulse space-y-4"
        >
          <div className="h-5 w-1/2 bg-[#EDF1EA] dark:bg-[#1B2A23] rounded" />
          <div className="space-y-2">
            <div className="h-3 w-full bg-[#F6F7F3] dark:bg-[#1B2A23]/60 rounded" />
            <div className="h-3 w-4/5 bg-[#F6F7F3] dark:bg-[#1B2A23]/60 rounded" />
          </div>
          <div className="h-10 w-full bg-[#EDF1EA] dark:bg-[#1B2A23] rounded-[10px]" />
        </div>
      ))}
    </div>
  );
}
