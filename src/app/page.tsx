import React from 'react';
import Link from 'next/link';
import { ArrowRight, QrCode, ChefHat, CreditCard, ShieldCheck } from 'lucide-react';
import { AgencyFooter } from '@/shared/components/ui';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827]">
      <header className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/kj-mark.png"
              alt="Karobar Jadeed"
              className="w-9 h-9 rounded-lg object-contain bg-white border border-[#E5E7EB] p-0.5"
            />
            <div>
              <span className="font-bold text-sm sm:text-base text-[#111827] block leading-tight">
                Karobar Jadeed
              </span>
              <span className="text-[11px] font-medium text-[#6B7280] block">
                Restaurant POS &amp; Menu
              </span>
            </div>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-white border border-[#E5E7EB] text-[#111827] hover:bg-[#F8FAFC] text-xs sm:text-sm font-semibold transition"
          >
            <span>Staff Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col justify-center">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB] text-xs font-semibold">
            QR Menu • Kitchen Display • POS
          </span>
          <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] leading-tight">
            Simple POS &amp; Kitchen System for Restaurants.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#6B7280] leading-relaxed">
            Take counter and table orders, manage kitchen tickets, track tables, and view
            daily sales — all in one fast system built for local restaurants.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 h-12 rounded-xl bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-sm font-semibold shadow-card transition"
            >
              <span>Open Staff Portal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: <QrCode className="w-5 h-5" />,
              title: 'QR & Online Menu',
              desc: 'Customers scan, browse, and order from their table or phone.',
            },
            {
              icon: <ChefHat className="w-5 h-5" />,
              title: 'Kitchen Display',
              desc: 'Live tickets, prep timers, and instant ready alerts for chefs.',
            },
            {
              icon: <CreditCard className="w-5 h-5" />,
              title: 'Counter POS',
              desc: 'Fast billing, split bills, GST, and thermal or WhatsApp receipts.',
            },
            {
              icon: <ShieldCheck className="w-5 h-5" />,
              title: 'Admin & Reports',
              desc: 'Manage menu items, tables, staff access, and daily sales.',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="bg-white rounded-xl p-5 border border-[#E5E7EB] shadow-card"
            >
              <div className="w-10 h-10 rounded-lg bg-[#F3F4F6] text-[#374151] flex items-center justify-center mb-3">
                {card.icon}
              </div>
              <h2 className="text-sm font-bold text-[#111827]">{card.title}</h2>
              <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <AgencyFooter />
    </div>
  );
}
