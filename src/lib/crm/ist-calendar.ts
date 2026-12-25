/**
 * Deterministic Asia/Kolkata (IST, UTC+05:30) date, time, follow-up, and calendar utilities.
 *
 * All Property25 CRM follow-ups and site visits store UTC timestamps paired with
 * explicit "Asia/Kolkata" timezone semantics (matching `getIstDayBoundsUtc` in
 * `src/modules/crm/lead-crm-service.ts`). Using explicit +05:30 offset math guarantees
 * zero browser-local timezone drift across day, month, year, and leap-year boundaries.
 */

export const IST_TIMEZONE = "Asia/Kolkata";
export const IST_OFFSET_MS = 330 * 60_000;

export interface IstDateParts {
  year: number;
  month: number; // 1–12
  day: number; // 1–31
  hours: number; // 0–23
  minutes: number; // 0–59
  weekday: number; // 0 (Sun) – 6 (Sat)
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toValidDate(input: string | Date): Date | null {
  const d = input instanceof Date ? input : new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Extracts deterministic calendar components in Asia/Kolkata (+05:30).
 */
export function getIstDateParts(input: string | Date): IstDateParts | null {
  const date = toValidDate(input);
  if (!date) return null;
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
  };
}

/**
 * Returns a canonical IST date key "YYYY-MM-DD" without ever leaking UTC or local TZ drift.
 */
export function getIstDateKey(input: string | Date): string {
  const parts = getIstDateParts(input);
  if (!parts) return "";
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

/**
 * Returns IST start and end UTC bounds for the day containing `reference`.
 */
export function getIstDayBoundsUtc(reference: Date = new Date()): { start: Date; end: Date } {
  const istNow = new Date(reference.getTime() + IST_OFFSET_MS);
  const startIst = Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate(),
    0,
    0,
    0,
    0
  );
  const start = new Date(startIst - IST_OFFSET_MS);
  const end = new Date(start.getTime() + 86_400_000 - 1);
  return { start, end };
}

/**
 * Converts a date key ("YYYY-MM-DD") and time ("HH:mm") interpreted strictly as IST
 * into a canonical UTC ISO-8601 string suitable for API submission.
 */
export function buildIstIsoTimestamp(dateKey: string, timeHHMM: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  if (!/^\d{2}:\d{2}$/.test(timeHHMM)) return null;

  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = timeHHMM.split(":").map(Number);
  if (
    y === undefined ||
    m === undefined ||
    d === undefined ||
    hh === undefined ||
    mm === undefined
  ) {
    return null;
  }
  if (m < 1 || m > 12 || d < 1 || d > 31 || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return null;
  }

  // Validate real calendar day (prevents Feb 30 or non-leap Feb 29 rolling silently)
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() + 1 !== m ||
    check.getUTCDate() !== d
  ) {
    return null;
  }

  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0, 0) - IST_OFFSET_MS;
  return new Date(utcMs).toISOString();
}

/**
 * Splits an ISO timestamp into IST dateKey ("YYYY-MM-DD") and time ("HH:mm") for form controls.
 */
export function splitIsoToIstDateAndTime(iso: string): { dateKey: string; time: string } {
  const parts = getIstDateParts(iso);
  if (!parts) return { dateKey: "", time: "10:00" };
  return {
    dateKey: `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`,
    time: `${pad2(parts.hours)}:${pad2(parts.minutes)}`,
  };
}

/**
 * Formats an ISO timestamp into "YYYY-MM-DDTHH:mm" in IST for datetime-local inputs.
 */
export function formatIsoToIstDatetimeLocal(iso: string): string {
  const { dateKey, time } = splitIsoToIstDateAndTime(iso);
  return dateKey ? `${dateKey}T${time}` : "";
}

/**
 * Parses a "YYYY-MM-DDTHH:mm" string explicitly as Asia/Kolkata (+05:30) rather than browser TZ.
 */
export function parseIstDatetimeLocalToIso(localValue: string): string | null {
  const trimmed = localValue.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (!match) return null;
  return buildIstIsoTimestamp(match[1]!, match[2]!);
}

/**
 * Adds `days` to a canonical "YYYY-MM-DD" date key safely across month/year/leap-year edges.
 */
export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}-${pad2(next.getUTCDate())}`;
}

export type FollowUpTemporalState =
  | "COMPLETED"
  | "CANCELLED"
  | "OVERDUE"
  | "TODAY"
  | "UPCOMING";

/**
 * Classifies a follow-up consistently with backend `listBrokerFollowUpsWorkspace`.
 * Completed and cancelled follow-ups are NEVER marked overdue.
 */
export function classifyFollowUpTemporalState(
  dueAtIso: string | null | undefined,
  status: string = "PENDING",
  reference: Date = new Date()
): FollowUpTemporalState | "NONE" {
  const normalized = status.toUpperCase();
  if (normalized === "COMPLETED") return "COMPLETED";
  if (normalized === "CANCELLED") return "CANCELLED";
  if (!dueAtIso) return "NONE";

  const due = toValidDate(dueAtIso);
  if (!due) return "NONE";

  const { end: todayEnd } = getIstDayBoundsUtc(reference);
  if (due.getTime() < reference.getTime()) return "OVERDUE";
  if (due.getTime() <= todayEnd.getTime()) return "TODAY";
  return "UPCOMING";
}

export interface IstFollowUpPreset {
  id: string;
  label: string;
  dateKey: string;
  time: string;
  iso: string;
  previewIst: string;
}

/**
 * Builds deterministic quick scheduling shortcuts in IST.
 * Each preset always surfaces its exact resulting IST date & time before the user confirms.
 */
export function getIstQuickFollowUpPresets(reference: Date = new Date()): IstFollowUpPreset[] {
  const todayKey = getIstDateKey(reference);
  const nowParts = getIstDateParts(reference);
  if (!todayKey || !nowParts) return [];

  // Later today: +2h rounded up to next 30-min boundary, capped to 21:00 IST (or tomorrow 10:00 if late)
  const laterDate = new Date(reference.getTime() + 2 * 3600_000);
  const laterParts = getIstDateParts(laterDate);
  const laterMinute = laterParts && laterParts.minutes > 30 ? 0 : 30;
  const laterHour = laterParts
    ? laterParts.minutes > 30
      ? Math.min(21, laterParts.hours + 1)
      : Math.min(21, laterParts.hours)
    : 18;
  const laterKey =
    laterParts && getIstDateKey(laterDate) === todayKey && nowParts.hours < 19
      ? todayKey
      : addDaysToDateKey(todayKey, 1);
  const laterTime =
    laterKey === todayKey ? `${pad2(laterHour)}:${pad2(laterMinute)}` : "10:00";

  const tomorrowKey = addDaysToDateKey(todayKey, 1);
  // Next Monday (or +7 days if today is Monday)
  const daysToNextMonday = ((8 - nowParts.weekday) % 7) || 7;
  const nextWeekKey = addDaysToDateKey(todayKey, daysToNextMonday);

  const rawPresets = [
    {
      id: "later_today",
      label: laterKey === todayKey ? "Later today" : "Tomorrow morning",
      dateKey: laterKey,
      time: laterTime,
    },
    {
      id: "tomorrow_morning",
      label: "Tomorrow 10:00 AM",
      dateKey: tomorrowKey,
      time: "10:00",
    },
    {
      id: "tomorrow_afternoon",
      label: "Tomorrow 4:00 PM",
      dateKey: tomorrowKey,
      time: "16:00",
    },
    {
      id: "next_week",
      label: "Next week (Mon)",
      dateKey: nextWeekKey,
      time: "10:00",
    },
  ];

  const deduped: IstFollowUpPreset[] = [];
  const seen = new Set<string>();
  for (const item of rawPresets) {
    const iso = buildIstIsoTimestamp(item.dateKey, item.time);
    if (!iso || seen.has(iso)) continue;
    seen.add(iso);
    deduped.push({
      ...item,
      iso,
      previewIst: formatIstShortDateTime(iso),
    });
  }
  return deduped;
}

export function formatIstTimeOnly(iso: string): string {
  const date = toValidDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatIstShortDateTime(iso: string): string {
  const date = toValidDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatCrmTimestampIst(iso: string, includeYear = false): string {
  const date = toValidDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "2-digit",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatIstMonthTitle(year: number, month: number): string {
  const anchor = new Date(Date.UTC(year, month - 1, 15, 6, 30, 0));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    month: "long",
    year: "numeric",
  }).format(anchor);
}

export function formatIstDateHeading(dateKey: string, reference: Date = new Date()): string {
  const todayKey = getIstDateKey(reference);
  const tomorrowKey = addDaysToDateKey(todayKey, 1);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);

  const iso = buildIstIsoTimestamp(dateKey, "12:00");
  if (!iso) return dateKey;
  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));

  if (dateKey === todayKey) return `Today · ${formatted}`;
  if (dateKey === tomorrowKey) return `Tomorrow · ${formatted}`;
  if (dateKey === yesterdayKey) return `Yesterday · ${formatted}`;
  return formatted;
}

export interface CalendarGridDay {
  dateKey: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

/**
 * Generates a 42-cell (6 × 7) Monday-first IST calendar grid for `(year, month)` (month 1–12).
 */
export function buildIstMonthGrid(
  year: number,
  month: number,
  reference: Date = new Date()
): CalendarGridDay[] {
  const todayKey = getIstDateKey(reference);
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const firstWeekdayMonStart = (firstOfMonth.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
  const startDate = new Date(Date.UTC(year, month - 1, 1 - firstWeekdayMonStart));

  const cells: CalendarGridDay[] = [];
  for (let i = 0; i < 42; i += 1) {
    const curr = new Date(
      Date.UTC(
        startDate.getUTCFullYear(),
        startDate.getUTCMonth(),
        startDate.getUTCDate() + i
      )
    );
    const y = curr.getUTCFullYear();
    const m = curr.getUTCMonth() + 1;
    const d = curr.getUTCDate();
    const dateKey = `${y}-${pad2(m)}-${pad2(d)}`;
    cells.push({
      dateKey,
      dayNumber: d,
      isCurrentMonth: y === year && m === month,
      isToday: dateKey === todayKey,
    });
  }
  return cells;
}

export interface CalendarWeekDay {
  dateKey: string;
  weekdayShort: string;
  dayNumber: number;
  monthShort: string;
  isToday: boolean;
}

/**
 * Generates the 7 Monday–Sunday IST week days containing `anchorDateKey`.
 */
export function buildIstWeekDays(
  anchorDateKey: string,
  reference: Date = new Date()
): CalendarWeekDay[] {
  const todayKey = getIstDateKey(reference);
  const [y, m, d] = anchorDateKey.split("-").map(Number);
  if (!y || !m || !d) return [];
  const anchor = new Date(Date.UTC(y, m - 1, d));
  const monOffset = (anchor.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(y, m - 1, d - monOffset));

  const days: CalendarWeekDay[] = [];
  for (let i = 0; i < 7; i += 1) {
    const curr = new Date(
      Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + i)
    );
    const cy = curr.getUTCFullYear();
    const cm = curr.getUTCMonth() + 1;
    const cd = curr.getUTCDate();
    const dateKey = `${cy}-${pad2(cm)}-${pad2(cd)}`;
    const midday = new Date(Date.UTC(cy, cm - 1, cd, 6, 30, 0));
    days.push({
      dateKey,
      weekdayShort: new Intl.DateTimeFormat("en-IN", {
        timeZone: IST_TIMEZONE,
        weekday: "short",
      }).format(midday),
      dayNumber: cd,
      monthShort: new Intl.DateTimeFormat("en-IN", {
        timeZone: IST_TIMEZONE,
        month: "short",
      }).format(midday),
      isToday: dateKey === todayKey,
    });
  }
  return days;
}
