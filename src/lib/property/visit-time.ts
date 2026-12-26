/** Visit requests are always in India time, wherever the visitor's device is set. */

/** `2026-12-30T11:00` as typed in an India-time field, turned into an exact moment. */
export function indiaTimeToIso(local: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const date = new Date(`${local}:00+05:30`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** The moment as `YYYY-MM-DDTHH:mm` in India time, for a date and time field. */
export function toIndiaTimeField(date: Date): string {
  return new Date(date.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 16);
}

/** The hour each visit window is asked for. */
export function visitWindowStart(window: string): string {
  if (window.includes("Evening")) return "17:00";
  if (window.includes("Afternoon")) return "14:00";
  return "10:30";
}

/** Whether a visit then would leave the advertiser the notice the service insists on. */
export function isVisitTimeOpen(local: string, leadHours: number, now = Date.now()): boolean {
  const iso = indiaTimeToIso(local);
  return iso !== null && Date.parse(iso) >= now + leadHours * 3_600_000;
}
