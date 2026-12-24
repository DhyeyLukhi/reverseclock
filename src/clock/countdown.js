import {
  calculateCountdownParts,
  calculateRemaining,
  completionState,
  COMPLETION_RETENTION_MS,
} from './engine.js';

export class Countdown {
  constructor({ onUpdate, onComplete, onSecondChange = () => {} }) {
    this.onUpdate = onUpdate;
    this.onComplete = onComplete;
    this.onSecondChange = onSecondChange;
    this.frame = null;
    this.clock = null;
    this.lastSecond = null;
  }

  start(clock) {
    this.stop();
    this.clock = clock;
    this.tick();
  }

  stop() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.lastSecond = null;
  }

  tick() {
    if (!this.clock) return;
    const now = Date.now();
    const remaining = calculateRemaining(this.clock.targetTimestamp, now);
    const parts = calculateCountdownParts(this.clock, now);
    this.onUpdate(parts, remaining, this.clock, now);

    const currentSecond = Math.floor(remaining / 1000);
    if (this.lastSecond !== null && currentSecond !== this.lastSecond && remaining > 0) {
      this.onSecondChange(parts, remaining, this.clock, now);
    }
    this.lastSecond = currentSecond;

    const completed = completionState(this.clock.targetTimestamp, now);
    if (completed !== null) {
      if (!this.clock.completedAt) {
        this.clock.completedAt = completed;
        this.clock.expiresAt = completed + COMPLETION_RETENTION_MS;
        this.onComplete(this.clock);
      }
      return;
    }
    this.frame = requestAnimationFrame(() => this.tick());
  }
}
