'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Shield, ToggleLeft, ToggleRight } from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { DbStaffUser, supabase } from '@/shared/lib/supabase';
import { EmptyState, ErrorState, SkeletonState } from '@/shared/components/ui/states';

export function StaffManagerCard() {
  const { tenant, triggerToast } = useTenant();
  const [staff, setStaff] = useState<DbStaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'cashier' | 'kitchen' | 'owner'>('cashier');
  const [submitting, setSubmitting] = useState(false);

  const loadStaff = useCallback(async () => {
    if (!supabase || !tenant.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: dbErr } = await supabase
      .from('staff_users')
      .select('*')
      .eq('restaurant_id', tenant.id)
      .order('created_at', { ascending: true });

    if (dbErr) {
      setError(dbErr.message);
      setLoading(false);
      return;
    }
    setStaff((data || []) as DbStaffUser[]);
    setLoading(false);
  }, [tenant.id]);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !tenant.id || !fullName.trim() || !email.trim() || !password.trim()) {
      return;
    }
    setSubmitting(true);
    const { data: signUpData, error: authErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (authErr || !signUpData.user) {
      setSubmitting(false);
      triggerToast('Staff Creation Failed', authErr?.message || 'Unable to create auth user.', 'error');
      return;
    }

    const { error: insErr } = await supabase.from('staff_users').insert({
      auth_user_id: signUpData.user.id,
      restaurant_id: tenant.id,
      full_name: fullName.trim(),
      email: email.trim(),
      role,
      is_active: true,
    });

    setSubmitting(false);
    if (insErr) {
      triggerToast('Staff Profile Failed', insErr.message, 'error');
      return;
    }

    triggerToast('Staff Account Created', `${fullName.trim()} (${role}) added.`);
    setFullName('');
    setEmail('');
    setPassword('');
    void loadStaff();
  };

  const handleToggleActive = async (member: DbStaffUser) => {
    if (!supabase) return;
    const nextActive = member.is_active === false;
    setStaff((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, is_active: nextActive } : m))
    );
    const { error: updErr } = await supabase
      .from('staff_users')
      .update({ is_active: nextActive })
      .eq('id', member.id)
      .eq('restaurant_id', tenant.id);
    if (updErr) {
      triggerToast('Update Failed', updErr.message, 'error');
      void loadStaff();
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleCreateStaff}
        className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4"
      >
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            Staff Accounts &amp; Roles
          </h3>
          <p className="text-xs text-slate-500">
            Create Cashier, Kitchen, and Owner logins scoped to {tenant.name}.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            aria-label="Staff full name"
            className="px-3.5 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@restaurant.com"
            aria-label="Staff email"
            className="px-3.5 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Temp Password (6+ chars)"
            aria-label="Staff temporary password"
            className="px-3.5 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'cashier' | 'kitchen' | 'owner')}
            aria-label="Staff role"
            className="px-3 min-h-[44px] text-xs font-bold bg-white border border-slate-200 rounded-xl"
          >
            <option value="cashier">Cashier (POS)</option>
            <option value="kitchen">Kitchen Staff (KDS)</option>
            <option value="owner">Co-Owner (Admin)</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-4 rounded-xl bg-brand-primary text-brand-on-primary text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            <span>{submitting ? 'Creating…' : 'Create Staff'}</span>
          </button>
        </div>
      </form>

      {loading ? (
        <SkeletonState variant="list" count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadStaff()} />
      ) : staff.length === 0 ? (
        <EmptyState
          icon={<Shield className="w-6 h-6" />}
          title="No staff accounts yet"
          description="Create your first Cashier or Kitchen staff login above."
        />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm divide-y divide-slate-100">
          {staff.map((m) => {
            const active = m.is_active !== false;
            return (
              <div
                key={m.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{m.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {m.email || 'No email'} •{' '}
                    <span className="uppercase font-bold text-slate-700">{m.role}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleActive(m)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 border ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {active ? (
                    <>
                      <ToggleRight className="w-4 h-4" /> Active
                    </>
                  ) : (
                    <>
                      <ToggleLeft className="w-4 h-4" /> Suspended
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
