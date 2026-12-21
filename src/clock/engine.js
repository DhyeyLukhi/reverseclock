export const HOUR_MS = 60 * 60 * 1000;
export const COMPLETION_RETENTION_MS = 72 * HOUR_MS;

export function calculateRemaining(targetTimestamp, now = Date.now()) {
  if (!Number.isFinite(targetTimestamp)) return 0;
  return Math.max(0, targetTimestamp - now);
}

export function splitRemaining(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function completionState(targetTimestamp, now = Date.now()) {
  if (now < targetTimestamp) return null;
  return targetTimestamp;
}

export function isExpired(clock, now = Date.now()) {
  return Boolean(clock.completedAt && clock.expiresAt && clock.expiresAt <= now);
}

export function createClockRecord({ id, title, description = '', targetTimestamp }) {
  const now = Date.now();
  const completedAt = targetTimestamp <= now ? targetTimestamp : null;
  return {
    id,
    title,
    description,
    targetTimestamp,
    completedAt,
    expiresAt: completedAt ? completedAt + COMPLETION_RETENTION_MS : null,
    createdAt: now,
    updatedAt: now,
    position: { x: 0.5, y: 0.5 },
    size: 1,
    desktopImage: null,
    mobileImage: null,
  };
}
