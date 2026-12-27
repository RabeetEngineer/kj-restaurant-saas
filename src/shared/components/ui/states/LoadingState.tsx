'use client';

import React from 'react';

interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({
  label = 'Loading…',
  className = '',
}: LoadingStateProps) {
  return (
    <div
      className={`max-w-md mx-auto text-center py-20 px-4 ${className}`}
      aria-busy="true"
      role="status"
    >
      <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#E3E8DF] border-t-[#176B52] animate-spin" />
      <p className="text-sm font-semibold text-[#68736C] dark:text-[#9AA89F] mt-4">{label}</p>
    </div>
  );
}
