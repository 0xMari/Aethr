export function money(value: string) {
  const number = Number(value);
  return value.trim() && Number.isFinite(number)
    ? new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(number)
    : "Price unavailable";
}

export function tripDate(value: string) {
  // Date-only values and local flight timestamps must keep their calendar day.
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(date);
}

export function localTime(value: string) {
  return value.match(/T(\d{2}:\d{2})/)?.[1] ?? "Time unavailable";
}

export function flightDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours}h`, rest && `${rest}m`].filter(Boolean).join(" ") || "0m";
}

export function safeRedirect(url?: string | null) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : null;
  } catch { return null; }
}
