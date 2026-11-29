/**
 * Weekly opening hours and whether the restaurant takes orders right now. Pure, so the
 * checkout, the storefront, the admin preview and the server all agree.
 *
 * Times are "HH:MM" in Morocco time. A day closing at or before it opens runs past
 * midnight: 18:00–02:00 is open Friday evening until 2 a.m. on Saturday.
 */

export const TIME_ZONE = "Africa/Casablanca";

export type DayHours = { open: boolean; opens: string; closes: string };
/** Seven days, Monday first. */
export type WeeklyHours = DayHours[];

export const DAY_NAMES = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The facts that decide whether orders are open. */
export type OrderingHours = {
  acceptingOrders: boolean;
  pauseMessage: string | null;
  hoursEnabled: boolean;
  openingHours: WeeklyHours;
};

export type StoreStatus =
  | { open: true; closesAt: string | null }
  | { open: false; reason: "paused"; message: string | null }
  | { open: false; reason: "closed"; next: NextOpening | null };

/** When the restaurant opens next: `inDays` from today (0 = later today). */
export type NextOpening = { inDays: number; day: number; opens: string };

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

const overnight = (d: DayHours) => minutes(d.closes) <= minutes(d.opens);

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The day (Monday = 0) and minute of the day it is at `date` in Morocco. */
export function localClock(date: Date): { day: number; minute: number } {
  const parts = Object.fromEntries(clock.formatToParts(date).map((p) => [p.type, p.value]));
  return { day: WEEKDAYS.indexOf(parts.weekday), minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

/** Whether `week` has the restaurant open at `date`, and until when. */
export function openingAt(week: WeeklyHours, date: Date): { open: true; closesAt: string } | { open: false } {
  const { day, minute } = localClock(date);
  const today = week[day];
  if (today.open) {
    const from = minutes(today.opens);
    const inside = overnight(today) ? minute >= from : minute >= from && minute < minutes(today.closes);
    if (inside) return { open: true, closesAt: today.closes };
  }
  // Still inside yesterday's evening that runs past midnight.
  const yesterday = week[(day + 6) % 7];
  if (yesterday.open && overnight(yesterday) && minute < minutes(yesterday.closes)) {
    return { open: true, closesAt: yesterday.closes };
  }
  return { open: false };
}

/** The next time the restaurant opens after `date`, within a week; null when every day is closed. */
export function nextOpening(week: WeeklyHours, date: Date): NextOpening | null {
  const { day, minute } = localClock(date);
  for (let inDays = 0; inDays <= 7; inDays++) {
    const d = (day + inDays) % 7;
    const hours = week[d];
    if (!hours.open) continue;
    if (inDays === 0 && minutes(hours.opens) <= minute) continue;
    return { inDays, day: d, opens: hours.opens };
  }
  return null;
}

/** Whether orders can be placed at `now`: paused by staff, outside the hours, or open. */
export function storeStatus(s: OrderingHours, now: Date): StoreStatus {
  if (!s.acceptingOrders) return { open: false, reason: "paused", message: s.pauseMessage };
  if (!s.hoursEnabled) return { open: true, closesAt: null };
  const at = openingAt(s.openingHours, now);
  return at.open ? at : { open: false, reason: "closed", next: nextOpening(s.openingHours, now) };
}

/** "18:00" → "18h", "18:30" → "18h30". */
export function formatTime(time: string): string {
  const [h, m] = time.split(":");
  return `${Number(h)}h${m === "00" ? "" : m}`;
}

/** "aujourd'hui à 18h", "demain à 12h", "lundi à 12h". */
export function formatNextOpening(next: NextOpening): string {
  const when = next.inDays === 0 ? "aujourd'hui" : next.inDays === 1 ? "demain" : DAY_NAMES[next.day];
  return `${when} à ${formatTime(next.opens)}`;
}

/** One short line for customers: "Ouvert jusqu'à 23h", "Fermé · ouvre demain à 12h". */
export function statusLabel(status: StoreStatus): string {
  if (status.open) return status.closesAt ? `Ouvert jusqu'à ${formatTime(status.closesAt)}` : "Ouvert";
  if (status.reason === "paused") return "Commandes en pause";
  return status.next ? `Fermé · ouvre ${formatNextOpening(status.next)}` : "Fermé";
}

/** Why an order can't be placed now, as said at checkout and by the server. */
export function closedMessage(status: Extract<StoreStatus, { open: false }>): string {
  if (status.reason === "paused") return status.message || "Le restaurant ne prend pas de commandes pour le moment.";
  return status.next
    ? `Le restaurant est fermé. Il rouvre ${formatNextOpening(status.next)}.`
    : "Le restaurant est fermé pour le moment.";
}

/** A reasonable week to start from when hours are first turned on. */
export const DEFAULT_WEEK: WeeklyHours = DAY_NAMES.map(() => ({ open: true, opens: "12:00", closes: "23:00" }));
