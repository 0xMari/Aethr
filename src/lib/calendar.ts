// Calendar-only UTC arithmetic keeps displayed days independent of DST and time zones.
export function utcDate(year: number, month: number, day: number) {
  const date = new Date(0);
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCFullYear(year, month, day);
  return date;
}
export function dateKey(date: Date) {
  return `${String(date.getUTCFullYear()).padStart(4, "0")}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
export function parseDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1 || year > 9999) return null;
  const date = utcDate(year, month - 1, day);
  return dateKey(date) === value ? date : null;
}
export function addCalendarDays(value: string, days: number) {
  const date = parseDate(value);
  if (!date) return "";
  date.setUTCDate(date.getUTCDate() + days);
  return date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999 ? dateKey(date) : "";
}
export function calendarDays(year: number, month: number) {
  const first = utcDate(year, month, 1);
  const offset = (first.getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) => {
    const date = utcDate(year, month, index - offset + 1);
    return { value: dateKey(date), day: date.getUTCDate(), inMonth: date.getUTCMonth() === month };
  });
}
export function dateInBounds(value: string, min?: string, max?: string) {
  return !!parseDate(value) && (!min || value >= min) && (!max || value <= max);
}
export function displayDate(value: string) {
  const date = parseDate(value);
  return date ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date) : "";
}
export function dateLabel(value: string) {
  const date = parseDate(value);
  return date ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date) : value;
}
