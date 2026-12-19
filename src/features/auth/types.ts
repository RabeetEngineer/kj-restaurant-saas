export type StaffRole = 'super_admin' | 'owner' | 'cashier' | 'kitchen';

export type SessionStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface StaffSession {
  status: SessionStatus;
  role: StaffRole | null;
  restaurantId: string | null;
  staffUserId: string | null;
  authUserId: string | null;
  fullName: string | null;
  email: string | null;
  isPlaceholder: boolean;
}

export function getHomeRouteForRole(role: StaffRole | null): string {
  switch (role) {
    case 'super_admin':
      return '/agency';
    case 'owner':
      return '/admin';
    case 'cashier':
      return '/pos';
    case 'kitchen':
      return '/kitchen';
    default:
      return '/login';
  }
}
