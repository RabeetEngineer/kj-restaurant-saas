'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowRight } from 'lucide-react';

interface PermissionDeniedStateProps {
  role?: string | null;
  requiredRoles?: string[];
  homeHref?: string;
  homeLabel?: string;
}

export function PermissionDeniedState({
  role,
  requiredRoles,
  homeHref = '/login',
  homeLabel = 'Return to Sign In',
}: PermissionDeniedStateProps) {
  return (
    <div className="max-w-md mx-auto my-16 px-4">
      <div className="bg-white dark:bg-[#14201B] rounded-[16px] border border-[#E3E8DF] dark:border-[#25372E] shadow-elevated p-6 sm:p-8 text-center">
        <div className="w-14 h-14 rounded-[14px] bg-[#F9EAEA] text-[#C45454] flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-[#202C26] dark:text-[#F2F5F0]">
          Access Restricted
        </h2>
        <p className="text-xs sm:text-sm text-[#68736C] dark:text-[#9AA89F] mt-1.5">
          {role
            ? `Your current role (${role}) does not have permission to view this workspace.`
            : 'Please sign in with an authorized staff account to access this workspace.'}
        </p>
        {requiredRoles && requiredRoles.length > 0 && (
          <p className="text-[11px] font-semibold text-[#A1AAA2] mt-2">
            Required role: {requiredRoles.join(' or ')}
          </p>
        )}
        <Link
          href={homeHref}
          className="mt-5 inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition"
        >
          <span>{homeLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
