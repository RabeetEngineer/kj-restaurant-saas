import React from 'react';
import Link from 'next/link';
import { ArrowRight, QrCode, ChefHat, CreditCard, ShieldCheck } from 'lucide-react';
import { AgencyFooter } from '@/shared/components/ui';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FB] text-slate-900">
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#0B2559] text-white font-extrabold flex items-center justify-center shadow-sm">
              KJ
            </div>
            <div>
              <span className="font-extrabold text-sm sm:text-base text-slate-900 block leading-tight">
                Karobar Jadeed
              </span>
              <span className="text-[11px] font-semibold text-slate-500 block">
                Restaurant Operating System
              </span>
            </div>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#0B2559] text-white text-xs sm:text-sm font-extrabold hover:opacity-95 transition shadow-sm"
          >
            <span>Staff Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col justify-center">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#059669] border border-emerald-200 text-xs font-extrabold">
            Multi-Tenant QR Menu • Kitchen KDS • Counter POS
          </span>
          <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0B2559] leading-tight">
            Modern Dining &amp; POS Platform for Growing Restaurants.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            White-label customer QR storefronts, real-time Kitchen Display Systems,
            tablet-ready Counter POS, and owner analytics — built for PKR, AED, GBP, and
            USD hospitality teams.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 min-h-[48px] rounded-2xl bg-[#059669] text-white text-sm font-extrabold shadow-md hover:opacity-95 transition"
            >
              <span>Sign In to Staff Portal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: <QrCode className="w-5 h-5" />,
              title: 'QR & Online Menu',
              desc: 'Table QR ordering & Delivery/Pickup storefronts with Urdu dual-language.',
            },
            {
              icon: <ChefHat className="w-5 h-5" />,
              title: 'Live Kitchen KDS',
              desc: 'FIFO ticket board, 15-minute late alerts, and real-time audio chimes.',
            },
            {
              icon: <CreditCard className="w-5 h-5" />,
              title: 'Counter POS',
              desc: 'Floor map, split billing, GST/service math, thermal & WhatsApp receipts.',
            },
            {
              icon: <ShieldCheck className="w-5 h-5" />,
              title: 'Owner & Agency',
              desc: 'Role-gated menu, table, staff CRUD and multi-tenant brand controls.',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F4F8FB] text-[#0B2559] flex items-center justify-center mb-3">
                {card.icon}
              </div>
              <h2 className="text-sm font-extrabold text-slate-900">{card.title}</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <AgencyFooter />
    </div>
  );
}
