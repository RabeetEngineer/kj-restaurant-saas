'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { AgencyFooter } from '@/shared/components/ui';
import { useTenant } from '@/features/tenants';
import { getHomeRouteForRole, useStaffSession } from '@/features/auth';

type AuthMode = 'login' | 'forgot' | 'pin';

export default function LoginPage() {
  const router = useRouter();
  const { triggerToast } = useTenant();
  const { status, role, signIn, resetPassword } = useStaffSession();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (status === 'authenticated' && role) {
      router.replace(getHomeRouteForRole(role));
    }
  }, [status, role, router]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password.trim()) {
      setFormError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);

    if (res.error) {
      setFormError(res.error);
      return;
    }

    const target = getHomeRouteForRole(res.role ?? null);
    triggerToast('Signed In', 'Welcome back to Karobar Jadeed.');
    router.replace(target);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setResetSent(false);
    if (!resetEmail.trim()) {
      setFormError('Please enter your registered staff email.');
      return;
    }

    setSubmitting(true);
    const res = await resetPassword(resetEmail);
    setSubmitting(false);

    if (res.error) {
      setFormError(res.error);
      return;
    }

    setResetSent(true);
    triggerToast('Reset Link Sent', `Check ${resetEmail.trim()} for instructions.`);
  };

  const appendPinDigit = (d: string) => {
    if (pin.length >= 6) return;
    setPin((p) => p + d);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-5">
          <div className="text-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-white border border-[#E5E7EB] p-1 shadow-card"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kj-mark.png"
                alt="Karobar Jadeed"
                className="w-full h-full object-contain"
              />
            </Link>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 tracking-tight">
              {mode === 'login'
                ? 'Staff & Owner Sign In'
                : mode === 'forgot'
                ? 'Reset Your Password'
                : 'Quick Staff PIN Switch'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Karobar Jadeed Restaurant SaaS Workspace
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7">
            {formError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800"
              >
                {formError}
              </div>
            )}

            {resetSent && (
              <div
                role="status"
                className="mb-4 p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#0D6EFD] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Password reset link sent to {resetEmail.trim()}.</span>
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@restaurant.com"
                      className="w-full pl-10 pr-3.5 min-h-[44px] text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/20 focus:border-[#0D6EFD]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setResetSent(false);
                        setMode('forgot');
                      }}
                      className="text-xs font-bold text-[#0D6EFD] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-11 min-h-[44px] text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/20 focus:border-[#0D6EFD]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-[#0D6EFD] text-white text-sm font-extrabold flex items-center justify-center gap-2 hover:opacity-95 transition shadow-sm disabled:opacity-50"
                >
                  <span>{submitting ? 'Signing In…' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setMode('pin');
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold flex items-center justify-center gap-2 transition"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Shared Tablet? Quick Staff PIN Switch</span>
                  </button>
                </div>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Registered Staff Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="owner@restaurant.com"
                      className="w-full pl-10 pr-3.5 min-h-[44px] text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/20 focus:border-[#0D6EFD]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-[#0D6EFD] text-white text-sm font-extrabold hover:opacity-95 transition disabled:opacity-50"
                >
                  {submitting ? 'Sending…' : 'Send Password Reset Link'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setMode('login');
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Email Sign In</span>
                </button>
              </form>
            )}

            {mode === 'pin' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-500 text-center">
                  Sign in with Email &amp; Password first to activate a shared tablet session.
                </p>
                <div className="flex justify-center gap-2 py-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-3.5 h-3.5 rounded-full border ${
                        i < pin.length
                          ? 'bg-[#0D6EFD] border-[#0D6EFD]'
                          : 'bg-slate-100 border-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', '⌫'].map(
                    (key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          if (key === 'Clear') setPin('');
                          else if (key === '⌫') setPin((p) => p.slice(0, -1));
                          else appendPinDigit(key);
                        }}
                        className="min-h-[48px] rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-extrabold text-slate-800 transition"
                      >
                        {key}
                      </button>
                    )
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPin('');
                    setMode('login');
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Email Sign In</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
      <AgencyFooter />
    </div>
  );
}
