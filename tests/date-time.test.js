import { describe, it, expect } from 'vitest';
import { dateTimeToTimestamp, timestampToDateTime } from '../src/clock/date-time.js';

describe('local date and time conversion', () => {
  it('round-trips a valid local date and time', () => {
    const timestamp = dateTimeToTimestamp('2030-06-15', '14:30');
    expect(timestamp).toBeGreaterThan(0);
    expect(timestampToDateTime(timestamp)).toEqual({
      date: '2030-06-15',
      time: '14:30',
    });
  });

  it('rejects missing inputs', () => {
    expect(() => dateTimeToTimestamp('', '12:00')).toThrow(/date and a time/);
  });
});
