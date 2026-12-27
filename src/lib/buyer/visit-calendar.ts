/** Calendar file for one confirmed visit. Times are written in UTC, so every calendar shows them right. */
export function buildVisitCalendarFile(visit: {
  id: string;
  status: string;
  scheduledAt: string;
  scheduledEndAt: string | null;
  title: string;
  place: string;
}, now = new Date()): string | null {
  // A request nobody has confirmed must not end up in a calendar as an appointment.
  if (visit.status !== "CONFIRMED") return null;
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const text = (value: string) => value.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const start = new Date(visit.scheduledAt);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Property25//Site Visits//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:visit-${visit.id}@property25`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    // Without a recorded end the event has none, rather than an invented length.
    ...(visit.scheduledEndAt ? [`DTEND:${stamp(new Date(visit.scheduledEndAt))}`] : []),
    `SUMMARY:${text(`Site visit: ${visit.title}`)}`,
    ...(visit.place ? [`LOCATION:${text(visit.place)}`] : []),
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.join("\r\n")}\r\n`;
}
