'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  QrCode,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { getHomeRouteForRole, useStaffSession } from '@/features/auth';

type AuthMode = 'login' | 'forgot' | 'pin';

const BRAND_HIGHLIGHTS = [
  {
    icon: CreditCard,
    title: 'Counter & Table POS',
    desc: 'Fast billing, 16% GST math, discounts, split bills, and receipt printing.',
  },
  {
    icon: ChefHat,
    title: 'Live Kitchen Display',
    desc: 'Real-time order tickets, prep timers, and instant ready status updates.',
  },
  {
    icon: QrCode,
    title: 'English & Urdu QR Menus',
    desc: 'Bilingual storefront menus for dine-in table scanning and online orders.',
  },
];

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
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F1F3EE] text-[#0E1F18]">
      {/* Left Brand Panel (Full-bleed photography with rich dark-jade gradient overlay) */}
      <aside className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-gradient-to-br from-[#0B231B] to-[#0E2F24] text-white p-10 xl:p-14 flex-col justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/login-jade-pk.webp"
          alt="Modern Pakistani restaurant dining atmosphere"
          width={1100}
          height={1375}
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B231B]/95 via-[#0E2F24]/60 to-[#0E2F24]/25"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-12 h-12 rounded-[14px] bg-white p-1.5 shadow-elevated flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kj-mark.webp"
                alt="Karobar Jadeed"
                width={48}
                height={48}
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight leading-tight drop-shadow-sm">
                Karobar Jadeed
              </span>
              <span className="block text-xs text-[#E3F0EA] font-medium drop-shadow-sm">
                Restaurant SaaS Platform
              </span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 my-10 max-w-lg space-y-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#C69749]/25 border border-[#C69749]/55 text-[#F7EFE1] text-[11px] font-bold mb-4 backdrop-blur-sm">
              Jade Heritage Hospitality Suite
            </span>
            <h1 className="text-3xl xl:text-4xl font-extrabold tracking-[-0.025em] leading-[1.12] drop-shadow-sm">
              Run Your Restaurant. Not Your Paperwork.
            </h1>
            <p className="font-urdu text-[18px] sm:text-[20px] font-normal text-[#F7EFE1] mt-3 text-right leading-[1.9] drop-shadow-sm overflow-visible" dir="rtl">
              اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے
            </p>
          </div>

          <div className="rounded-[16px] bg-[#0B231B]/65 backdrop-blur-md border border-white/15 p-4 space-y-3">
            {BRAND_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-[12px] bg-[#0E2F24]/60 border border-white/10 p-3.5"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-[#0F6B4E] text-white flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#DCEAE3] mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-[#DCEAE3]">
          <span className="font-medium">www.karobar-jadeed.com</span>
          <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
            <span className="w-2 h-2 rounded-full bg-[#1E7A50]" />
            0311-6343478
          </span>
        </div>
      </aside>

      {/* Right Sign-In Panel */}
      <main className="lg:col-span-6 flex flex-col justify-between min-h-screen bg-[#F1F3EE] px-4 sm:px-8 py-8">
        <div className="flex items-center justify-between max-w-[440px] lg:max-w-full w-full mx-auto">
          <Link href="/" className="inline-flex lg:hidden items-center gap-2.5">
            <div className="w-9 h-9 rounded-[9px] bg-white border border-[#E3E8DF] p-1 shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kj-mark.webp"
                alt="Karobar Jadeed"
                width={48}
                height={48}
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-sm font-bold text-[#202C26]">Karobar Jadeed</span>
          </Link>

          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#68736C] hover:text-[#176B52] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center py-8">
          <div className="max-w-[440px] w-full rounded-[18px] border border-[#E3E8DF] bg-white p-7 sm:p-9 shadow-elevated">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#202C26]">
                {mode === 'login'
                  ? 'Welcome Back'
                  : mode === 'forgot'
                  ? 'Reset your password'
                  : 'Quick Staff PIN Switch'}
              </h2>
              <p className="text-sm text-[#68736C] mt-1">
                {mode === 'login'
                  ? 'Sign in to your restaurant workspace.'
                  : mode === 'forgot'
                  ? 'We will email you a secure password reset link.'
                  : 'Switch active cashier or kitchen staff on this shared tablet.'}
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-[10px] bg-[#F9EAEA] border border-[#ECCACA] text-xs font-semibold text-[#C45454]"
              >
                {formError}
              </div>
            )}

            {resetSent && (
              <div
                role="status"
                className="mb-5 p-3.5 rounded-[10px] bg-[#E7F3EC] border border-[#C3E2CF] text-xs font-semibold text-[#26845B] flex items-center gap-2"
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
                    className="block text-xs font-semibold text-[#202C26] mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="flex items-center h-12 rounded-[10px] border border-[#D2DAD0] bg-white focus-within:border-[#176B52] focus-within:ring-2 focus-within:ring-[#176B52]/15 transition px-3.5 gap-2.5">
                    <Mail className="w-4 h-4 text-[#A1AAA2] shrink-0" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@restaurant.com"
                      className="w-full h-full bg-transparent text-sm text-[#202C26] placeholder:text-[#A1AAA2] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-[#202C26]"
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
                      className="text-xs font-semibold text-[#176B52] hover:text-[#125640] hover:underline transition"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="flex items-center h-12 rounded-[10px] border border-[#D2DAD0] bg-white focus-within:border-[#176B52] focus-within:ring-2 focus-within:ring-[#176B52]/15 transition pl-3.5 pr-1.5 gap-2.5">
                    <Lock className="w-4 h-4 text-[#A1AAA2] shrink-0" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full h-full bg-transparent text-sm text-[#202C26] placeholder:text-[#A1AAA2] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="w-9 h-9 rounded-[8px] flex items-center justify-center text-[#68736C] hover:bg-[#EDF1EA] hover:text-[#202C26] transition shrink-0"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-card transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing In…</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="relative py-2 flex items-center">
                  <div className="flex-grow border-t border-[#E3E8DF]" />
                  <span className="shrink-0 mx-3 text-[11px] font-semibold uppercase tracking-wider text-[#A1AAA2]">
                    OR
                  </span>
                  <div className="flex-grow border-t border-[#E3E8DF]" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setMode('pin');
                  }}
                  className="w-full h-11 rounded-[10px] bg-white hover:bg-[#EDF1EA] border border-[#D2DAD0] text-[#202C26] text-xs font-semibold flex items-center justify-center gap-2 transition"
                >
                  <KeyRound className="w-4 h-4 text-[#176B52]" />
                  <span>Shared Tablet? Quick Staff PIN Switch</span>
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-xs font-semibold text-[#202C26] mb-1.5"
                  >
                    Registered Staff Email
                  </label>
                  <div className="flex items-center h-12 rounded-[10px] border border-[#D2DAD0] bg-white focus-within:border-[#176B52] focus-within:ring-2 focus-within:ring-[#176B52]/15 transition px-3.5 gap-2.5">
                    <Mail className="w-4 h-4 text-[#A1AAA2] shrink-0" />
                    <input
                      id="reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="owner@restaurant.com"
                      className="w-full h-full bg-transparent text-sm text-[#202C26] placeholder:text-[#A1AAA2] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-card transition disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending…</span>
                    </>
                  ) : (
                    <span>Send Password Reset Link</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setMode('login');
                  }}
                  className="w-full h-11 rounded-[10px] bg-white hover:bg-[#EDF1EA] border border-[#D2DAD0] text-[#202C26] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Email Sign In</span>
                </button>
              </form>
            )}

            {mode === 'pin' && (
              <div className="space-y-4">
                <p className="text-xs text-[#68736C] text-center bg-[#F6F7F3] border border-[#E3E8DF] rounded-[10px] p-3">
                  Sign in with Email &amp; Password first to activate a shared tablet
                  session.
                </p>
                <div className="flex justify-center gap-2.5 py-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-3.5 h-3.5 rounded-full border transition ${
                        i < pin.length
                          ? 'bg-[#176B52] border-[#176B52] scale-110'
                          : 'bg-[#EDF1EA] border-[#D2DAD0]'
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
                        className="h-12 rounded-[10px] bg-[#F6F7F3] hover:bg-[#E6F1EB] border border-[#E3E8DF] hover:border-[#C5DDD1] text-sm font-bold text-[#202C26] hover:text-[#176B52] transition tabular-nums"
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
                  className="w-full h-11 rounded-[10px] bg-white hover:bg-[#EDF1EA] border border-[#D2DAD0] text-[#202C26] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Email Sign In</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <footer className="text-center space-y-1 max-w-[440px] mx-auto w-full pt-2">
          <p className="text-[11px] sm:text-xs text-[#68736C]">
            Powered by{' '}
            <a
              href="https://www.karobar-jadeed.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#176B52] hover:underline"
            >
              Karobar Jadeed
            </a>{' '}
            · www.karobar-jadeed.com ·{' '}
            <a
              href="https://wa.me/923116343478"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#176B52] hover:underline tabular-nums"
            >
              0311-6343478
            </a>
          </p>
          <p className="font-urdu text-[16px] font-normal text-[#0F6B4E] leading-[1.85] overflow-visible" dir="rtl">
            اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے
          </p>
        </footer>
      </main>
    </div>
  );
}
