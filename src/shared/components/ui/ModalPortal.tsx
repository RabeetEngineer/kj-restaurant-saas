'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  open: boolean;
  onClose?: () => void;
  ariaLabel: string;
  align?: 'center' | 'bottom-or-center' | 'drawer-right';
  children: React.ReactNode;
}

/**
 * Renders overlays cleanly into document.body with a shared Jade Heritage
 * blurred backdrop, z-[120] stacking above sticky navbars, and Escape handling.
 */
export function ModalPortal({
  open,
  onClose,
  ariaLabel,
  align = 'bottom-or-center',
  children,
}: ModalPortalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const alignClass =
    align === 'drawer-right'
      ? 'flex items-end sm:items-stretch sm:justify-end p-0'
      : align === 'center'
      ? 'flex items-center justify-center p-4 sm:p-6 overflow-y-auto'
      : 'flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto';

  return createPortal(
    <div
      className={`fixed inset-0 z-[120] bg-[#0B221B]/50 backdrop-blur-[3px] ${alignClass}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      {children}
    </div>,
    document.body
  );
}
