'use client';

import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`bg-white dark:bg-[#14201B] rounded-[14px] border border-dashed border-[#D2DAD0] dark:border-[#25372E] py-14 px-6 text-center shadow-card ${className}`}
    >
      <div className="w-12 h-12 rounded-[12px] bg-[#EDF1EA] dark:bg-[#1B2A23] text-[#68736C] dark:text-[#9AA89F] flex items-center justify-center mx-auto mb-3">
        {icon}
      </div>
      <h3 className="text-sm sm:text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-[#68736C] dark:text-[#9AA89F] mt-1 max-w-md mx-auto">
        {description}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
