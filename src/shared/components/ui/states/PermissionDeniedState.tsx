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
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">Access Restricted</h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          {role
            ? `Your current role (${role}) does not have permission to view this workspace.`
            : 'Please sign in with an authorized staff account to access this workspace.'}
        </p>
        {requiredRoles && requiredRoles.length > 0 && (
          <p className="text-[11px] font-semibold text-slate-400 mt-2">
            Required role: {requiredRoles.join(' or ')}
          </p>
        )}
        <Link
          href={homeHref}
          className="mt-5 inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 rounded-xl bg-brand-primary text-brand-on-primary text-xs font-extrabold hover:opacity-95 transition"
        >
          <span>{homeLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
