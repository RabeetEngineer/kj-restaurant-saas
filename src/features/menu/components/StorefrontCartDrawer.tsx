'use client';

import React from 'react';
import {
  StorefrontOrderPanel,
  type StorefrontOrderPanelProps,
} from './StorefrontOrderPanel';

export type {
  CheckoutFieldErrors,
  ConfirmedOrderSummary,
  StorefrontOrderMode,
} from './StorefrontOrderPanel';

interface StorefrontCartDrawerProps extends Omit<StorefrontOrderPanelProps, 'className'> {
  open: boolean;
  onClose: () => void;
}

export function StorefrontCartDrawer({
  open,
  onClose,
  confirmedOrder,
  onReturnToMenu,
  ...panelProps
}: StorefrontCartDrawerProps) {
  if (!open) return null;

  const handleClose = () => {
    if (confirmedOrder && onReturnToMenu) {
      onReturnToMenu();
    } else {
      onClose();
    }
  };

  return (
    <div
      className="lg:hidden fixed inset-0 z-50 bg-[#0E2F24]/50 backdrop-blur-[2px] flex items-end"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Your Order"
    >
      <div
        className="w-full h-[90dvh] rounded-t-[20px] overflow-hidden shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <StorefrontOrderPanel
          {...panelProps}
          confirmedOrder={confirmedOrder}
          onReturnToMenu={onReturnToMenu}
          onClose={handleClose}
          className="h-full rounded-b-none rounded-t-[20px] border-x-0 border-b-0"
        />
      </div>
    </div>
  );
}
