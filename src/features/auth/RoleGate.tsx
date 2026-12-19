'use client';

import React from 'react';
import { StaffRole, getHomeRouteForRole } from './types';
import { useStaffSession } from './AuthContext';
import { LoadingState, PermissionDeniedState } from '@/shared/components/ui/states';

interface RoleGateProps {
  allowedRoles: StaffRole[];
  children: React.ReactNode;
}

export function RoleGate({ allowedRoles, children }: RoleGateProps) {
  const { status, role } = useStaffSession();

  if (status === 'loading') {
    return <LoadingState label="Verifying staff session…" />;
  }

  if (status === 'unauthenticated' || !role) {
    return (
      <PermissionDeniedState
        role={null}
        requiredRoles={allowedRoles}
        homeHref="/login"
        homeLabel="Go to Staff Sign In"
      />
    );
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
