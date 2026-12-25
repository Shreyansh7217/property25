"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileWarning,
  HelpCircle,
  LifeBuoy,
  Loader2,
  LockKeyhole,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  ContactInfoCard,
  EditorialPageHero,
  type BreadcrumbItem,
} from "@/components/website/editorial-primitives";
import type {
  SupportTicketCategoryValue,
  SupportTicketPriorityValue,
  SupportTicketStatusValue,
} from "@/validations/website-content";
import { openLaunchRegistration, usePublicReadOnly } from "@/components/shared/public-read-only-context";

const CATEGORY_OPTIONS: Array<{
  value: SupportTicketCategoryValue;
  label: string;
  description: string;
}> = [
  {
    value: "GENERAL_ENQUIRY",
    label: "General Enquiry",
    description: "Platform questions, marketplace navigation, or general queries",
  },
  {
    value: "PROPERTY_LISTING_HELP",
    label: "Property Listing Help",
    description: "Listing a property, photo guidance, moderation review, or search visibility",
  },
  {
    value: "ACCOUNT_SUPPORT",
    label: "Account & Verification Support",
    description: "Account settings, verification status, or access inquiries",
  },
  {
    value: "BROKER_AGENCY_SUPPORT",
    label: "Broker / Agency Support",
    description: "Agency partnerships, inventory onboarding, or verification inquiries",
  },
  {
    value: "BUILDER_SUPPORT",
    label: "Builder / Developer Support",
    description: "Developer project onboarding, project inventory, or verification questions",
  },
  {
    value: "TECHNICAL_SUPPORT",
    label: "Technical Support",
    description: "Page issues, form troubleshooting, or bug reports",
  },
  {
    value: "REPORT_LISTING",
    label: "Report Suspicious Listing",
    description: "Flag inaccurate pricing, duplicate listings, or suspected policy violations",
  },
  {
    value: "BUSINESS_PARTNERSHIP",
    label: "Business Partnership & Grievance",
    description: "Enterprise partnerships, legal notices, or formal grievance escalation",
  },
];

export function PublicContactSupportView({
  initialCategory = "GENERAL_ENQUIRY",
  initialPropertyRef = "",
  defaultName = "",
  defaultEmail = "",
  isAuthenticated = false,
  publicLaunchMode = false,
  contactEmail,
  contactPhone,
  breadcrumbs,
  eyebrow = "Customer Support & Trust Operations",
  heading = "Contact property25 Support & Operations Desk",
  subheading = "Submit a structured support request, listing moderation inquiry, or grievance. Every request is logged with a trackable reference number.",
}: {
  initialCategory?: SupportTicketCategoryValue;
  initialPropertyRef?: string;
  defaultName?: string;
  defaultEmail?: string;
  isAuthenticated?: boolean;
  publicLaunchMode?: boolean;
  contactEmail?: string | null;
  contactPhone?: string | null;
  breadcrumbs?: BreadcrumbItem[];
  eyebrow?: string;
  heading?: string;
  subheading?: string;
}) {
  const publicReadOnly = usePublicReadOnly();
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<SupportTicketCategoryValue>(initialCategory);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [reportedPropertyRef, setReportedPropertyRef] = useState(initialPropertyRef);
  const [consentAccepted, setConsentAccepted] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<{
    id: string;
    reference: string;
    status: string;
    priority: string;
    createdAt: string;
  } | null>(null);

  const selectedCategoryInfo = CATEGORY_OPTIONS.find((opt) => opt.value === category);
  const isReportMode = category === "REPORT_LISTING";
  const resolvedBreadcrumbs: BreadcrumbItem[] = breadcrumbs ?? [
    { label: isReportMode ? "Report a Listing" : "Contact & Support" },
  ];

  async function handleSubmit(e: React.FormEvent) {
    if (publicReadOnly) return;
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone.trim() || undefined,
          category,
          subject,
          message,
          reportedPropertyRef: reportedPropertyRef.trim() || undefined,
          consentAccepted,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          json?.error?.message ?? "Unable to submit support ticket. Please check your inputs."
        );
        return;
      }
      setCreatedTicket(json.data);
      setSubject("");
      setMessage("");
    } catch {
      setErrorMsg("Network error while submitting your support request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (publicReadOnly) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-9">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <LockKeyhole className="size-6" aria-hidden="true" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Public launch mode</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-foreground">Support requests are locked for launch</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            You can browse the site and its property information. Register for launch updates to hear when enquiries and support requests open.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={openLaunchRegistration} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              <LockKeyhole className="size-4" aria-hidden="true" /> Register Now
            </button>
            <Link href="/" className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-section">
              Continue browsing
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      <EditorialPageHero
        breadcrumbs={resolvedBreadcrumbs}
        badge={eyebrow}
        badgeIcon={
          isReportMode ? (
            <FileWarning className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <LifeBuoy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          )
        }
        title={heading}
        description={subheading}
        actions={
          <>
            {!publicLaunchMode ? (
              isAuthenticated ? (
                <Link
                  href="/dashboard/support"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                >
                  <span>View My Support Tickets</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  href="/login?redirectTo=%2Fdashboard%2Fsupport"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  Sign In to Track Tickets
                </Link>
              )
            ) : null}
            <Link
              href="/help"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              Browse Help Center
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-[1280px] px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Ticket Submission Form (60% Desktop Split) */}
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8 lg:col-span-7">
            {createdTicket ? (
              <div
                role="status"
                className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-6 text-emerald-950 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Support Ticket Logged</span>
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-900">
                    Reference: {createdTicket.reference}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                  Your support request has been recorded with our team
                </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Save your reference code <strong className="font-mono text-foreground">{createdTicket.reference}</strong>. Our Support &amp; Moderation desk reviews tickets in order of priority ({createdTicket.priority}).
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    {!publicLaunchMode && isAuthenticated ? (
                      <Link
                        href="/dashboard/support"
                        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                      >
                        Open My Support Tickets
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setCreatedTicket(null)}
                      className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
                    >
                      Submit Another Request
                    </button>
                    <Link
                      href="/properties"
                      className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
                    >
                      Browse Properties
                    </Link>
                  </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="border-b border-border pb-4">
                  <h2 className="font-display text-xl font-bold text-foreground">
                    {isReportMode
                      ? "Submit a Listing Moderation Report"
                      : "Submit a Support or Moderation Ticket"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {publicLaunchMode
                      ? "All fields marked with * are required. Every request receives a unique reference code for follow-up."
                      : "All fields marked with * are required. Signed-in users can view and reply to their ticket thread under Dashboard → Support."}
                  </p>
                </div>

                {errorMsg ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="support-name"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Full Name *
                    </label>
                    <input
                      id="support-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="support-email"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Email Address *
                    </label>
                    <input
                      id="support-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aarav@example.com"
                      className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="support-phone"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Indian Mobile Number (Optional)
                    </label>
                    <input
                      id="support-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="support-category"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Request Category *
                    </label>
                    <select
                      id="support-category"
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as SupportTicketCategoryValue)
                      }
                      className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedCategoryInfo ? (
                  <p className="rounded-xl border border-border bg-warm/65 px-3.5 py-2.5 text-xs text-ink-slate">
                    <strong className="font-semibold text-foreground">
                      {selectedCategoryInfo.label}:
                    </strong>{" "}
                    {selectedCategoryInfo.description}
                  </p>
                ) : null}

                <div>
                  <label
                    htmlFor="support-property-ref"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-foreground"
                  >
                    {isReportMode
                      ? "Reported Property Slug or Listing URL *"
                      : "Related Property Slug or Reference (Optional)"}
                  </label>
                  <input
                    id="support-property-ref"
                    type="text"
                    required={isReportMode}
                    value={reportedPropertyRef}
                    onChange={(e) => setReportedPropertyRef(e.target.value)}
                    placeholder="e.g. 3-bhk-emerald-crest-whitefield-bengaluru"
                    className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="support-subject"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-foreground"
                  >
                    Subject *
                  </label>
                  <input
                    id="support-subject"
                    type="text"
                    required
                    minLength={5}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your question or issue"
                    className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="support-message"
                      className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Detailed Description *
                    </label>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {message.length} chars (min 15)
                    </span>
                  </div>
                  <textarea
                    id="support-message"
                    rows={5}
                    required
                    minLength={15}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe the steps, listing reference, or question in detail..."
                    className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-border bg-warm/60 p-3.5 text-xs leading-relaxed text-ink-slate">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>
                    <strong className="font-semibold text-foreground">Required support handling notice:</strong>{" "}
                    I consent to property25 storing this support request solely to investigate and respond to my inquiry in accordance with the{" "}
                    <Link
                      href="/privacy-policy"
                      className="font-semibold text-primary hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    . (No promotional marketing opt-in is included.)
                  </span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                  <p className="text-xs text-muted-foreground">
                    Protected by rate limiting and moderation queue logging.
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-primary-hover disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Submitting Support Ticket...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>Submit Support Ticket</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Honest Support Channels & Self-Service Sidebar (40% Desktop Split) */}
          <aside className="space-y-5 lg:col-span-5">
            <ContactInfoCard email={contactEmail} phone={contactPhone} />

            <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-foreground">
                    How property25 Support Works
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Digital-first support &amp; trust desk
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Every inquiry, listing report, and grievance is logged with an auditable ticket reference so nothing falls through the cracks.
              </p>
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="rounded-xl border border-border bg-warm/50 p-3.5">
                  <p className="font-bold text-foreground">1. Structured Ticket Logging</p>
                  <p className="mt-1 text-muted-foreground">
                    Every submission receives a unique support reference number routed by inquiry category.
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-warm/50 p-3.5">
                  <p className="font-bold text-foreground">2. Priority Listing Moderation</p>
                  <p className="mt-1 text-muted-foreground">
                    Listing reports and technical issues are flagged as <strong className="font-semibold text-primary">HIGH</strong> priority for our moderation desk.
                  </p>
                </div>
                {!publicLaunchMode ? (
                  <div className="rounded-xl border border-border bg-warm/50 p-3.5">
                    <p className="font-bold text-foreground">3. In-App Thread Tracking</p>
                    <p className="mt-1 text-muted-foreground">
                      Signed-in users can view status transitions and exchange replies directly under{" "}
                      <Link
                        href="/dashboard/support"
                        className="font-semibold text-primary hover:underline"
                      >
                        Dashboard → Support
                      </Link>
                      .
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-warm/50 p-3.5">
                    <p className="font-bold text-foreground">3. Property Listing Intake</p>
                    <p className="mt-1 text-muted-foreground">
                      Looking to publish a property? Submit details directly on our{" "}
                      <Link
                        href="/post-property"
                        className="font-semibold text-primary hover:underline"
                      >
                        List Your Property
                      </Link>{" "}
                      page.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-foreground">
                  Self-Service Resources
                </h3>
              </div>
              <ul className="mt-4 space-y-2 text-xs font-semibold">
                {[
                  { href: "/help", label: "Help & Knowledge Center" },
                  { href: "/faq", label: "Platform FAQ Directory" },
                  { href: "/grievance-redressal", label: "Grievance Redressal Policy" },
                  { href: "/listing-policy", label: "Listing Quality & Moderation Policy" },
                ].map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between rounded-xl border border-border bg-warm/45 px-3.5 py-2.5 text-foreground transition-colors hover:border-primary/40 hover:bg-surface hover:text-primary"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export interface UserSupportTicketItem {
  id: string;
  reference: string;
  category: SupportTicketCategoryValue;
  subject: string;
  message: string;
  reportedPropertyRef: string | null;
  status: SupportTicketStatusValue;
  priority: SupportTicketPriorityValue;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  replies: Array<{
    id: string;
    authorName: string;
    authorRoleLabel: string;
    message: string;
    createdAt: string;
  }>;
}

export function UserSupportTicketsView({
  initialTickets,
}: {
  initialTickets: UserSupportTicketItem[];
}) {
  const [tickets, setTickets] = useState<UserSupportTicketItem[]>(initialTickets);
  const [selectedId, setSelectedId] = useState<string>(initialTickets[0]?.id ?? "");
  const [replyMessage, setReplyMessage] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const selectedTicket = tickets.find((t) => t.id === selectedId) ?? tickets[0] ?? null;

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;
    setIsReplying(true);
    setReplyError(null);

    try {
      const res = await fetch(`/api/support/tickets/${selectedTicket.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyMessage }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReplyError(json?.error?.message ?? "Failed to post reply.");
        return;
      }

      const newReply = json.data;
      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id
            ? {
                ...t,
                status:
                  t.status === "WAITING_FOR_CUSTOMER" || t.status === "RESOLVED"
                    ? "IN_PROGRESS"
                    : t.status,
                replies: [...t.replies, newReply],
              }
            : t
        )
      );
      setReplyMessage("");
    } catch {
      setReplyError("Network error while sending reply.");
    } finally {
      setIsReplying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="font-heading text-xl font-bold text-slate-900">
            My Support Tickets ({tickets.length})
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Track status updates and exchange messages with the property25 Support & Moderation Desk.
          </p>
        </div>
        <Link
          href="/support"
          className="rounded-xl bg-burgundy-700 px-4 py-2.5 text-xs font-semibold text-white shadow-subtle hover:bg-burgundy-800"
        >
          + Open New Support Ticket
        </Link>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <h3 className="font-heading text-lg font-bold text-slate-900">
            You haven&apos;t submitted any support tickets yet
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Need help with a property listing, site visit, or account question? Open a ticket anytime.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/support"
              className="rounded-xl bg-burgundy-700 px-5 py-2.5 text-xs font-semibold text-white shadow-subtle hover:bg-burgundy-800"
            >
              Submit Support Ticket
            </Link>
            <Link
              href="/help"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-700"
            >
              Browse Help Center
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Ticket List */}
          <div className="space-y-3 lg:col-span-5">
            {tickets.map((t) => {
              const isSelected = selectedTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? "border-primary bg-primary-subtle/60 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-700">
                      {t.reference}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        t.status === "RESOLVED" || t.status === "CLOSED"
                          ? "bg-emerald-100 text-emerald-800"
                          : t.status === "WAITING_FOR_CUSTOMER"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-secondary-subtle text-supporting"
                      }`}
                    >
                      {t.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <h3 className="mt-2 font-heading text-sm font-bold text-slate-900">
                    {t.subject}
                  </h3>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{t.category.replaceAll("_", " ")}</span>
                    <span>{t.replies.length} replies</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Ticket Thread */}
          {selectedTicket ? (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
              <div className="border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-burgundy-700">
                    {selectedTicket.reference}
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                      Priority: {selectedTicket.priority}
                    </span>
                    <span className="rounded-full bg-primary-subtle px-2.5 py-0.5 font-bold text-primary">
                      {selectedTicket.status.replaceAll("_", " ")}
                    </span>
                  </div>
                </div>
                <h3 className="mt-2 font-heading text-xl font-bold text-slate-900">
                  {selectedTicket.subject}
                </h3>
                {selectedTicket.reportedPropertyRef ? (
                  <p className="mt-1 text-xs text-slate-500">
                    Reported Property Reference:{" "}
                    <code className="font-mono font-semibold text-slate-800">
                      {selectedTicket.reportedPropertyRef}
                    </code>
                  </p>
                ) : null}
              </div>

              {/* Original Message */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-bold text-slate-800">Original Request</span>
                  <span>{selectedTicket.createdAt.slice(0, 10)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {selectedTicket.message}
                </p>
              </div>

              {/* Public Reply Thread */}
              <div className="space-y-3">
                <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-500">
                  Conversation History ({selectedTicket.replies.length})
                </h4>
                {selectedTicket.replies.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No support replies yet. You can add additional context below if needed.
                  </p>
                ) : (
                  selectedTicket.replies.map((reply) => (
                    <div
                      key={reply.id}
                      className={`rounded-2xl border p-4 ${
                        reply.authorRoleLabel === "Customer"
                          ? "border-slate-200 bg-white"
                          : "border-border bg-secondary-subtle/60"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">
                          {reply.authorName}{" "}
                          <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            {reply.authorRoleLabel}
                          </span>
                        </span>
                        <span className="text-slate-500">{reply.createdAt.slice(0, 10)}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {reply.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Customer Reply Form */}
              {selectedTicket.status !== "CLOSED" ? (
                <form onSubmit={handleSendReply} className="space-y-3 border-t border-slate-100 pt-4">
                  {replyError ? (
                    <p className="text-xs font-semibold text-rose-700">{replyError}</p>
                  ) : null}
                  <label htmlFor="ticket-reply-input" className="block text-xs font-bold text-slate-700">
                    Add a Reply to Support
                  </label>
                  <textarea
                    id="ticket-reply-input"
                    rows={3}
                    required
                    minLength={3}
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder="Write a follow-up message or provide additional details..."
                    className="w-full rounded-xl border border-p25-neutral-300 px-3.5 py-2.5 text-sm text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                  <button
                    type="submit"
                    disabled={isReplying}
                    className="rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-semibold text-white shadow-subtle hover:bg-burgundy-800 disabled:opacity-60"
                  >
                    {isReplying ? "Sending Reply..." : "Post Reply"}
                  </button>
                </form>
              ) : (
                <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-600">
                  This ticket is closed. Please open a new support ticket if you need further assistance.
                </p>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
