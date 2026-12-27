import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  countHiddenCartItemsBelowFold,
  isLocalDraftOrder,
} from '@/features/pos-billing/utils';
import type { Order } from '@/features/orders';

describe('POS draft-to-kitchen guard', () => {
  it('identifies unsubmitted local draft orders vs persisted DB orders', () => {
    const localDraft: Pick<Order, 'dbId'> = { dbId: undefined };
    const persistedOrder: Pick<Order, 'dbId'> = {
      dbId: '11111111-2222-3333-4444-555555555555',
    };

    expect(isLocalDraftOrder(localDraft)).toBe(true);
    expect(isLocalDraftOrder(persistedOrder)).toBe(false);
    expect(isLocalDraftOrder(null)).toBe(false);
  });

  it('does not insert a pending order row inside addToBill or handleResumeHeldOrder', () => {
    const posFile = path.resolve(
      process.cwd(),
      'src/features/pos-billing/PosTerminal.tsx'
    );
    const source = fs.readFileSync(posFile, 'utf8');

    const addToBillStart = source.indexOf('const addToBill = async');
    const persistStart = source.indexOf('const persistDraftOrderToDb = async');
    expect(addToBillStart).toBeGreaterThan(-1);
    expect(persistStart).toBeGreaterThan(addToBillStart);

    const addToBillBody = source.slice(addToBillStart, persistStart);
    expect(addToBillBody).not.toMatch(/\.from\(\s*['"]orders['"]\s*\)\.insert/);
    expect(addToBillBody).not.toMatch(/setOrders\(\s*\(prev\)\s*=>\s*\[/);
    expect(addToBillBody).toMatch(/setDraftOrder\(newDraft\)/);

    const resumeStart = source.indexOf('const handleResumeHeldOrder =');
    const deleteHeldStart = source.indexOf('const handleDeleteHeldOrder =');
    expect(resumeStart).toBeGreaterThan(-1);
    expect(deleteHeldStart).toBeGreaterThan(resumeStart);

    const resumeBody = source.slice(resumeStart, deleteHeldStart);
    expect(resumeBody).not.toMatch(/setOrders\(/);
    expect(resumeBody).toMatch(/setDraftOrder\(restoredOrder\)/);

    // Explicit submit handlers must be the only callers of persistDraftOrderToDb.
    const persistCalls = source.match(/persistDraftOrderToDb\(/g) ?? [];
    expect(persistCalls.length).toBe(2);
  });
});

describe('POS cart scroll hint hidden-item counter', () => {
  it('returns 1 when Total Menus is 2 (1 visible, 1 tall item hidden below fold)', () => {
    // Container visible bottom is 200px.
    // Item 1 (selected card): 0..115px (visible).
    // Item 2 (compact/tall card): 121..290px (extends 90px past fold; old px/52 formula wrongly returned 2).
    const hidden = countHiddenCartItemsBelowFold(
      200,
      [
        { top: 0, bottom: 115 },
        { top: 121, bottom: 290 },
      ],
      12
    );
    expect(hidden).toBe(1);
  });

  it('returns 0 when all cart items fit inside the fold tolerance', () => {
    const hidden = countHiddenCartItemsBelowFold(
      240,
      [
        { top: 0, bottom: 115 },
        { top: 121, bottom: 248 },
      ],
      12
    );
    expect(hidden).toBe(0);
  });

  it('returns exact count when multiple items are below the fold', () => {
    const hidden = countHiddenCartItemsBelowFold(
      180,
      [
        { top: 0, bottom: 100 },
        { top: 106, bottom: 165 },
        { top: 171, bottom: 230 },
        { top: 236, bottom: 300 },
      ],
      12
    );
    expect(hidden).toBe(2);
  });

  it('returns 0 when cart is empty', () => {
    expect(countHiddenCartItemsBelowFold(200, [], 12)).toBe(0);
  });
});
