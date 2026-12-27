'use client';

import React, { useState } from 'react';
import { CheckCircle2, ChefHat, ClipboardList, QrCode, Sparkles } from 'lucide-react';

interface StoryStep {
  id: string;
  label: string;
  takeaway: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STORY_STEPS: StoryStep[] = [
  {
    id: 'paper',
    label: '01 · Paper Slips',
    takeaway: 'No more smudged kitchen slips or misread Urdu orders.',
    detail:
      'Replace handwritten pads and missing carbon copies with one structured digital order flow.',
    icon: ClipboardList,
  },
  {
    id: 'qr',
    label: '02 · Table QR',
    takeaway: 'Guests scan, browse bilingual dishes, and order directly.',
    detail:
      'Every table gets a branded QR menu on /m/[slug] — no app downloads and zero aggregator commissions.',
    icon: QrCode,
  },
  {
    id: 'pos-kds',
    label: '03 · Live POS & KDS',
    takeaway: 'Counter billing and kitchen tickets stay perfectly synced.',
    detail:
      'Cashiers calculate instant PKR totals with 16% GST while chefs see live timers in English and Urdu.',
    icon: ChefHat,
  },
  {
    id: 'served',
    label: '04 · Served Faster',
    takeaway: 'Hot food hits the table sooner with clean daily reports.',
    detail:
      'Track every order from Pending to Served and close the register each night without spreadsheet guesswork.',
    icon: Sparkles,
  },
];

export function StoryJourneySection() {
  const [activeId, setActiveId] = useState<string>(STORY_STEPS[0].id);
  const activeStep = STORY_STEPS.find((s) => s.id === activeId) || STORY_STEPS[0];
  const ActiveIcon = activeStep.icon;

  return (
    <div className="space-y-6">
      <div className="relative rounded-2xl overflow-hidden border border-[#CFDAD2] shadow-lg bg-gradient-to-br from-[#0E2F24] via-[#134636] to-[#0F6B4E]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/story-flow-flatlay.jpeg"
          alt="Flatlay transformation from handwritten paper order slips to Karobar Jadeed QR menu, POS terminal, and fresh Pakistani food"
          className="w-full aspect-[16/9] object-cover"
        />
      </div>

      {/* 4 Interactive Step Pills */}
      <div
        role="tablist"
        aria-label="Restaurant workflow transformation steps"
        className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
      >
        {STORY_STEPS.map((step) => {
          const isActive = step.id === activeId;
          const Icon = step.icon;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(step.id)}
              className={`min-h-[48px] px-3.5 py-2.5 rounded-[12px] border text-left flex items-center gap-2.5 transition focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 ${
                isActive
                  ? 'bg-[#0F6B4E] text-white border-[#0F6B4E] shadow-card'
                  : 'bg-white text-[#0E1F18] border-[#CFDAD2] hover:border-[#0F6B4E]/40 hover:bg-[#E6F1EB]/40'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#F7EFE1]' : 'text-[#0F6B4E]'
                }`}
              />
              <span className="text-xs sm:text-[13px] font-bold leading-tight truncate">
                {step.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Single-Line Takeaway Card */}
      <div
        role="tabpanel"
        className="rounded-[14px] bg-white border border-[#CFDAD2] shadow-card px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3"
      >
        <div className="w-10 h-10 rounded-[10px] bg-[#E3F0EA] border border-[#B8D4C6] text-[#0F6B4E] flex items-center justify-center shrink-0">
          <ActiveIcon className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-[#0E1F18] leading-snug">
            {activeStep.takeaway}
          </p>
          <p className="text-xs sm:text-[13px] text-[#42524A] mt-0.5 leading-relaxed">
            {activeStep.detail}
          </p>
        </div>
        <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E4F2EB] text-[#1E7A50] text-[11px] font-bold shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Step {STORY_STEPS.findIndex((s) => s.id === activeId) + 1} of 4
        </span>
      </div>
    </div>
  );
}
