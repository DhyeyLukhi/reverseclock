import { afterEach, describe, it, expect, vi } from 'vitest';
import {
  calculateCountdownParts,
  calculateRemaining,
  formatCountdownStatus,
  splitRemaining,
  completionState,
  isExpired,
  HOUR_MS,
  COMPLETION_RETENTION_MS,
  createClockRecord,
  getDisplayFormatForTarget,
  getClockDisplayFormat,
  getDisplayUnits,
  getUnitDigitWidth,
} from '../src/clock/engine.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('countdown engine', () => {
  it('calculates one second and clamps exact/past completion', () => {
    expect(calculateRemaining(1000, 999)).toBe(1);
    expect(calculateRemaining(1000, 1000)).toBe(0);
    expect(calculateRemaining(1000, 1500)).toBe(0);
  });

  it('splits remaining time across units', () => {
    expect(splitRemaining(90061000)).toEqual({
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
    });
    expect(splitRemaining(59999)).toEqual({
      days: 0,
      hours: 0,
      minutes: 1,
      seconds: 0,
    });
  });

  it('pads days to two digits and expands for larger values', () => {
    expect(getUnitDigitWidth(0)).toBe(2);
    expect(getUnitDigitWidth(99)).toBe(2);
    expect(getUnitDigitWidth(100)).toBe(3);
  });

  it('keeps a full minute initially and counts down once per second to zero', () => {
    const targetTimestamp = new Date(2025, 0, 1, 12, 17).getTime();
    const clock = { targetTimestamp, displayFormat: 'days' };

    for (let elapsedSeconds = 0; elapsedSeconds <= 60; elapsedSeconds += 1) {
      const remainingSeconds = 60 - elapsedSeconds;
      const now = targetTimestamp - remainingSeconds * 1000;
      const parts = calculateCountdownParts(clock, now);
      expect(parts.minutes).toBe(Math.floor(remainingSeconds / 60));
      expect(parts.seconds).toBe(remainingSeconds % 60);
      expect(formatCountdownStatus(clock, now).split(' : ').slice(-2)).toEqual([
        String(Math.floor(remainingSeconds / 60)).padStart(2, '0'),
        String(remainingSeconds % 60).padStart(2, '0'),
      ]);
    }

    expect(calculateCountdownParts(clock, targetTimestamp - 59500)).toMatchObject({
      minutes: 1,
      seconds: 0,
    });
    expect(calculateCountdownParts(clock, targetTimestamp + 1)).toMatchObject({
      minutes: 0,
      seconds: 0,
    });
  });

  it('uses the target timestamp as the completion timestamp', () => {
    expect(completionState(5000, 9000)).toBe(5000);
  });

  it('expires completed clocks exactly 72 hours after the target', () => {
    const clock = createClockRecord({
      id: 'test',
      title: 'Test',
      targetTimestamp: 1000,
    });
    expect(clock.completedAt).toBe(1000);
    expect(clock.expiresAt).toBe(1000 + COMPLETION_RETENTION_MS);
    expect(isExpired(clock, clock.expiresAt - 1)).toBe(false);
    expect(isExpired(clock, clock.expiresAt)).toBe(true);
  });

  it('selects formats at exact calendar month and year boundaries', () => {
    const createdAt = new Date(2025, 0, 31, 12).getTime();
    expect(getDisplayFormatForTarget(new Date(2025, 1, 27, 12).getTime(), createdAt)).toBe('days');
    expect(getDisplayFormatForTarget(new Date(2025, 1, 28, 12).getTime(), createdAt)).toBe('months');
    expect(getDisplayFormatForTarget(new Date(2025, 11, 31, 12).getTime(), createdAt)).toBe('months');
    expect(getDisplayFormatForTarget(new Date(2026, 0, 31, 12).getTime(), createdAt)).toBe('years');
    expect(getDisplayFormatForTarget(new Date(2028, 0, 31, 12).getTime(), createdAt)).toBe('years');
    expect(getDisplayUnits('days')).toEqual(['days', 'hours', 'minutes', 'seconds']);
    expect(getDisplayUnits('years')).toEqual([
      'years', 'months', 'days', 'hours', 'minutes', 'seconds',
    ]);
    expect(getClockDisplayFormat({
      createdAt,
      targetTimestamp: new Date(2025, 1, 28, 12).getTime(),
    })).toBe('months');
    expect(getClockDisplayFormat({
      createdAt,
      targetTimestamp: new Date(2025, 1, 28, 12).getTime(),
      displayFormat: 'years',
    })).toBe('years');
  });

  it('uses clamped month lengths and preserves a locked month format', () => {
    const createdAt = new Date(2025, 0, 31, 12).getTime();
    vi.useFakeTimers();
    vi.setSystemTime(createdAt);
    const targetTimestamp = new Date(2025, 2, 31, 12).getTime();
    const clock = createClockRecord({ id: 'month-clock', title: 'Month', targetTimestamp });

    expect(clock.displayFormat).toBe('months');
    expect(calculateCountdownParts(clock, new Date(2025, 1, 28, 12).getTime())).toMatchObject({
      months: 1,
      days: 3,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
    expect(calculateCountdownParts(clock, new Date(2025, 2, 30, 12).getTime())).toMatchObject({
      months: 0,
      days: 1,
    });
    expect(calculateCountdownParts(clock, targetTimestamp)).toEqual({
      years: 0,
      months: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
    expect(getDisplayUnits(clock.displayFormat)).toEqual([
      'months', 'days', 'hours', 'minutes', 'seconds',
    ]);
    expect(formatCountdownStatus(clock, targetTimestamp)).toContain('00 : 00 : 00 : 00 : 00');
  });

  it('keeps a year field visible through a leap-year boundary and completion', () => {
    const createdAt = new Date(2024, 1, 29, 12).getTime();
    vi.useFakeTimers();
    vi.setSystemTime(createdAt);
    const targetTimestamp = new Date(2025, 1, 28, 12).getTime();
    const clock = createClockRecord({ id: 'year-clock', title: 'Year', targetTimestamp });

    expect(clock.displayFormat).toBe('years');
    expect(calculateCountdownParts(clock, createdAt)).toMatchObject({ years: 1, months: 0, days: 0 });
    expect(calculateCountdownParts(clock, new Date(2024, 2, 1, 12).getTime()).years).toBe(0);
    expect(getDisplayUnits(clock.displayFormat)).toContain('years');
    expect(formatCountdownStatus(clock, targetTimestamp)).toContain('00 : 00 : 00 : 00 : 00 : 00');
  });

  it('counts local calendar days across daylight-saving transitions', () => {
    const springStart = new Date(2025, 2, 8, 12);
    const springTarget = new Date(2025, 2, 9, 12);
    const springParts = calculateCountdownParts({
      targetTimestamp: springTarget.getTime(),
      displayFormat: 'days',
    }, springStart.getTime());
    expect(springParts).toMatchObject({ days: 1, hours: 0, minutes: 0, seconds: 0 });
    if (springStart.getTimezoneOffset() !== springTarget.getTimezoneOffset()) {
      expect(springTarget.getTime() - springStart.getTime()).toBe(23 * HOUR_MS);
    }

    const fallStart = new Date(2025, 10, 1, 12);
    const fallTarget = new Date(2025, 10, 2, 12);
    const fallParts = calculateCountdownParts({
      targetTimestamp: fallTarget.getTime(),
      displayFormat: 'days',
    }, fallStart.getTime());
    expect(fallParts).toMatchObject({ days: 1, hours: 0, minutes: 0, seconds: 0 });
    if (fallStart.getTimezoneOffset() !== fallTarget.getTimezoneOffset()) {
      expect(fallTarget.getTime() - fallStart.getTime()).toBe(25 * HOUR_MS);
    }
  });
});
