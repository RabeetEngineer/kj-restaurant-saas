'use client';

import React from 'react';

export function AgencyFooter() {
  return (
    <footer className="bg-white dark:bg-[#14201B] border-t border-[#E3E8DF] dark:border-[#25372E] py-4 px-4 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <div className="text-xs text-[#68736C] dark:text-[#9AA89F]">
          Powered by{' '}
          <a
            href="https://www.karobar-jadeed.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#176B52] hover:text-[#125640] hover:underline"
          >
            Karobar Jadeed
          </a>{' '}
          • www.karobar-jadeed.com •{' '}
          <a
            href="https://wa.me/923116343478"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#176B52] hover:text-[#125640] hover:underline tabular-nums"
          >
            0311-6343478
          </a>
        </div>
        <div className="font-urdu text-[16px] font-normal text-[#0F6B4E] leading-[1.85] overflow-visible" dir="rtl">
          اپنے کاروبار کو جدید کریں، کاروبار جدید کے ذریعے
        </div>
      </div>
    </footer>
  );
}
