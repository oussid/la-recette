const relative = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
const dateTime = new Intl.DateTimeFormat("fr-MA", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Casablanca" });
const shortDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Africa/Casablanca" });

/** "il y a 5 minutes", falling back to a date after a day. */
export function timeAgo(date: Date, now = Date.now()): string {
  const minutes = Math.round((now - date.getTime()) / 60_000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return relative.format(-minutes, "minute");
  if (minutes < 24 * 60) return relative.format(-Math.floor(minutes / 60), "hour");
  return formatDateTime(date);
}

/** Milliseconds since `date`. */
export const ageMs = (date: Date) => Date.now() - date.getTime();

export const formatDateTime = (date: Date) => dateTime.format(date);

/** "3 déc." */
export const formatShortDate = (date: Date) => shortDate.format(date);
