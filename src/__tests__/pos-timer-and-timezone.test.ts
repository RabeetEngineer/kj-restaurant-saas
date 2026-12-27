import { describe, expect, it } from 'vitest';
import {
  formatPktDateTime,
  formatPktTime,
  formatPrepTimerStatus,
  parseUtcTimestamp,
} from '@/features/pos-billing/utils';

describe('POS UTC Timestamp Parsing & Asia/Karachi (PKT) Formatting', () => {
  it('parses ISO UTC, offset-less ISO, and SQL space timestamps identically as UTC', () => {
    const expected = Date.UTC(2026, 11, 26, 3, 40, 0); // 2026-12-26T03:40:00Z
    expect(parseUtcTimestamp('2026-12-26T03:40:00Z')).toBe(expected);
    expect(parseUtcTimestamp('2026-12-26T03:40:00+00:00')).toBe(expected);
    expect(parseUtcTimestamp('2026-12-26T03:40:00')).toBe(expected);
    expect(parseUtcTimestamp('2026-12-26 03:40:00')).toBe(expected);
    expect(parseUtcTimestamp('2026-12-26 03:40:00+00')).toBe(expected);
  });

  it('formats UTC timestamps explicitly in Asia/Karachi (+05:00)', () => {
    // 03:40 UTC -> 08:40 AM PKT
    expect(formatPktTime('2026-12-26T03:40:00Z')).toBe('8:40 AM');
    expect(formatPktDateTime('2026-12-26T03:40:00Z')).toBe('Dec 26, 08:40 AM');

    // Day rollover: 20:15 UTC on Dec 26 -> 01:15 AM PKT on Dec 27
    expect(formatPktTime('2026-12-26T20:15:00Z')).toBe('1:15 AM');
    expect(formatPktDateTime('2026-12-26T20:15:00Z')).toBe('Dec 27, 01:15 AM');
  });

  it('returns null / empty string for invalid timestamps', () => {
    expect(parseUtcTimestamp('')).toBeNull();
    expect(parseUtcTimestamp('not-a-date')).toBeNull();
    expect(formatPktTime('invalid')).toBe('');
    expect(formatPktDateTime('invalid')).toBe('');
  });
});

describe('POS Recent Orders Prep Timer Formatting', () => {
  it('shows remaining mins for on-time and warning orders', () => {
    expect(formatPrepTimerStatus(0, 20)).toEqual({
      label: '20 Mins',
      remainingMins: 20,
      isDelayed: false,
      isWarning: false,
      progressPct: 0,
    });

    expect(formatPrepTimerStatus(15, 20)).toEqual({
      label: '5 Mins',
      remainingMins: 5,
      isDelayed: false,
      isWarning: true,
      progressPct: 75,
    });

    expect(formatPrepTimerStatus(20, 20)).toEqual({
      label: '0 Mins',
      remainingMins: 0,
      isDelayed: false,
      isWarning: true,
      progressPct: 100,
    });
  });

  it('formats overdue under 60 minutes as "Overdue Xm" with progress clamped to 100%', () => {
    expect(formatPrepTimerStatus(21, 20)).toEqual({
      label: 'Overdue 1m',
      remainingMins: -1,
      isDelayed: true,
      isWarning: false,
      progressPct: 100,
    });

    expect(formatPrepTimerStatus(79, 20)).toEqual({
      label: 'Overdue 59m',
      remainingMins: -59,
      isDelayed: true,
      isWarning: false,
      progressPct: 100,
    });
  });

  it('formats overdue 60+ minutes as "Overdue Xh Ym" with progress clamped to 100%', () => {
    expect(formatPrepTimerStatus(80, 20)).toEqual({
      label: 'Overdue 1h 0m',
      remainingMins: -60,
      isDelayed: true,
      isWarning: false,
      progressPct: 100,
    });

    expect(formatPrepTimerStatus(360, 20)).toEqual({
      label: 'Overdue 5h 40m',
      remainingMins: -340,
      isDelayed: true,
      isWarning: false,
      progressPct: 100,
    });

    expect(formatPrepTimerStatus(382, 20)).toEqual({
      label: 'Overdue 6h 2m',
      remainingMins: -362,
      isDelayed: true,
      isWarning: false,
      progressPct: 100,
    });
  });
});
