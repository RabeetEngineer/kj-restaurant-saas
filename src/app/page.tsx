import React from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  Building2,
  Check,
  ChefHat,
  Clock,
  Globe,
  Mail,
  Phone,
  QrCode,
  Receipt,
  Sparkles,
  Store,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ScrollReveal } from '@/components/marketing/ScrollReveal';
import { StoryJourneySection } from '@/components/marketing/StoryJourneySection';

const OLD_WAY_ITEMS = [
  'Lost handwritten order slips between tables and kitchen',
  'Manual calculator mistakes during rush-hour billing',
  'Late-night cash drawer mismatches with no audit trail',
  'Zero live tracking for waiting dine-in or pickup orders',
];

const NEW_WAY_ITEMS = [
  'Instant PKR totals with accurate 16% GST calculation',
  'Live order sync straight to Counter POS & Kitchen Display',
  'Clean English + Urdu dish names across every ticket',
  'Real-time daily sales reports you can check anytime',
];

const TRUST_CARDS = [
  {
    icon: Receipt,
    title: 'PKR & 16% GST Ready',
    description:
      'Accurate tabular PKR formatting, configurable tax and service charges, and clean thermal invoices.',
  },
  {
    icon: Globe,
    title: 'English + اردو (Nastaleeq)',
    description:
      'Crisp bilingual dish and category labels tuned for fast reading at the counter and in the kitchen.',
  },
  {
    icon: Building2,
    title: 'Multi-Branch Agency Hub',
    description:
      'Manage multiple restaurant locations, themes, and feature flags from one secure super-admin console.',
  },
  {
    icon: Store,
    title: 'Desi, BBQ, Fast-Food & Cafés',
    description:
      'Built for karahi houses, grill joints, burger counters, family dining rooms, and takeaway kitchens.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F1F3EE] text-[#0E1F18] overflow-x-clip">
      {/* Chapter 0: Sticky Glass Navbar */}
      <header className="sticky top-0 z-40 bg-[#F1F3EE]/90 backdrop-blur-md border-b border-[#CFDAD2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-[10px] overflow-hidden border border-[#CFDAD2] bg-white shadow-sm shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kj-mark.webp"
                alt="Karobar Jadeed"
                width={36}
                height={36}
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <span className="block text-[15px] font-extrabold text-[#0E1F18] tracking-tight">
                Karobar Jadeed
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#42524A]">
                Restaurant SaaS
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[13px] font-semibold text-[#42524A]"
          >
            <a href="#story" className="hover:text-[#0F6B4E] transition">
              Story
            </a>
            <a href="#modules" className="hover:text-[#0F6B4E] transition">
              Modules
            </a>
            <a href="#why-jade" className="hover:text-[#0F6B4E] transition">
              Why Jade
            </a>
            <a href="#contact" className="hover:text-[#0F6B4E] transition">
              Contact
            </a>
          </nav>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs sm:text-sm font-semibold shadow-card transition shrink-0"
          >
            <span>Staff Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Chapter 0: 2-Column Hero */}
        <section className="relative py-12 sm:py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F7EFE1] border border-[#C69749]/45 text-[#8F6523] text-[11px] font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-[#C69749]" />
                Jade Heritage Hospitality Suite
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.03em] text-[#0E1F18] leading-[1.06]">
                Run Your Restaurant. Not Your Paperwork.
              </h1>

              <p className="text-sm sm:text-base text-[#42524A] leading-relaxed max-w-xl">
                Manage table QR menus, live kitchen tickets, counter POS billing, and
                multi-branch controls from one calm, commercial platform built for
                Pakistani restaurants.
              </p>

              <p
                className="font-urdu text-[18px] sm:text-[20px] font-normal text-[#0F6B4E] text-right sm:text-left leading-[1.9] overflow-visible"
                dir="rtl"
              >
                اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href="#contact"
                  className="inline-flex items-center justify-center gap-2 px-6 h-12 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-sm font-semibold shadow-card transition"
                >
                  <span>Book a Free Demo</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#story"
                  className="inline-flex items-center justify-center gap-2 px-5 h-12 rounded-[10px] bg-white hover:bg-[#E8ECE5] border border-[#CFDAD2] text-[#0E1F18] text-sm font-semibold transition"
                >
                  <span>Explore the Story</span>
                  <ArrowDown className="w-4 h-4 text-[#0F6B4E]" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative rounded-2xl overflow-hidden border border-[#CFDAD2] shadow-xl bg-gradient-to-br from-[#0E2F24] to-[#0F6B4E]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/hero-jade-pk.webp"
                  alt="Karobar Jadeed restaurant POS workspace in a modern Pakistani dining room"
                  width={1400}
                  height={875}
                  decoding="async"
                  fetchPriority="high"
                  className="w-full aspect-[16/10] object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B231B]/45 via-transparent to-transparent"
                />

                {/* Subtle Floating Status Pills */}
                <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-sm border border-[#CFDAD2] shadow-md text-[11px] font-bold text-[#0E1F18]">
                  <span className="w-2 h-2 rounded-full bg-[#1E7A50]" />
                  <span>Counter POS · Live</span>
                </div>
                <div className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0E2F24]/92 backdrop-blur-sm border border-white/15 shadow-md text-[11px] font-bold text-[#F7EFE1] tabular-nums">
                  <Receipt className="w-3.5 h-3.5 text-[#C69749]" />
                  <span>16% GST Ready</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 1: 4-Step Visual Transformation */}
        <section id="story" className="py-14 sm:py-20 bg-white border-y border-[#CFDAD2]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <ScrollReveal className="text-center max-w-2xl mx-auto space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-[#E3F0EA] border border-[#B8D4C6] text-[#0F6B4E] text-[11px] font-bold uppercase tracking-widest">
                The Journey
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E1F18] tracking-[-0.02em]">
                From Paper Slips to Served Fresh.
              </h2>
              <p className="text-sm sm:text-base text-[#42524A]">
                Click through the four steps to see how one order flows calmly from guest
                scan to kitchen pass.
              </p>
            </ScrollReveal>

            <ScrollReveal delayMs={100}>
              <StoryJourneySection />
            </ScrollReveal>
          </div>
        </section>

        {/* Chapter 2: Before vs After Contrast */}
        <section className="py-14 sm:py-20 bg-[#F1F3EE]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <ScrollReveal className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#E8ECE5] border border-[#CFDAD2] text-[#42524A] text-[11px] font-bold uppercase tracking-widest">
                The Difference
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E1F18] tracking-[-0.02em]">
                Leave Rush-Hour Chaos Behind.
              </h2>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ScrollReveal direction="left">
                <div className="h-full rounded-2xl bg-[#F9F2F2] border border-[#E6CACA] p-6 sm:p-7 space-y-5">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-[10px] bg-white border border-[#E6CACA] text-[#B94848] flex items-center justify-center shrink-0">
                      <X className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-lg font-extrabold text-[#0E1F18]">The Old Way</h3>
                      <p className="text-xs text-[#6C5858]">
                        Handwritten pads &amp; manual end-of-day math
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-3">
                    {OLD_WAY_ITEMS.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[#4A3B3B] leading-snug"
                      >
                        <X className="w-4 h-4 text-[#B94848] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="right" delayMs={120}>
                <div className="h-full rounded-2xl bg-white border-2 border-[#0F6B4E]/35 p-6 sm:p-7 shadow-card space-y-5">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-[10px] bg-[#0F6B4E] text-white flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-lg font-extrabold text-[#0E1F18]">
                        The Karobar Jadeed Way
                      </h3>
                      <p className="text-xs text-[#0F6B4E] font-semibold">
                        One calm, synchronized restaurant system
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-3">
                    {NEW_WAY_ITEMS.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[#0E1F18] font-medium leading-snug"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#E4F2EB] text-[#0F6B4E] flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Chapter 3: Alternating Editorial Story Rows */}
        <section id="modules" className="py-14 sm:py-20 bg-white border-y border-[#CFDAD2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 lg:space-y-24">
            {/* Row A: QR Menu */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <ScrollReveal direction="left" className="lg:col-span-6 space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E3F0EA] text-[#0F6B4E] text-[11px] font-bold uppercase tracking-wider">
                  <QrCode className="w-3.5 h-3.5" />
                  QR &amp; Online Menu
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E1F18] tracking-[-0.02em]">
                  Your Menu on Every Table.
                </h2>
                <p className="text-sm sm:text-base text-[#42524A] leading-relaxed">
                  Share one clean <code className="px-1.5 py-0.5 rounded bg-[#E8ECE5] text-[#0E2F24] text-xs font-bold">/m/[slug]</code> link on table standees, Instagram bio, and WhatsApp. Guests browse appetizing photos with Urdu &amp; English names and place direct commission-free Pickup or Delivery orders.
                </p>
                <ul className="space-y-2 pt-1 text-sm text-[#0E1F18] font-medium">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#0F6B4E] shrink-0" />
                    Direct Dine-In table QR &amp; Online Pickup/Delivery modes
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#0F6B4E] shrink-0" />
                    Portions, add-ons, and instant item availability toggle
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#0F6B4E] shrink-0" />
                    Zero app downloads for guests on any smartphone
                  </li>
                </ul>
              </ScrollReveal>

              <ScrollReveal direction="right" delayMs={100} className="lg:col-span-6">
                <div className="rounded-2xl bg-[#F1F3EE] border border-[#CFDAD2] p-5 sm:p-6 shadow-md space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#CFDAD2]">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-[10px] bg-[#0F6B4E] text-white flex items-center justify-center shrink-0">
                        <UtensilsCrossed className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-[#0E1F18]">
                          Table 04 · Live QR Menu
                        </p>
                        <p className="text-[11px] font-medium text-[#42524A]">
                          /m/your-restaurant?table=Table+04
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#E4F2EB] text-[#1E7A50] text-[10px] font-bold uppercase">
                      Open
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3 bg-white rounded-[12px] border border-[#CFDAD2] p-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#0E1F18]">
                          Chicken Karahi (Full)
                        </p>
                        <p
                          dir="rtl"
                          className="font-urdu text-[16px] leading-[1.6] text-[#283C33] text-right overflow-visible"
                        >
                          چکن کڑاہی
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-[#0F6B4E] tabular-nums shrink-0">
                        PKR 1,850
                      </span>
                    </div>

                    <div className="flex items-center gap-3 bg-white rounded-[12px] border border-[#CFDAD2] p-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#0E1F18]">
                          Beef Seekh Kebab
                        </p>
                        <p
                          dir="rtl"
                          className="font-urdu text-[16px] leading-[1.6] text-[#283C33] text-right overflow-visible"
                        >
                          بیف سیخ کباب
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-[#0F6B4E] tabular-nums shrink-0">
                        PKR 850
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs font-bold text-[#0E1F18]">
                    <span>Direct Order · 0% Commission</span>
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[9px] bg-[#0F6B4E] text-white">
                      Send to Kitchen
                    </span>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Row B: Kitchen Display */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <ScrollReveal direction="left" className="lg:col-span-6 order-2 lg:order-1">
                <div className="relative rounded-2xl overflow-hidden border border-[#CFDAD2] shadow-lg bg-gradient-to-br from-[#0E2F24] to-[#0F6B4E]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/kds-feature-pk.webp"
                    alt="Kitchen Display System showing live restaurant orders in a Pakistani kitchen"
                    width={1200}
                    height={750}
                    loading="lazy"
                    decoding="async"
                    className="w-full aspect-[16/10] object-cover"
                  />
                </div>
              </ScrollReveal>

              <ScrollReveal
                direction="right"
                delayMs={100}
                className="lg:col-span-6 space-y-4 order-1 lg:order-2"
              >
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E3F0EA] text-[#0F6B4E] text-[11px] font-bold uppercase tracking-wider">
                  <ChefHat className="w-3.5 h-3.5" />
                  Kitchen Display System
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E1F18] tracking-[-0.02em]">
                  A Calm, Faster Kitchen.
                </h2>
                <p className="text-sm sm:text-base text-[#42524A] leading-relaxed">
                  Every order placed at the counter or via QR lands instantly on the
                  Kitchen Display screen with large ticket numbers, prep timers, and clear
                  Urdu + English dish names so chefs stay focused on the food.
                </p>
                <ul className="space-y-2 pt-1 text-sm text-[#0E1F18] font-medium">
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#0F6B4E] shrink-0" />
                    Live ticket timers with clear delayed-order visibility
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#0F6B4E] shrink-0" />
                    One-tap Start Cooking, Mark Ready, and KOT print
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#0F6B4E] shrink-0" />
                    No shouting across the pass or missing paper slips
                  </li>
                </ul>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Chapter 4: Built for Pakistani Restaurants (Trust Bento Row) */}
        <section id="why-jade" className="py-14 sm:py-20 bg-[#F1F3EE]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <ScrollReveal className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#F7EFE1] border border-[#C69749]/45 text-[#8F6523] text-[11px] font-bold uppercase tracking-widest">
                Why Jade Heritage
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E1F18] tracking-[-0.02em]">
                Built for Pakistani Restaurants.
              </h2>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {TRUST_CARDS.map((card, idx) => {
                const Icon = card.icon;
                return (
                  <ScrollReveal key={card.title} delayMs={idx * 70}>
                    <div className="h-full rounded-[14px] bg-white border border-[#CFDAD2] shadow-card p-5 space-y-3 hover:border-[#0F6B4E]/40 transition">
                      <div className="w-11 h-11 rounded-[12px] bg-[#E3F0EA] border border-[#B8D4C6] text-[#0F6B4E] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-extrabold text-[#0E1F18]">
                        {card.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#42524A] leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Chapter 5: Closing Deep-Forest CTA Band */}
        <section id="contact" className="py-12 sm:py-16 bg-[#F1F3EE]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="rounded-2xl bg-[#0E2F24] border border-[#1E4F3E] shadow-xl px-6 py-12 sm:px-12 sm:py-16 text-center space-y-5">
                <span className="inline-block px-3 py-1 rounded-full bg-[#C69749]/20 border border-[#C69749]/50 text-[#F7EFE1] text-[11px] font-bold uppercase tracking-widest">
                  Karobar Jadeed · Pakistan
                </span>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-[-0.025em] max-w-2xl mx-auto leading-[1.1]">
                  Ready to Upgrade Your Restaurant?
                </h2>
                <p
                  className="font-urdu text-[18px] sm:text-[22px] font-normal text-[#F7EFE1] leading-[1.9] overflow-visible"
                  dir="rtl"
                >
                  اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href="https://wa.me/923116343478"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 h-12 rounded-[10px] bg-[#0F6B4E] hover:bg-[#14825F] border border-[#248A6A] text-white text-sm font-semibold shadow-md transition"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Book a Free Demo</span>
                  </a>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center gap-2 px-6 h-12 rounded-[10px] bg-white hover:bg-[#F7EFE1] text-[#0E2F24] text-sm font-semibold shadow-md transition"
                  >
                    <span>Staff Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <p className="text-xs text-[#C7D9D0] pt-1">
                  Call or WhatsApp <strong className="text-white tabular-nums">0311-6343478</strong> ·{' '}
                  <a
                    href="mailto:karobarjadeed786@gmail.com"
                    className="underline hover:text-white"
                  >
                    karobarjadeed786@gmail.com
                  </a>
                </p>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#CFDAD2] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-[9px] overflow-hidden border border-[#CFDAD2] bg-white shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kj-mark.webp"
                alt="Karobar Jadeed"
                width={36}
                height={36}
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="text-xs text-[#42524A]">
              <p className="font-bold text-[#0E1F18]">Karobar Jadeed</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                <a
                  href="https://www.karobar-jadeed.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0F6B4E] font-medium"
                >
                  www.karobar-jadeed.com
                </a>
                <a
                  href="https://wa.me/923116343478"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#0F6B4E] font-medium tabular-nums"
                >
                  <Phone className="w-3 h-3" />
                  0311-6343478
                </a>
                <a
                  href="mailto:karobarjadeed786@gmail.com"
                  className="inline-flex items-center gap-1 hover:text-[#0F6B4E] font-medium"
                >
                  <Mail className="w-3 h-3" />
                  karobarjadeed786@gmail.com
                </a>
              </div>
            </div>
          </div>

          <div
            className="font-urdu text-[16px] sm:text-[18px] font-normal text-[#0F6B4E] leading-[1.9] overflow-visible"
            dir="rtl"
          >
            اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-[10px] border border-[#CFDAD2] bg-[#F1F3EE] hover:bg-[#E3F0EA] hover:border-[#0F6B4E]/40 hover:text-[#0F6B4E] text-xs font-semibold text-[#0E1F18] transition shrink-0"
          >
            <span>Staff Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
