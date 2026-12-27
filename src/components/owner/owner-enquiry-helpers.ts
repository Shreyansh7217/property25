import { readableLabel } from "@/lib/owner/listing-state";
import {
  addDaysToDateKey,
  formatIstDateHeading,
  formatIstShortDateTime,
  formatIstTimeOnly,
  getIstDateKey,
  getIstDateParts,
  IST_TIMEZONE,
} from "@/lib/crm/ist-calendar";

export interface OwnerEnquiryPropertyOption {
  id: string;
  title: string;
  referenceCode: string;
  slug?: string | null;
  status?: string | null;
  purposeCode?: string | null;
  city?: string | null;
  locality?: string | null;
  price?: number | null;
  priceFrequency?: string | null;
  coverImageUrl?: string | null;
  enquiryCount?: number | null;
}

export interface OwnerEnquirySiteVisitRecord {
  id: string;
  scheduledAt: string;
  requestedWindow?: string | null;
  timezone?: string;
  status: string;
  agentNotes?: string | null;
}

export interface OwnerEnquiryRecord {
  id: string;
  leadId?: string | null;
  propertyId: string | null;
  propertyTitle: string | null;
  propertySlug: string | null;
  propertyReferenceCode: string | null;
  senderDisplayName: string;
  senderContactSummary?: string | null;
  senderEmail?: string | null;
  senderPhone?: string | null;
  preferredContactMethod?: string | null;
  preferredCallbackTime?: string | null;
  message: string;
  intent: string;
  status: string;
  source: string;
  nextFollowUpAt?: string | null;
  respondedAt: string | null;
  createdAt: string;
  siteVisits?: OwnerEnquirySiteVisitRecord[];
}

export interface StatusVisualMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  description: string;
}

export const OWNER_ENQUIRY_STATUS_TABS = [
  { value: "ALL", label: "All Enquiries" },
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Responded" },
  { value: "SITE_VISIT_SCHEDULED", label: "Visit Scheduled" },
  { value: "NEGOTIATION", label: "In Discussion" },
  { value: "CLOSED_WON", label: "Closed" },
  { value: "CLOSED_LOST", label: "Not Proceeding" },
] as const;

export const OWNER_STATUS_UPDATE_OPTIONS = [
  {
    value: "CONTACTED",
    label: "Responded to buyer",
    requiresReason: false,
  },
  {
    value: "NEGOTIATION",
    label: "In discussion",
    requiresReason: false,
  },
  {
    value: "CLOSED_WON",
    label: "Closed (enquiry completed)",
    requiresReason: false,
  },
  {
    value: "CLOSED_LOST",
    label: "Not proceeding",
    requiresReason: true,
  },
  {
    value: "NOT_INTERESTED",
    label: "Buyer not interested",
    requiresReason: true,
  },
] as const;

export function getOwnerEnquiryStatusMeta(status: string): StatusVisualMeta {
  switch (status) {
    case "NEW":
      return {
        label: "New",
        shortLabel: "New",
        badgeClass: "border-primary/25 bg-primary/10 text-primary",
        dotClass: "bg-primary",
        description: "Awaiting your initial response",
      };
    case "CONTACTED":
      return {
        label: "Responded",
        shortLabel: "Responded",
        badgeClass: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700",
        dotClass: "bg-slate-blue-700",
        description: "You have marked this buyer as contacted",
      };
    case "SITE_VISIT_SCHEDULED":
      return {
        label: "Visit Scheduled",
        shortLabel: "Visit Scheduled",
        badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
        dotClass: "bg-emerald-600",
        description: "A site visit appointment is coordinated",
      };
    case "SITE_VISIT_COMPLETED":
      return {
        label: "Visit Completed",
        shortLabel: "Visited",
        badgeClass: "border-emerald-200 bg-emerald-50/70 text-emerald-900",
        dotClass: "bg-emerald-700",
        description: "Property walkthrough recorded as completed",
      };
    case "NEGOTIATION":
      return {
        label: "In Discussion",
        shortLabel: "In Discussion",
        badgeClass: "border-amber-200 bg-amber-50 text-amber-900",
        dotClass: "bg-amber-600",
        description: "Active buyer conversation in progress",
      };
    case "CLOSED_WON":
      return {
        label: "Closed",
        shortLabel: "Closed",
        badgeClass: "border-emerald-300 bg-emerald-100/80 text-emerald-900",
        dotClass: "bg-emerald-700",
        description: "Enquiry concluded positively",
      };
    case "CLOSED_LOST":
      return {
        label: "Not Proceeding",
        shortLabel: "Not Proceeding",
        badgeClass: "border-border bg-surface-muted text-muted-foreground",
        dotClass: "bg-muted-foreground",
        description: "Buyer or owner chose not to proceed",
      };
    case "NOT_INTERESTED":
      return {
        label: "Not Interested",
        shortLabel: "Not Interested",
        badgeClass: "border-border bg-surface-muted text-muted-foreground",
        dotClass: "bg-muted-foreground",
        description: "Marked as no longer interested",
      };
    case "SPAM":
      return {
        label: "Flagged",
        shortLabel: "Flagged",
        badgeClass: "border-destructive/25 bg-destructive/10 text-destructive",
        dotClass: "bg-destructive",
        description: "Flagged enquiry record",
      };
    default:
      return {
        label: readableLabel(status),
        shortLabel: readableLabel(status),
        badgeClass: "border-border bg-surface-muted text-foreground",
        dotClass: "bg-muted-foreground",
        description: "Recorded enquiry status",
      };
  }
}

export function getOwnerEnquiryIntentLabel(intent: string): string {
  switch (intent) {
    case "BUY_ENQUIRY":
    case "BUY_INQUIRY":
      return "Purchase enquiry";
    case "RENT_ENQUIRY":
    case "RENT_INQUIRY":
      return "Rental enquiry";
    case "CALLBACK_REQUEST":
    case "CALLBACK":
      return "Callback request";
    case "SITE_VISIT_REQUEST":
      return "Site visit request";
    case "SITE_VISIT":
      return "Site Visit";
    case "BROCHURE_REQUEST":
      return "Details request";
    default:
      return intent
        .toLowerCase()
        .split("_")
        .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : ""))
        .join(" ");
  }
}

export function getPreferredChannelLabel(channel?: string | null): string {
  switch (channel) {
    case "PHONE":
      return "Phone call";
    case "WHATSAPP":
      return "WhatsApp";
    case "EMAIL":
      return "Email";
    case "ANY":
      return "Phone, WhatsApp, or Email";
    default:
      return channel ? channel.replaceAll("_", " ") : "Not specified";
  }
}

export function getEnquirySourceLabel(source?: string | null): string {
  if (!source) return "Property25 Listing";
  if (source.startsWith("PROPERTY_DETAIL")) return "Property25 Listing Page";
  if (source.startsWith("PROJECT_DETAIL")) return "Property25 Project Page";
  return source
    .toLowerCase()
    .split("_")
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

export type SiteVisitBucket = "pending" | "upcoming" | "completed" | "cancelled";

export interface SiteVisitStatusMeta {
  label: string;
  bucket: SiteVisitBucket;
  isConfirmed: boolean;
  isPendingRequest: boolean;
  badgeClass: string;
  explanation: string;
}

export function getSiteVisitStatusMeta(status: string): SiteVisitStatusMeta {
  switch (status) {
    case "REQUESTED":
    case "PENDING_CONFIRMATION":
      return {
        label: "Visit Requested",
        bucket: "pending",
        isConfirmed: false,
        isPendingRequest: true,
        badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
        explanation: "Awaiting your confirmation before becoming a scheduled appointment.",
      };
    case "RESCHEDULE_REQUESTED":
      return {
        label: "Reschedule Requested",
        bucket: "pending",
        isConfirmed: false,
        isPendingRequest: true,
        badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
        explanation: "A different visit slot has been requested and awaits confirmation.",
      };
    case "CONFIRMED":
      return {
        label: "Confirmed",
        bucket: "upcoming",
        isConfirmed: true,
        isPendingRequest: false,
        badgeClass: "border-emerald-300 bg-emerald-50 text-emerald-900",
        explanation: "Appointment confirmed by you.",
      };
    case "RESCHEDULED":
      return {
        label: "New Time Proposed",
        bucket: "upcoming",
        isConfirmed: false,
        isPendingRequest: false,
        badgeClass: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700",
        explanation: "You proposed a new visit slot. Coordinate directly with the buyer to finalize.",
      };
    case "COMPLETED":
      return {
        label: "Completed",
        bucket: "completed",
        isConfirmed: true,
        isPendingRequest: false,
        badgeClass: "border-emerald-200 bg-emerald-50/70 text-emerald-800",
        explanation: "Recorded as completed by you.",
      };
    case "CANCELLED":
      return {
        label: "Cancelled",
        bucket: "cancelled",
        isConfirmed: false,
        isPendingRequest: false,
        badgeClass: "border-border bg-surface-muted text-muted-foreground",
        explanation: "Appointment was cancelled.",
      };
    case "DECLINED":
      return {
        label: "Declined",
        bucket: "cancelled",
        isConfirmed: false,
        isPendingRequest: false,
        badgeClass: "border-destructive/25 bg-destructive/10 text-destructive",
        explanation: "Visit request was declined.",
      };
    case "NO_SHOW":
      return {
        label: "Did Not Attend",
        bucket: "cancelled",
        isConfirmed: false,
        isPendingRequest: false,
        badgeClass: "border-border bg-surface-muted text-muted-foreground",
        explanation: "Marked as no-show.",
      };
    default:
      return {
        label: readableLabel(status),
        bucket: "pending",
        isConfirmed: false,
        isPendingRequest: true,
        badgeClass: "border-border bg-surface-muted text-foreground",
        explanation: "Recorded site visit status.",
      };
  }
}

export function getBuyerInitials(name?: string | null): string {
  const cleaned = (name ?? "").trim();
  if (!cleaned) return "HS";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function sanitizePhoneDigits(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildTelHref(phone?: string | null): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned.length >= 10 ? `tel:${cleaned}` : null;
}

export function buildWhatsAppHref(phone?: string | null, draftText?: string): string | null {
  const digits = sanitizePhoneDigits(phone);
  if (!digits) return null;
  const base = `https://wa.me/${digits}`;
  if (draftText && draftText.trim().length > 0) {
    return `${base}?text=${encodeURIComponent(draftText.trim())}`;
  }
  return base;
}

export function buildMailtoHref(
  email?: string | null,
  propertyTitle?: string | null,
  buyerName?: string | null
): string | null {
  if (!email || !email.includes("@")) return null;
  const subject = propertyTitle
    ? `Regarding your enquiry for ${propertyTitle} — Property25`
    : "Regarding your property enquiry — Property25";
  const greeting = buyerName ? `Hello ${buyerName},` : "Hello,";
  const body = `${greeting}\n\nThank you for your enquiry${propertyTitle ? ` on ${propertyTitle}` : ""} via Property25. Please let me know a convenient time to discuss or coordinate a visit.\n\nBest regards,`;
  return `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildDefaultWhatsAppDraft(
  buyerName: string,
  propertyTitle?: string | null
): string {
  const safeName = buyerName.trim() || "there";
  if (propertyTitle) {
    return `Hello ${safeName}, thank you for your enquiry about "${propertyTitle}" on Property25. Please let me know how I can help or when you would like to coordinate a visit.`;
  }
  return `Hello ${safeName}, thank you for your property enquiry on Property25. Please let me know a convenient time to connect.`;
}

export function formatIstCompact(iso?: string | null): string {
  if (!iso) return "—";
  return formatIstShortDateTime(iso);
}

export function formatIstDateBlock(iso: string): {
  monthShort: string;
  dayNumber: string;
  weekdayShort: string;
  timeIst: string;
  dateKey: string;
} {
  const parts = getIstDateParts(iso);
  const dateKey = getIstDateKey(iso);
  const date = new Date(iso);
  if (!parts || Number.isNaN(date.getTime())) {
    return {
      monthShort: "—",
      dayNumber: "--",
      weekdayShort: "",
      timeIst: "—",
      dateKey: "",
    };
  }
  const monthShort = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    month: "short",
  })
    .format(date)
    .toUpperCase();
  const weekdayShort = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    weekday: "short",
  }).format(date);

  return {
    monthShort,
    dayNumber: String(parts.day).padStart(2, "0"),
    weekdayShort,
    timeIst: formatIstTimeOnly(iso),
    dateKey,
  };
}

export interface OwnerTimelineEvent {
  id: string;
  kind: "received" | "responded" | "followup" | "visit";
  title: string;
  detail: string;
  timestampIso: string;
  tone: "primary" | "slate" | "success" | "warning" | "neutral";
}

/**
 * Builds an honest interaction timeline strictly from actual persisted fields
 * on the enquiry record. Never fabricates calls, chats, or inferred updates.
 */
export function buildOwnerEnquiryTimeline(
  item: OwnerEnquiryRecord
): OwnerTimelineEvent[] {
  const events: OwnerTimelineEvent[] = [
    {
      id: `received-${item.id}`,
      kind: "received",
      title: `${getOwnerEnquiryIntentLabel(item.intent)} received`,
      detail: `Submitted by ${item.senderDisplayName} via ${getEnquirySourceLabel(item.source)}`,
      timestampIso: item.createdAt,
      tone: "primary",
    },
  ];

  if (item.respondedAt) {
    events.push({
      id: `responded-${item.id}`,
      kind: "responded",
      title: "Enquiry status updated by owner",
      detail: `Current status: ${getOwnerEnquiryStatusMeta(item.status).label}`,
      timestampIso: item.respondedAt,
      tone: "slate",
    });
  }

  if (item.nextFollowUpAt) {
    events.push({
      id: `followup-${item.id}`,
      kind: "followup",
      title: "Private follow-up reminder scheduled",
      detail: `Scheduled for ${formatIstShortDateTime(item.nextFollowUpAt)} IST`,
      timestampIso: item.nextFollowUpAt,
      tone: "warning",
    });
  }

  for (const visit of item.siteVisits ?? []) {
    const meta = getSiteVisitStatusMeta(visit.status);
    events.push({
      id: `visit-${visit.id}`,
      kind: "visit",
      title: `Site visit · ${meta.label}`,
      detail: [
        `${formatIstShortDateTime(visit.scheduledAt)} IST`,
        visit.requestedWindow ? `(${visit.requestedWindow})` : null,
        visit.agentNotes ? `Note: ${visit.agentNotes}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      timestampIso: visit.scheduledAt,
      tone:
        meta.bucket === "completed" || meta.isConfirmed
          ? "success"
          : meta.isPendingRequest
            ? "warning"
            : "neutral",
    });
  }

  return events.sort(
    (a, b) => new Date(b.timestampIso).getTime() - new Date(a.timestampIso).getTime()
  );
}

export interface FlattenedOwnerSiteVisit {
  visit: OwnerEnquirySiteVisitRecord;
  meta: SiteVisitStatusMeta;
  enquiry: OwnerEnquiryRecord;
  property: OwnerEnquiryPropertyOption | null;
  dateKey: string;
}

export function flattenOwnerSiteVisits(
  items: OwnerEnquiryRecord[],
  propertyMap: Map<string, OwnerEnquiryPropertyOption>
): FlattenedOwnerSiteVisit[] {
  const list: FlattenedOwnerSiteVisit[] = [];
  for (const enquiry of items) {
    const property = enquiry.propertyId
      ? propertyMap.get(enquiry.propertyId) ?? null
      : null;
    for (const visit of enquiry.siteVisits ?? []) {
      list.push({
        visit,
        meta: getSiteVisitStatusMeta(visit.status),
        enquiry,
        property,
        dateKey: getIstDateKey(visit.scheduledAt),
      });
    }
  }
  return list.sort(
    (a, b) =>
      new Date(a.visit.scheduledAt).getTime() - new Date(b.visit.scheduledAt).getTime()
  );
}

export interface VisitAgendaGroup {
  key: string;
  heading: string;
  items: FlattenedOwnerSiteVisit[];
}

export function groupVisitsChronologically(
  visits: FlattenedOwnerSiteVisit[],
  reference: Date = new Date()
): VisitAgendaGroup[] {
  const todayKey = getIstDateKey(reference);
  const tomorrowKey = addDaysToDateKey(todayKey, 1);

  const buckets = new Map<string, FlattenedOwnerSiteVisit[]>();
  for (const entry of visits) {
    const key = entry.dateKey || "unscheduled";
    const arr = buckets.get(key) ?? [];
    arr.push(entry);
    buckets.set(key, arr);
  }

  const orderedKeys = Array.from(buckets.keys()).sort();
  return orderedKeys.map((dateKey) => {
    let heading = dateKey === "unscheduled" ? "Date unavailable" : formatIstDateHeading(dateKey, reference);
    if (dateKey === todayKey && !heading.startsWith("Today")) {
      heading = `Today · ${heading}`;
    } else if (dateKey === tomorrowKey && !heading.startsWith("Tomorrow")) {
      heading = `Tomorrow · ${heading}`;
    }
    return {
      key: dateKey,
      heading,
      items: buckets.get(dateKey) ?? [],
    };
  });
}
