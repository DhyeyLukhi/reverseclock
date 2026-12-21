import { calculateRemaining, splitRemaining, completionState, COMPLETION_RETENTION_MS } from './engine.js';

export class Countdown {
  constructor({ onUpdate, onComplete }) {
    this.onUpdate = onUpdate;
    this.onComplete = onComplete;
    this.frame = null;
    this.clock = null;
  }

  start(clock) {
    this.stop();
    this.clock = clock;
    this.tick();
  }

  stop() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  tick() {
    if (!this.clock) return;
    const now = Date.now();
    const remaining = calculateRemaining(this.clock.targetTimestamp, now);
    const parts = splitRemaining(remaining);
    this.onUpdate(parts, remaining);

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
