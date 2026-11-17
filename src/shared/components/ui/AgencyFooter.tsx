'use client';

import React from 'react';

export function AgencyFooter() {
  return (
    <footer className="bg-white border-t border-slate-200/80 py-4 px-4 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <div className="text-xs text-slate-500">
          Powered by{' '}
          <a
            href="https://www.karobar-jadeed.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-extrabold text-[#0B2559] hover:underline"
          >
            Karobar Jadeed
          </a>{' '}
          • www.karobar-jadeed.com •{' '}
          <a
            href="https://wa.me/923116343478"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#059669] hover:underline"
          >
            0311-6343478
          </a>
        </div>
        <div className="font-urdu text-xs text-[#0B2559] font-bold" dir="rtl">
          اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے
        </div>
      </div>
    </footer>
  );
}
