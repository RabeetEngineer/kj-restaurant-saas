'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { supabase, isSupabaseConfigured, DbStaffUser } from '@/shared/lib/supabase';
import { SessionStatus, StaffRole, StaffSession } from './types';

interface AuthResult {
  error: string | null;
  role?: StaffRole | null;
}

interface AuthContextValue extends StaffSession {
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResult>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [role, setRole] = useState<StaffRole | null>(null);
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [staffUserId, setStaffUserId] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  const resolveStaffProfile = useCallback(async (userId: string, userEmail?: string | null) => {
    if (!supabase) {
      setStatus('unauthenticated');
      return null;
    }

    const { data, error } = await supabase
      .from('staff_users')
      .select('*')
      .eq('auth_user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      setRole(null);
      setRestaurantId(null);
      setStaffUserId(null);
      setAuthUserId(userId);
      setFullName(null);
      setEmail(userEmail ?? null);
      setStatus('unauthenticated');
      return null;
    }

    const row = data as DbStaffUser;
    setRole(row.role);
    setRestaurantId(row.restaurant_id);
    setStaffUserId(row.id);
    setAuthUserId(userId);
    setFullName(row.full_name);
    setEmail(row.email ?? userEmail ?? null);
    setStatus('authenticated');
    return row.role;
  }, []);

  const refreshSession = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setStatus('unauthenticated');
      return;
    }
    setStatus('loading');
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      setRole(null);
      setRestaurantId(null);
      setStaffUserId(null);
      setAuthUserId(null);
      setFullName(null);
      setEmail(null);
      setStatus('unauthenticated');
      return;
    }

    await resolveStaffProfile(session.user.id, session.user.email);
  }, [resolveStaffProfile]);

  useEffect(() => {
    void refreshSession();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setRole(null);
        setRestaurantId(null);
        setStaffUserId(null);
        setAuthUserId(null);
        setFullName(null);
        setEmail(null);
        setStatus('unauthenticated');
      } else {
        void resolveStaffProfile(session.user.id, session.user.email);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshSession, resolveStaffProfile]);

  const signIn = useCallback(
    async (rawEmail: string, password: string): Promise<AuthResult> => {
      if (!supabase) {
        return { error: 'Supabase is not configured.' };
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: rawEmail.trim(),
        password,
      });

      if (error || !data.user) {
        return { error: error?.message || 'Invalid email or password.' };
      }

      const resolvedRole = await resolveStaffProfile(data.user.id, data.user.email);
      if (!resolvedRole) {
        await supabase.auth.signOut();
        return {
          error: 'No active staff profile found for this account. Contact your administrator.',
        };
      }

      return { error: null, role: resolvedRole };
    },
    [resolveStaffProfile]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setRole(null);
    setRestaurantId(null);
    setStaffUserId(null);
    setAuthUserId(null);
    setFullName(null);
    setEmail(null);
    setStatus('unauthenticated');
  }, []);

  const resetPassword = useCallback(async (rawEmail: string): Promise<AuthResult> => {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(rawEmail.trim(), {
      redirectTo,
    });
    return { error: error ? error.message : null };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      role,
      restaurantId,
      staffUserId,
      authUserId,
      fullName,
      email,
      isPlaceholder: false,
      signIn,
      signOut,
      resetPassword,
      refreshSession,
    }),
    [
      status,
      role,
      restaurantId,
      staffUserId,
      authUserId,
      fullName,
      email,
      signIn,
      signOut,
      resetPassword,
      refreshSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useStaffSession(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useStaffSession must be used within an AuthProvider');
  }
  return ctx;
}
