export const HOUR_MS = 60 * 60 * 1000;
export const COMPLETION_RETENTION_MS = 72 * HOUR_MS;

const DAY_MS = 24 * HOUR_MS;
const DISPLAY_UNITS = Object.freeze({
  days: Object.freeze(['days', 'hours', 'minutes', 'seconds']),
  months: Object.freeze(['months', 'days', 'hours', 'minutes', 'seconds']),
  years: Object.freeze(['years', 'months', 'days', 'hours', 'minutes', 'seconds']),
});

export function isDisplayFormat(value) {
  return Object.hasOwn(DISPLAY_UNITS, value);
}

export function getDisplayUnits(displayFormat) {
  return DISPLAY_UNITS[isDisplayFormat(displayFormat) ? displayFormat : 'days'];
}

function createLocalDate(year, month, day, hours, minutes, seconds, milliseconds) {
  const date = new Date(0);
  date.setFullYear(year, month, day);
  date.setHours(hours, minutes, seconds, milliseconds);
  return date;
}

function daysInMonth(year, month) {
  const date = new Date(0);
  date.setUTCFullYear(year, month + 1, 0);
  return date.getUTCDate();
}

function addCalendarMonths(date, months) {
  const monthIndex = date.getMonth() + months;
  const year = date.getFullYear() + Math.floor(monthIndex / 12);
  const month = ((monthIndex % 12) + 12) % 12;
  const day = Math.min(date.getDate(), daysInMonth(year, month));
  return createLocalDate(
    year,
    month,
    day,
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
}

function addCalendarDays(date, days) {
  return createLocalDate(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + days,
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
}

function wholeCalendarYears(start, targetTimestamp) {
  const target = new Date(targetTimestamp);
  let years = target.getFullYear() - start.getFullYear();
  if (addCalendarMonths(start, years * 12).getTime() > targetTimestamp) years -= 1;
  return Math.max(0, years);
}

function wholeCalendarMonths(start, targetTimestamp) {
  const target = new Date(targetTimestamp);
  let months = (target.getFullYear() - start.getFullYear()) * 12
    + target.getMonth() - start.getMonth();
  if (addCalendarMonths(start, months).getTime() > targetTimestamp) months -= 1;
  return Math.max(0, months);
}

function calendarDayNumber(date) {
  const day = new Date(0);
  day.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  return day.getTime() / DAY_MS;
}

function wholeCalendarDays(start, targetTimestamp) {
  const target = new Date(targetTimestamp);
  let days = calendarDayNumber(target) - calendarDayNumber(start);
  if (addCalendarDays(start, days).getTime() > targetTimestamp) days -= 1;
  return Math.max(0, days);
}

export function getDisplayFormatForTarget(targetTimestamp, referenceTimestamp = Date.now()) {
  if (!Number.isFinite(targetTimestamp) || !Number.isFinite(referenceTimestamp)) return 'days';
  const reference = new Date(referenceTimestamp);
  if (targetTimestamp >= addCalendarMonths(reference, 12).getTime()) return 'years';
  if (targetTimestamp >= addCalendarMonths(reference, 1).getTime()) return 'months';
  return 'days';
}

export function getClockDisplayFormat(clock) {
  if (isDisplayFormat(clock?.displayFormat)) return clock.displayFormat;
  const createdAt = Number.isFinite(clock?.createdAt) ? clock.createdAt : Date.now();
  return getDisplayFormatForTarget(clock?.targetTimestamp, createdAt);
}

export function getUnitDigitWidth(unit, value) {
  const minimum = unit === 'days' ? 3 : 2;
  return Math.max(minimum, String(value).length);
}

export function calculateCountdownParts(clock, now = Date.now()) {
  const parts = { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const targetTimestamp = clock?.targetTimestamp;
  if (!Number.isFinite(targetTimestamp) || targetTimestamp <= now) return parts;

  const format = getClockDisplayFormat(clock);
  const target = new Date(targetTimestamp);
  let cursor = new Date(now);

  if (format === 'years') {
    parts.years = wholeCalendarYears(cursor, targetTimestamp);
    cursor = addCalendarMonths(cursor, parts.years * 12);
  }
  if (format === 'years' || format === 'months') {
    parts.months = wholeCalendarMonths(cursor, targetTimestamp);
    cursor = addCalendarMonths(cursor, parts.months);
  }

  parts.days = wholeCalendarDays(cursor, targetTimestamp);
  cursor = addCalendarDays(cursor, parts.days);

  const remainingSeconds = Math.floor(Math.max(0, targetTimestamp - cursor.getTime()) / 1000);
  parts.hours = Math.floor(remainingSeconds / 3600);
  parts.minutes = Math.floor((remainingSeconds % 3600) / 60);
  parts.seconds = remainingSeconds % 60;
  return parts;
}

export function formatCountdownStatus(clock, now = Date.now()) {
  const displayFormat = getClockDisplayFormat(clock);
  const parts = calculateCountdownParts(clock, now);
  const status = getDisplayUnits(displayFormat)
    .map((unit) => String(parts[unit]).padStart(getUnitDigitWidth(unit, parts[unit]), '0'))
    .join(' : ');
  return clock?.completedAt || clock?.targetTimestamp <= now ? `Completed · ${status}` : status;
}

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

export function createClockRecord({ id, title, description = '', targetTimestamp, displayFormat }) {
  const now = Date.now();
  const completedAt = targetTimestamp <= now ? targetTimestamp : null;
  return {
    id,
    title,
    description,
    targetTimestamp,
    displayFormat: isDisplayFormat(displayFormat)
      ? displayFormat
      : getDisplayFormatForTarget(targetTimestamp, now),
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
