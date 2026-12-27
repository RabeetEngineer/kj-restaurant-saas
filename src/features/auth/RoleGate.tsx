'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { StaffRole, getHomeRouteForRole } from './types';
import { useStaffSession } from './AuthContext';
import { LoadingState, PermissionDeniedState } from '@/shared/components/ui/states';

interface RoleGateProps {
  allowedRoles: StaffRole[];
  children: React.ReactNode;
}

export function RoleGate({ allowedRoles, children }: RoleGateProps) {
  const router = useRouter();
  const { status, role } = useStaffSession();

  useEffect(() => {
    if (status === 'unauthenticated' || (status === 'authenticated' && !role)) {
      router.replace('/login');
      return;
    }
    if (status === 'authenticated' && role && !allowedRoles.includes(role)) {
      router.replace(getHomeRouteForRole(role));
    }
  }, [status, role, allowedRoles, router]);

  if (status === 'loading') {
    return <LoadingState label="Verifying staff session…" />;
  }

  if (status === 'unauthenticated' || !role) {
    return <LoadingState label="Redirecting to sign in…" />;
  }

  if (!allowedRoles.includes(role)) {
    return (
      <PermissionDeniedState
        role={role}
        requiredRoles={allowedRoles}
        homeHref={getHomeRouteForRole(role)}
        homeLabel="Return to My Workspace"
      />
    );
  }

  return <>{children}</>;
}
