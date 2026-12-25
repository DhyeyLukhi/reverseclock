import { afterEach, describe, expect, it, vi } from 'vitest';
import { Countdown } from '../src/clock/countdown.js';

describe('countdown second-change events', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('fires once when the displayed second changes, not on every frame', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    let frameCallback;
    vi.stubGlobal('requestAnimationFrame', (callback) => {
      frameCallback = callback;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const onSecondChange = vi.fn();
    const countdown = new Countdown({
      onUpdate: vi.fn(),
      onComplete: vi.fn(),
      onSecondChange,
    });

    countdown.start({ targetTimestamp: 5000 });
    expect(onSecondChange).not.toHaveBeenCalled();

    vi.setSystemTime(2000);
    frameCallback();
    expect(onSecondChange).toHaveBeenCalledTimes(1);

    vi.setSystemTime(2100);
    frameCallback();
    expect(onSecondChange).toHaveBeenCalledTimes(1);

    vi.setSystemTime(3000);
    frameCallback();
    expect(onSecondChange).toHaveBeenCalledTimes(2);

    vi.setSystemTime(4000);
    frameCallback();
    expect(onSecondChange).toHaveBeenCalledTimes(3);

    countdown.stop();
  });

  it('starts at the full minute, catches up after a delay, and completes at zero', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1500);
    let frameCallback;
    vi.stubGlobal('requestAnimationFrame', (callback) => {
      frameCallback = callback;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const updates = [];
    const onComplete = vi.fn();
    const countdown = new Countdown({
      onUpdate: (parts) => updates.push({ ...parts }),
      onComplete,
    });
    countdown.start({ targetTimestamp: 61000, displayFormat: 'days' });

    expect(updates.at(-1)).toMatchObject({ minutes: 1, seconds: 0 });

    vi.setSystemTime(2000);
    frameCallback();
    expect(updates.at(-1)).toMatchObject({ minutes: 0, seconds: 59 });

    vi.setSystemTime(60000);
    frameCallback();
    expect(updates.at(-1)).toMatchObject({ minutes: 0, seconds: 1 });

    vi.setSystemTime(61000);
    frameCallback();
    expect(updates.at(-1)).toMatchObject({ minutes: 0, seconds: 0 });
    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({
      completedAt: 61000,
    }));

    countdown.stop();
  });
});
