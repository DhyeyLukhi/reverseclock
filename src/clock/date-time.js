export function dateTimeToTimestamp(dateValue, timeValue) {
  if (!dateValue || !timeValue) throw new Error('Choose both a date and a time.');

  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  const wallClock = new Date(year, month - 1, day, hour, minute, 0, 0);

  if (
    wallClock.getFullYear() !== year ||
    wallClock.getMonth() !== month - 1 ||
    wallClock.getDate() !== day ||
    wallClock.getHours() !== hour ||
    wallClock.getMinutes() !== minute
  ) {
    throw new Error('That local time does not exist or could not be resolved safely.');
  }

  return wallClock.getTime();
}

export function timestampToDateTime(timestamp) {
  const date = new Date(timestamp);
  const pad = (value) => String(value).padStart(2, '0');
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}
