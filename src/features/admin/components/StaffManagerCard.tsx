'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Shield, ShieldCheck, ToggleLeft, ToggleRight, Plus, Trash2, Users } from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useStaffSession } from '@/features/auth';
import { DbStaffUser, supabase } from '@/shared/lib/supabase';
import { EmptyState, ErrorState, SkeletonState } from '@/shared/components/ui/states';

export function StaffManagerCard() {
  const { tenant, updateTenant, triggerToast } = useTenant();
  const { staffUserId, authUserId, email: currentUserEmail } = useStaffSession();
  const [staff, setStaff] = useState<DbStaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'cashier' | 'kitchen' | 'owner'>('cashier');
  const [submitting, setSubmitting] = useState(false);

  const [waiterInput, setWaiterInput] = useState('');
  const [savingWaiters, setSavingWaiters] = useState(false);
  const waiters = tenant.waiters || [];

  const handleAddWaiter = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = waiterInput.trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'counter staff') {
      triggerToast('Already Included', 'Counter Staff is always available by default.', 'info');
      setWaiterInput('');
      return;
    }
    if (waiters.some((w) => w.toLowerCase() === trimmed.toLowerCase())) {
      triggerToast('Duplicate Name', `${trimmed} is already in the waiters list.`, 'warning');
      return;
    }
    setSavingWaiters(true);
    const nextWaiters = [...waiters, trimmed];
    const result = await updateTenant(tenant.id, { waiters: nextWaiters });
    setSavingWaiters(false);
    if (result.ok) {
      setWaiterInput('');
      triggerToast('Waiter Added', `${trimmed} is now available in the POS Waiter dropdown.`);
    }
  };

  const handleRemoveWaiter = async (name: string) => {
    setSavingWaiters(true);
    const nextWaiters = waiters.filter((w) => w !== name);
    const result = await updateTenant(tenant.id, { waiters: nextWaiters });
    setSavingWaiters(false);
    if (result.ok) {
      triggerToast('Waiter Removed', `${name} removed from the POS Waiter dropdown.`);
    }
  };

  const loadStaff = useCallback(async () => {
    if (!supabase || !tenant.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: dbErr } = await supabase
      .from('staff_users')
      .select('id, auth_user_id, restaurant_id, full_name, email, role, is_active, created_at')
      .eq('restaurant_id', tenant.id)
      .neq('role', 'super_admin')
      .order('created_at', { ascending: true });

    if (dbErr) {
      setError(dbErr.message);
      setLoading(false);
      return;
    }
    const filtered = ((data || []) as DbStaffUser[]).filter(
      (row) => (row.role || '').toLowerCase() !== 'super_admin'
    );
    setStaff(filtered);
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
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const res = await fetch('/api/staff', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          role,
          restaurantId: tenant.id,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setSubmitting(false);
        triggerToast(
          'Staff Creation Failed',
          payload.error || 'Unable to create staff account.',
          'error'
        );
        return;
      }

      setSubmitting(false);
      triggerToast('Staff Account Created', `${fullName.trim()} (${role}) added.`);
      setFullName('');
      setEmail('');
      setPassword('');
      void loadStaff();
    } catch (err) {
      setSubmitting(false);
      triggerToast(
        'Staff Creation Failed',
        err instanceof Error ? err.message : 'Network error creating staff account.',
        'error'
      );
    }
  };

  const isProtectedSuperAdmin = (member: DbStaffUser) =>
    (member.role || '').toLowerCase() === 'super_admin';

  const isSelfAccount = (member: DbStaffUser) =>
    Boolean(
      (staffUserId && member.id === staffUserId) ||
        (authUserId && member.auth_user_id === authUserId) ||
        (currentUserEmail &&
          member.email &&
          member.email.trim().toLowerCase() === currentUserEmail.trim().toLowerCase())
    );

  const handleToggleActive = async (member: DbStaffUser) => {
    if (!supabase) return;

    if (isProtectedSuperAdmin(member)) {
      triggerToast(
        'Action Blocked',
        'Super Admin accounts are permanently protected and cannot be suspended.',
        'warning'
      );
      return;
    }

    if (isSelfAccount(member)) {
      triggerToast(
        'Action Blocked',
        'You cannot suspend your own currently logged-in account.',
        'warning'
      );
      return;
    }

    const nextActive = member.is_active === false;
    setStaff((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, is_active: nextActive } : m))
    );
    let query = supabase
      .from('staff_users')
      .update({ is_active: nextActive })
      .eq('id', member.id)
      .eq('restaurant_id', tenant.id)
      .neq('role', 'super_admin');
    if (staffUserId) {
      query = query.neq('id', staffUserId);
    }
    const { error: updErr } = await query;
    if (updErr) {
      triggerToast('Update Failed', updErr.message, 'error');
      void loadStaff();
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Name-Only Waiters / Service Staff Card */}
      <div className="bg-white dark:bg-[#14201B] rounded-[14px] p-4 border border-[#E3E8DF] dark:border-[#25372E] shadow-card space-y-4">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-[10px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#176B52] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
              Waiters / Service Staff (Name Only)
            </h3>
            <p className="text-xs text-[#68736C] dark:text-[#9AA89F]">
              Add waiter or captain names for the POS Waiter dropdown — no email or password login required. &ldquo;Counter Staff&rdquo; is always included by default.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleAddWaiter(e)} autoComplete="off" className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            name="waiter-name"
            autoComplete="off"
            value={waiterInput}
            onChange={(e) => setWaiterInput(e.target.value)}
            placeholder="Waiter name (e.g. Ali Hassan)"
            aria-label="Waiter name"
            className="flex-1 min-w-[200px] px-3.5 min-h-[42px] text-xs bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px] focus:outline-none focus:border-[#176B52]"
          />
          <button
            type="submit"
            disabled={savingWaiters || !waiterInput.trim()}
            className="min-h-[42px] px-4 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
          >
            <Plus className="w-4 h-4" />
            <span>{savingWaiters ? 'Saving…' : 'Add Waiter'}</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#EDF1EA] dark:bg-[#1B2A23] text-[#202C26] dark:text-[#F2F5F0] border border-[#D2DAD0] dark:border-[#25372E]">
            Counter Staff
            <span className="text-[10px] font-medium text-[#68736C] dark:text-[#9AA89F]">Default</span>
          </span>
          {waiters.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full text-xs font-semibold bg-[#E6F1EB] dark:bg-[#176B52]/20 text-[#176B52] dark:text-[#A7DEC4] border border-[#C5DDD1] dark:border-[#2E5947]"
            >
              {name}
              <button
                type="button"
                disabled={savingWaiters}
                onClick={() => void handleRemoveWaiter(name)}
                aria-label={`Remove waiter ${name}`}
                title={`Remove ${name}`}
                className="w-5 h-5 rounded-full hover:bg-[#F9EAEA] hover:text-[#C45454] flex items-center justify-center transition disabled:opacity-50"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleCreateStaff}
        autoComplete="off"
        className="bg-white dark:bg-[#14201B] rounded-[14px] p-4 border border-[#E3E8DF] dark:border-[#25372E] shadow-card space-y-4"
      >
        <div>
          <h3 className="text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
            Staff Accounts &amp; Roles
          </h3>
          <p className="text-xs text-[#68736C] dark:text-[#9AA89F]">
            Create Cashier, Kitchen, and Owner logins scoped to {tenant.name}.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <input
            type="text"
            name="staff-full-name"
            autoComplete="off"
            data-1p-ignore="true"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            aria-label="Staff full name"
            className="px-3.5 min-h-[42px] text-xs bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px] focus:outline-none focus:border-[#176B52]"
          />
          <input
            type="email"
            name="new-staff-email"
            autoComplete="new-password"
            data-1p-ignore="true"
            data-lpignore="true"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ali@yourrestaurant.pk"
            aria-label="Staff email"
            className="px-3.5 min-h-[42px] text-xs bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px] focus:outline-none focus:border-[#176B52]"
          />
          <input
            type="password"
            name="new-staff-password"
            autoComplete="new-password"
            data-1p-ignore="true"
            data-lpignore="true"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Temp Password (6+ chars)"
            aria-label="Staff temporary password"
            className="px-3.5 min-h-[42px] text-xs bg-[#F6F7F3] dark:bg-[#0D1512] border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px] focus:outline-none focus:border-[#176B52]"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'cashier' | 'kitchen' | 'owner')}
            aria-label="Staff role"
            className="px-3 min-h-[42px] text-xs font-semibold bg-white dark:bg-[#0D1512] border border-[#D2DAD0] dark:border-[#25372E] rounded-[10px]"
          >
            <option value="cashier">Cashier (POS)</option>
            <option value="kitchen">Kitchen Staff (KDS)</option>
            <option value="owner">Co-Owner (Admin)</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[42px] px-4 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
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
        <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] shadow-card divide-y divide-[#E3E8DF] dark:divide-[#25372E]">
          {staff.map((m) => {
            const active = m.is_active !== false;
            const isSuperAdmin = isProtectedSuperAdmin(m);
            const isSelf = isSelfAccount(m);
            return (
              <div
                key={m.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">
                    {m.full_name}
                  </p>
                  <p className="text-xs text-[#68736C] dark:text-[#9AA89F]">
                    {m.email || 'No email'} •{' '}
                    <span className="uppercase font-bold text-[#176B52]">{m.role}</span>
                  </p>
                </div>
                {isSuperAdmin || isSelf ? (
                  <span
                    title={
                      isSuperAdmin
                        ? 'Super Admin accounts cannot be suspended'
                        : 'You cannot suspend your own account'
                    }
                    className="min-h-[38px] px-3 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 border bg-[#E6F1EB] dark:bg-[#176B52]/20 text-[#176B52] dark:text-[#A7DEC4] border-[#C5DDD1] dark:border-[#2E5947] cursor-default select-none"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {isSuperAdmin ? 'Protected' : 'You · Active'}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(m)}
                    className={`min-h-[38px] px-3 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 border transition ${
                      active
                        ? 'bg-[#E7F3EC] text-[#26845B] border-[#C3E2CF]'
                        : 'bg-[#F9EAEA] text-[#C45454] border-[#ECCACA]'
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
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
