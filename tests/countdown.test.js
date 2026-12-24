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
    expect(onSecondChange).toHaveBeenCalledTimes(2);

    vi.setSystemTime(2200);
    frameCallback();
    expect(onSecondChange).toHaveBeenCalledTimes(2);

    countdown.stop();
  });
});
