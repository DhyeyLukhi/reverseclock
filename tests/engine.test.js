import { describe, it, expect } from 'vitest';
import {
  calculateRemaining,
  splitRemaining,
  completionState,
  isExpired,
  COMPLETION_RETENTION_MS,
  createClockRecord,
} from '../src/clock/engine.js';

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
});
