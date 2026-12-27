"use client";

import * as React from "react";
import {
  Activity,
  Bell,
  CheckCircle2,
  Clock,
  FileCode2,
  History,
  LayoutTemplate,
  Loader2,
  Monitor,
  Play,
  RefreshCw,
  Send,
  Settings,
  Smartphone,
  XCircle,
} from "lucide-react";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import {
  AdminCommsSupportSubnav,
  LockedPlatformOpsCapabilitiesCard,
  PlatformStatusBadge,
  PublishingConfirmationDialog,
  type CommsSupportSubnavSection,
} from "@/components/admin/platform-ops-primitives";
import {
  DEFAULT_NOTIFICATIONS_CMS_CONFIG,
  type NotificationPlatformSettingsInput,
  type NotificationsCmsConfigInput,
} from "@/validations/notifications";

const PREVIEW_SAMPLE_VARS: Record<string, string> = {
  recipientName: "Aarav Mehta",
  propertyTitle: "3 BHK Residence · Golf Course Road, Gurugram",
  propertyCity: "Gurugram",
  siteVisitDate: "24 Dec 2026",
  siteVisitTime: "11:30 AM",
  actionUrl: "https://property25.in/dashboard",
  supportTicketRef: "P25-SUP-2026-0142",
  advertiserName: "DLF Estate Advisors",
};

function renderSafeTemplatePreviewText(template: string): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    return PREVIEW_SAMPLE_VARS[key] ?? `[${key}]`;
  });
}

export type AdminNotificationTab =
  | "OVERVIEW"
  | "TEMPLATES"
  | "DELIVERY_LOGS"
  | "QUEUE"
  | "SETTINGS"
  | "CMS";

interface TemplateDto {
  id: string;
  templateKey: string;
  channel: "IN_APP" | "EMAIL" | "SMS" | "WHATSAPP";
  locale: string;
  name: string;
  category: string;
  eventKey: string;
  subject: string | null;
  heading: string | null;
  bodyTemplate: string;
  ctaLabel: string | null;
  ctaUrlTemplate: string | null;
  supportedVariables: string[];
  externalTemplateName: string | null;
  externalApprovalStatus: string;
  status: string;
  version: number;
  publishedVersion: number;
  publishedAt: string;
  revisions: Array<{ id: string; version: number; event: string; createdAt: string }>;
}

interface DeliveryLogDto {
  id: string;
  channel: string;
  category: string;
  eventType: string;
  maskedRecipient: string;
  templateCode: string | null;
  templateVersion: number;
  status: string;
  attemptCount: number;
  maxAttempts: number;
  providerName: string | null;
  providerMessageId: string | null;
  failureCode: string | null;
  lastError: string | null;
  isDemo: boolean;
  createdAt: string;
}

export function AdminNotificationsWorkspace({
  initialTab = "OVERVIEW",
}: {
  initialTab?: AdminNotificationTab;
}) {
  const [tab, setTab] = React.useState<AdminNotificationTab>(initialTab);
  const [busy, setBusy] = React.useState(false);
  const [previewViewport, setPreviewViewport] = React.useState<"desktop" | "mobile">("desktop");
  const [confirmPublishAction, setConfirmPublishAction] = React.useState<
    "TEMPLATE" | "CMS" | null
  >(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Overview state
  const [overview, setOverview] = React.useState<{
    providersHealth?: Record<
      string,
      {
        channel: string;
        providerName: string;
        status: string;
        senderLabel: string | null;
        details: string;
      }
    >;
    metrics?: {
      totalInAppNotifications: number;
      unreadInAppNotifications: number;
      demoInAppNotifications: number;
      totalOutboxEvents: number;
      deliveredOrAcceptedCount: number;
      devCapturedOrSimulatedCount: number;
      pendingQueueCount: number;
      failedOrDeadLetterCount: number;
      suppressedCount: number;
      scheduledRemindersCount: number;
    };
    byChannel?: Array<{ channel: string; count: number }>;
    byStatus?: Array<{ status: string; count: number }>;
    byCategory?: Array<{ category: string; count: number }>;
  } | null>(null);

  // Templates state
  const [templates, setTemplates] = React.useState<TemplateDto[]>([]);
  const [allowedVars, setAllowedVars] = React.useState<string[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = React.useState<string | null>(null);
  const [templateChannelFilter, setTemplateChannelFilter] = React.useState<string>("ALL");
  const [tmplName, setTmplName] = React.useState("");
  const [tmplSubject, setTmplSubject] = React.useState("");
  const [tmplHeading, setTmplHeading] = React.useState("");
  const [tmplBody, setTmplBody] = React.useState("");
  const [tmplCtaLabel, setTmplCtaLabel] = React.useState("");
  const [tmplCtaUrl, setTmplCtaUrl] = React.useState("{{actionUrl}}");
  const [tmplExtName, setTmplExtName] = React.useState("");
  const [tmplExtStatus, setTmplExtStatus] = React.useState("LOCAL_ONLY");
  const [testEmailAddress, setTestEmailAddress] = React.useState("admin@avenueindia.local");

  // Delivery logs state
  const [logs, setLogs] = React.useState<DeliveryLogDto[]>([]);
  const [logChannelFilter, setLogChannelFilter] = React.useState("ALL");
  const [logStatusFilter, setLogStatusFilter] = React.useState("ALL");
  const [logIncludeDemo, setLogIncludeDemo] = React.useState(true);

  // Queue state
  const [queueData, setQueueData] = React.useState<{
    outboxQueue: Array<{
      id: string;
      channel: string;
      eventType: string;
      maskedRecipient: string;
      status: string;
      attemptCount: number;
      maxAttempts: number;
      nextAttemptAt: string;
      lastError: string | null;
      isDemo: boolean;
    }>;
    scheduledReminders: Array<{
      id: string;
      reminderType: string;
      recipientUserId: string;
      relatedEntityType: string;
      relatedEntityId: string;
      scheduledAt: string;
      status: string;
      cancellationReason: string | null;
      isDemo: boolean;
    }>;
  }>({ outboxQueue: [], scheduledReminders: [] });

  // Settings state
  const [settings, setSettings] = React.useState<NotificationPlatformSettingsInput>({
    enableInApp: true,
    enableEmail: true,
    enableSms: false,
    enableWhatsapp: false,
    activeEmailProvider: "BREVO",
    activeSmsProvider: "MSG91",
    activeWhatsappProvider: "META_CLOUD",
    siteVisitReminderHoursBefore: 24,
    siteVisitDayOfReminderHourIst: 9,
    followUpReminderMinutesBefore: 30,
    overdueFollowUpEscalationHours: 24,
    listingExpiryReminderDaysBefore: 7,
    maxOutboxRetries: 3,
    retryBaseDelaySeconds: 60,
    workerBatchSize: 25,
    workerLeaseSeconds: 120,
    pollingIntervalSeconds: 25,
    retentionDays: 180,
    blockDemoExternalDelivery: true,
  });

  // CMS state
  const [cmsPageId, setCmsPageId] = React.useState<string | null>(null);
  const [cmsDraftVersion, setCmsDraftVersion] = React.useState<number>(1);
  const [cmsConfig, setCmsConfig] = React.useState<NotificationsCmsConfigInput>(
    DEFAULT_NOTIFICATIONS_CMS_CONFIG
  );

  const selectTemplateForEditing = React.useCallback((t: TemplateDto) => {
    setSelectedTemplateId(t.id);
    setTmplName(t.name);
    setTmplSubject(t.subject ?? "");
    setTmplHeading(t.heading ?? "");
    setTmplBody(t.bodyTemplate);
    setTmplCtaLabel(t.ctaLabel ?? "");
    setTmplCtaUrl(t.ctaUrlTemplate ?? "{{actionUrl}}");
    setTmplExtName(t.externalTemplateName ?? "");
    setTmplExtStatus(t.externalApprovalStatus ?? "LOCAL_ONLY");
  }, []);

  const loadAllTabData = React.useCallback(async () => {
    try {
      const [ovRes, tmplRes, logsRes, qRes, setRes, cmsListRes] = await Promise.all([
        fetch("/api/admin/notifications/overview", { cache: "no-store" }),
        fetch("/api/admin/notifications/templates", { cache: "no-store" }),
        fetch(
          `/api/admin/notifications/delivery-logs?channel=${logChannelFilter}&status=${logStatusFilter}&includeDemo=${logIncludeDemo}`,
          { cache: "no-store" }
        ),
        fetch("/api/admin/notifications/queue", { cache: "no-store" }),
        fetch("/api/admin/settings/notifications", { cache: "no-store" }),
        fetch("/api/admin/cms/pages?query=notifications", { cache: "no-store" }),
      ]);

      if (ovRes.ok) {
        const j = await ovRes.json();
        setOverview(j.data);
      }
      if (tmplRes.ok) {
        const j = await tmplRes.json();
        const items: TemplateDto[] = j.data?.items ?? [];
        setTemplates(items);
        setAllowedVars(j.data?.allowedVariables ?? []);
        if (!selectedTemplateId && items[0]) {
          selectTemplateForEditing(items[0]);
        }
      }
      if (logsRes.ok) {
        const j = await logsRes.json();
        setLogs(j.data?.items ?? []);
      }
      if (qRes.ok) {
        const j = await qRes.json();
        if (j.data) setQueueData(j.data);
      }
      if (setRes.ok) {
        const j = await setRes.json();
        if (j.data?.settings) setSettings(j.data.settings);
      }
      if (cmsListRes.ok) {
        const j = await cmsListRes.json();
        const match = (j.items ?? []).find(
          (p: { slug: string; id: string }) => p.slug === "notifications"
        );
        if (match) {
          const detailRes = await fetch(`/api/admin/cms/pages/${match.id}`, {
            cache: "no-store",
          });
          if (detailRes.ok) {
            const detail = await detailRes.json();
            setCmsPageId(detail.id);
            setCmsDraftVersion(detail.draftVersion ?? 1);
            const sec = (detail.sections ?? []).find(
              (s: { type: string }) => s.type === "NOTIFICATIONS_CONFIG"
            );
            if (sec?.payload) {
              setCmsConfig({
                ...DEFAULT_NOTIFICATIONS_CMS_CONFIG,
                ...sec.payload,
              });
            }
          }
        }
      }
    } catch {
      // Ignore in offline test environments
    }
  }, [
    logChannelFilter,
    logIncludeDemo,
    logStatusFilter,
    selectTemplateForEditing,
    selectedTemplateId,
  ]);

  React.useEffect(() => {
    void loadAllTabData();
  }, [loadAllTabData]);

  async function handleRunBackgroundJobs() {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/notifications/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job: "ALL" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Failed to execute background jobs.");
        return;
      }
      setNotice(
        `Background worker executed: processed ${json.data?.outbox?.processed ?? 0} outbox job(s) and ${json.data?.reminders?.dispatched ?? 0} due reminder(s).`
      );
      await loadAllTabData();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveTemplateDraft() {
    if (!selectedTemplateId) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/notifications/templates/${encodeURIComponent(selectedTemplateId)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: tmplName,
            subject: tmplSubject || null,
            heading: tmplHeading || null,
            bodyTemplate: tmplBody,
            ctaLabel: tmplCtaLabel || null,
            ctaUrlTemplate: tmplCtaUrl || "{{actionUrl}}",
            externalTemplateName: tmplExtName || null,
            externalApprovalStatus: tmplExtStatus,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Could not save template draft.");
        return;
      }
      setNotice(`Saved template draft v${json.data.version}.`);
      await loadAllTabData();
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishTemplate() {
    if (!selectedTemplateId) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/notifications/templates/${encodeURIComponent(selectedTemplateId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "PUBLISH",
            draft: {
              name: tmplName,
              subject: tmplSubject || null,
              heading: tmplHeading || null,
              bodyTemplate: tmplBody,
              ctaLabel: tmplCtaLabel || null,
              ctaUrlTemplate: tmplCtaUrl || "{{actionUrl}}",
              externalTemplateName: tmplExtName || null,
              externalApprovalStatus: tmplExtStatus,
            },
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Could not publish template.");
        return;
      }
      setNotice(`Published template v${json.data.publishedVersion}.`);
      await loadAllTabData();
    } finally {
      setBusy(false);
    }
  }

  async function handleRestoreTemplateRevision(revisionId: string) {
    if (!selectedTemplateId) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/notifications/templates/${encodeURIComponent(selectedTemplateId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "RESTORE", revisionId }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Could not restore revision.");
        return;
      }
      setNotice(`Restored template revision to v${json.data.publishedVersion}.`);
      await loadAllTabData();
    } finally {
      setBusy(false);
    }
  }

  async function handleSendAuthorizedTest() {
    if (!selectedTemplateId || !testEmailAddress.trim()) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/notifications/templates/${encodeURIComponent(selectedTemplateId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "SEND_TEST",
            recipientEmail: testEmailAddress.trim(),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Authorized test send failed.");
        return;
      }
      setNotice(
        `Authorized test executed (outcome: ${json.data.deliveryStatus}).`
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleQueueAction(
    targetType: "OUTBOX_JOB" | "SCHEDULED_REMINDER",
    id: string,
    action: "RETRY" | "CANCEL"
  ) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/notifications/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, id, action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Queue action failed.");
        return;
      }
      setNotice(`Queue item ${id.slice(0, 8)} updated (${json.data.status}).`);
      await loadAllTabData();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Failed to save notification settings.");
        return;
      }
      setSettings(json.data.settings);
      setNotice("Saved notification provider & worker operational settings.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveAndPublishCms(publish: boolean) {
    if (!cmsPageId) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const pagePayload = {
        slug: "notifications",
        title: "Notification & Communication Center CMS",
        summary:
          "Editorial copy, preferences guidance, and email branding configuration for the property25 notification engine.",
        seoTitle: "Notification Center | property25",
        seoDescription: "Manage property25 notification and communication preferences.",
        canonicalUrl: null,
        noIndex: true,
        sections: [
          {
            key: "notifications-config-main",
            type: "NOTIFICATIONS_CONFIG",
            heading: "Notification Center & Email Branding Configuration",
            sortOrder: 0,
            isEnabled: true,
            assetId: null,
            payload: cmsConfig,
          },
        ],
      };

      const draftRes = await fetch(`/api/admin/cms/pages/${cmsPageId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedVersion: cmsDraftVersion,
          page: pagePayload,
        }),
      });
      const draftBody = await draftRes.json();
      if (!draftRes.ok) {
        setError(draftBody?.message ?? "Could not save Notifications CMS draft.");
        return;
      }
      const nextVer = draftBody.draftVersion ?? cmsDraftVersion + 1;
      setCmsDraftVersion(nextVer);

      if (publish) {
        const pubRes = await fetch(`/api/admin/cms/pages/${cmsPageId}/publish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedVersion: nextVer }),
        });
        if (!pubRes.ok) {
          setError("Saved draft, but publish failed.");
          return;
        }
        setNotice(`Published Notifications CMS configuration (v${nextVer}).`);
      } else {
        setNotice(`Saved Notifications CMS draft (v${nextVer}).`);
      }
    } finally {
      setBusy(false);
    }
  }

  const activeTemplate =
    templates.find((t) => t.id === selectedTemplateId) ?? templates[0] ?? null;
  const filteredTemplates = templates.filter(
    (t) => templateChannelFilter === "ALL" || t.channel === templateChannelFilter
  );

  const subnavActive: CommsSupportSubnavSection =
    tab === "DELIVERY_LOGS"
      ? "delivery-logs"
      : tab === "QUEUE"
        ? "queue"
        : "notifications";

  return (
    <div className="space-y-5" data-testid="admin-notifications-workspace">
      <AdminCommsSupportSubnav active={subnavActive} />

      {/* Studio Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-p25-neutral-200 bg-surface p-2.5 shadow-subtle">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "OVERVIEW", label: "Overview & Health", icon: Activity, href: "/admin/notifications" },
              { id: "TEMPLATES", label: "Templates (20+)", icon: FileCode2, href: "/admin/notifications/templates" },
              { id: "DELIVERY_LOGS", label: "Delivery Logs", icon: History, href: "/admin/notifications/delivery-logs" },
              { id: "QUEUE", label: "Queue & Reminders", icon: Clock, href: "/admin/notifications/queue" },
              { id: "SETTINGS", label: "Provider Settings", icon: Settings, href: "/admin/settings/notifications" },
              { id: "CMS", label: "Notification CMS", icon: LayoutTemplate, href: "/admin/website/notifications" },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-burgundy-700 text-white shadow-subtle"
                    : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleRunBackgroundJobs()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-p25-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-blue-900 disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Run Worker &amp; Reminders Now</span>
        </button>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{notice}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          {error}
        </div>
      ) : null}

      {/* TAB 1: OVERVIEW & PROVIDER HEALTH */}
      {tab === "OVERVIEW" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4">
            <AdminMetricCard
              label="In-App Notifications"
              value={overview?.metrics?.totalInAppNotifications ?? 0}
              supportingText={`${overview?.metrics?.unreadInAppNotifications ?? 0} unread across accounts`}
              icon={<Bell className="h-4 w-4" aria-hidden="true" />}
              tone="brand"
            />
            <AdminMetricCard
              label="Delivered / Accepted"
              value={overview?.metrics?.deliveredOrAcceptedCount ?? 0}
              supportingText={`${overview?.metrics?.devCapturedOrSimulatedCount ?? 0} dev capture or demo logs`}
              icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              tone="success"
            />
            <AdminMetricCard
              label="Pending Queue & Reminders"
              value={
                (overview?.metrics?.pendingQueueCount ?? 0) +
                (overview?.metrics?.scheduledRemindersCount ?? 0)
              }
              supportingText={`${overview?.metrics?.scheduledRemindersCount ?? 0} scheduled reminders`}
              icon={<Clock className="h-4 w-4" aria-hidden="true" />}
              tone="warning"
            />
            <AdminMetricCard
              label="Failed & Suppressed"
              value={
                (overview?.metrics?.failedOrDeadLetterCount ?? 0) +
                (overview?.metrics?.suppressedCount ?? 0)
              }
              supportingText={`${overview?.metrics?.suppressedCount ?? 0} opt-out suppressed`}
              icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
              tone="danger"
            />
          </div>

          {/* Provider Health Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            {Object.values(overview?.providersHealth ?? {}).map((prov) => (
              <div
                key={prov.channel}
                className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                    {prov.channel} Provider
                  </span>
                  <PlatformStatusBadge status={prov.status} />
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-p25-neutral-900">
                  {prov.providerName}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-blue-700">
                  {prov.details}
                </p>
                {prov.senderLabel ? (
                  <p className="mt-2 truncate font-mono text-[11px] text-slate-blue-600">
                    Sender: {prov.senderLabel}
                  </p>
                ) : null}
              </div>
            ))}
          </div>

          {/* Genuine Channel & Status Distribution */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle">
              <h2 className="font-display text-sm font-bold text-p25-neutral-900">
                Delivery Volume by Channel
              </h2>
              <div className="mt-4 space-y-2.5">
                {(overview?.byChannel ?? []).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-p25-neutral-200 p-4 text-center text-xs text-slate-blue-700">
                    No outbound channel delivery events logged yet.
                  </p>
                ) : (
                  (overview?.byChannel ?? []).map((row) => (
                    <div
                      key={row.channel}
                      className="flex items-center justify-between rounded-xl border border-p25-neutral-200/70 bg-ivory-50/70 px-4 py-2.5 text-xs"
                    >
                      <span className="font-bold text-p25-neutral-900">{row.channel}</span>
                      <span className="font-mono font-bold text-burgundy-700 tabular-nums">
                        {row.count} event(s)
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle">
              <h2 className="font-display text-sm font-bold text-p25-neutral-900">
                Delivery Status Breakdown
              </h2>
              <div className="mt-4 space-y-2.5">
                {(overview?.byStatus ?? []).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-p25-neutral-200 p-4 text-center text-xs text-slate-blue-700">
                    No delivery statuses recorded yet.
                  </p>
                ) : (
                  (overview?.byStatus ?? []).map((row) => (
                    <div
                      key={row.status}
                      className="flex items-center justify-between rounded-xl border border-p25-neutral-200/70 bg-ivory-50/70 px-4 py-2.5 text-xs"
                    >
                      <PlatformStatusBadge status={row.status} />
                      <span className="font-mono font-bold text-p25-neutral-900 tabular-nums">
                        {row.count}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <LockedPlatformOpsCapabilitiesCard domain="comms" />
        </div>
      ) : null}

      {/* TAB 2: TEMPLATE MANAGER */}
      {tab === "TEMPLATES" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-slate-900">
                Templates ({filteredTemplates.length})
              </h2>
              <select
                aria-label="Filter Templates by Channel"
                value={templateChannelFilter}
                onChange={(e) => setTemplateChannelFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="ALL">All Channels</option>
                <option value="EMAIL">Email</option>
                <option value="SMS">SMS (DLT)</option>
                <option value="WHATSAPP">WhatsApp</option>
              </select>
            </div>

            <div className="max-h-[620px] space-y-2 overflow-y-auto pr-1">
              {filteredTemplates.map((t) => {
                const isSelected = t.id === selectedTemplateId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectTemplateForEditing(t)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-burgundy-700 bg-ivory-50 shadow-subtle"
                        : "border-p25-neutral-200 bg-surface hover:bg-ivory-50/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                        {t.channel}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        v{t.publishedVersion}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-slate-900">{t.name}</p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
                      {t.templateKey}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
            {activeTemplate ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <span className="font-mono text-xs font-bold text-burgundy-700">
                      {activeTemplate.channel} • {activeTemplate.templateKey}
                    </span>
                    <h2 className="mt-0.5 font-heading text-lg font-bold text-slate-900">
                      {activeTemplate.name}
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSaveTemplateDraft()}
                      className="rounded-xl border border-p25-neutral-200 bg-ivory-50 px-4 py-2 text-xs font-bold text-p25-neutral-900 hover:bg-ivory-100"
                    >
                      Save Draft (v{activeTemplate.version})
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmPublishAction("TEMPLATE")}
                      className="rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
                    >
                      Publish Template
                    </button>
                  </div>
                </div>

                {activeTemplate.channel === "WHATSAPP" ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                    <strong>Meta WhatsApp Template Notice:</strong> Local template edits do not automatically approve a template on Meta Business Manager. External status:{" "}
                    <code className="font-mono font-bold">
                      {activeTemplate.externalApprovalStatus}
                    </code>
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tmpl-name" className="block text-xs font-bold text-slate-700">
                      Template Display Name
                    </label>
                    <input
                      id="tmpl-name"
                      type="text"
                      value={tmplName}
                      onChange={(e) => setTmplName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="tmpl-subj" className="block text-xs font-bold text-slate-700">
                      Email Subject Line
                    </label>
                    <input
                      id="tmpl-subj"
                      type="text"
                      value={tmplSubject}
                      onChange={(e) => setTmplSubject(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tmpl-head" className="block text-xs font-bold text-slate-700">
                      Headline / In-App Title
                    </label>
                    <input
                      id="tmpl-head"
                      type="text"
                      value={tmplHeading}
                      onChange={(e) => setTmplHeading(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="tmpl-cta" className="block text-xs font-bold text-slate-700">
                      CTA Button Label
                    </label>
                    <input
                      id="tmpl-cta"
                      type="text"
                      value={tmplCtaLabel}
                      onChange={(e) => setTmplCtaLabel(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="tmpl-body" className="block text-xs font-bold text-slate-700">
                      Message Body Template (Strict Variable Registry Only)
                    </label>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {allowedVars.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setTmplBody((prev) => `${prev} {{${v}}}`)}
                        className="rounded-md border border-p25-neutral-200 bg-ivory-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-blue-800 hover:border-burgundy-700 hover:text-burgundy-700"
                      >
                        {`{{${v}}}`}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="tmpl-body"
                    rows={5}
                    value={tmplBody}
                    onChange={(e) => setTmplBody(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 p-3 font-mono text-xs text-slate-900"
                  />
                </div>

                {/* Live Desktop / Mobile Safe Template Preview */}
                <div
                  data-testid="notification-template-preview"
                  className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                      Live Branded Preview ({activeTemplate.channel} · Safe Sample Interpolation)
                    </span>
                    <div className="inline-flex rounded-lg border border-p25-neutral-200 bg-surface p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPreviewViewport("desktop")}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
                          previewViewport === "desktop"
                            ? "bg-burgundy-700 text-white"
                            : "text-slate-blue-700"
                        }`}
                      >
                        <Monitor className="h-3 w-3" aria-hidden="true" />
                        <span>Desktop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewViewport("mobile")}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
                          previewViewport === "mobile"
                            ? "bg-burgundy-700 text-white"
                            : "text-slate-blue-700"
                        }`}
                      >
                        <Smartphone className="h-3 w-3" aria-hidden="true" />
                        <span>Mobile</span>
                      </button>
                    </div>
                  </div>

                  <div
                    className={`mx-auto mt-3 overflow-hidden rounded-xl border border-p25-neutral-200 bg-surface shadow-subtle transition-all ${
                      previewViewport === "mobile" ? "max-w-[320px]" : "max-w-full"
                    }`}
                  >
                    <div className="bg-burgundy-700 px-4 py-2.5 text-white">
                      <p className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                        {cmsConfig.emailBrandHeaderTitle}
                      </p>
                      {tmplSubject ? (
                        <p className="mt-0.5 text-xs font-semibold">
                          Subject: {renderSafeTemplatePreviewText(tmplSubject)}
                        </p>
                      ) : null}
                    </div>
                    <div className="space-y-2.5 p-4">
                      {tmplHeading ? (
                        <h4 className="font-display text-sm font-bold text-p25-neutral-900">
                          {renderSafeTemplatePreviewText(tmplHeading)}
                        </h4>
                      ) : null}
                      <p className="whitespace-pre-line text-xs leading-relaxed text-slate-blue-800">
                        {renderSafeTemplatePreviewText(tmplBody)}
                      </p>
                      {tmplCtaLabel ? (
                        <div className="pt-1">
                          <span className="inline-flex rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white">
                            {tmplCtaLabel}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Authorized Test Dispatch & Revision History */}
                <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="text-xs font-bold text-slate-900">
                      Send Authorized Test Message
                    </h3>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={testEmailAddress}
                        onChange={(e) => setTestEmailAddress(e.target.value)}
                        placeholder="admin@avenueindia.local"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSendAuthorizedTest()}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Send className="h-3 w-3" />
                        <span>Send Test</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="text-xs font-bold text-slate-900">
                      Template Version History ({activeTemplate.revisions.length})
                    </h3>
                    <div className="max-h-24 space-y-1.5 overflow-y-auto text-[11px]">
                      {activeTemplate.revisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="flex items-center justify-between rounded bg-white px-2.5 py-1"
                        >
                          <span>
                            v{rev.version} ({rev.event})
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleRestoreTemplateRevision(rev.id)}
                            className="font-semibold text-burgundy-700 hover:underline"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* TAB 3: DELIVERY LOGS */}
      {tab === "DELIVERY_LOGS" ? (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold text-slate-900">
                External Delivery Audit Logs
              </h2>
              <p className="text-xs text-slate-600">
                Recipient addresses and phone numbers are masked for privacy. Authentication tokens and secrets are never logged.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="Filter Delivery Logs by Channel"
                value={logChannelFilter}
                onChange={(e) => setLogChannelFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold"
              >
                <option value="ALL">All Channels</option>
                <option value="EMAIL">EMAIL</option>
                <option value="SMS">SMS</option>
                <option value="WHATSAPP">WHATSAPP</option>
              </select>
              <select
                aria-label="Filter Delivery Logs by Status"
                value={logStatusFilter}
                onChange={(e) => setLogStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="SENT">SENT</option>
                <option value="PROVIDER_ACCEPTED">PROVIDER_ACCEPTED</option>
                <option value="DEV_CAPTURED">DEV_CAPTURED</option>
                <option value="SIMULATED">SIMULATED (Demo)</option>
                <option value="SUPPRESSED">SUPPRESSED</option>
                <option value="NOT_CONFIGURED">NOT_CONFIGURED</option>
                <option value="FAILED">FAILED</option>
                <option value="DEAD_LETTER">DEAD_LETTER</option>
              </select>
              <label className="flex items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={logIncludeDemo}
                  onChange={(e) => setLogIncludeDemo(e.target.checked)}
                  className="h-3.5 w-3.5 accent-burgundy-700"
                />
                <span>Include Demo Simulated</span>
              </label>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table role="table" className="p25-card-table w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-3">Event</th>
                  <th className="px-3 py-3">Channel</th>
                  <th className="px-3 py-3">Masked Recipient</th>
                  <th className="px-3 py-3">Template</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Attempts</th>
                  <th className="px-3 py-3">Provider / Error</th>
                  <th className="px-3 py-3">Created</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-slate-200">
                {logs.map((log) => (
                  <tr role="row" key={log.id} className="hover:bg-slate-50/70">
                    <td role="cell" className="px-3 py-3 font-bold text-slate-900">
                      {log.eventType}
                      {log.isDemo ? (
                        <span className="ml-1.5 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-900">
                          DEMO
                        </span>
                      ) : null}
                    </td>
                    <td role="cell" data-label="Channel" className="px-3 py-3 font-mono font-semibold">{log.channel}</td>
                    <td role="cell" data-label="Masked Recipient" className="px-3 py-3 font-mono text-slate-600">
                      {log.maskedRecipient}
                    </td>
                    <td role="cell" data-label="Template" className="px-3 py-3 font-mono text-slate-600">
                      {log.templateCode ?? "—"} (v{log.templateVersion})
                    </td>
                    <td role="cell" data-label="Status" className="px-3 py-3">
                      <PlatformStatusBadge status={log.status} />
                    </td>
                    <td role="cell" data-label="Attempts" className="px-3 py-3">
                      {log.attemptCount}/{log.maxAttempts}
                    </td>
                    <td role="cell" data-label="Provider / Error" className="max-w-xs truncate px-3 py-3 text-slate-600">
                      {log.lastError || log.providerName || "—"}
                    </td>
                    <td role="cell" data-label="Created" className="px-3 py-3 text-slate-500">
                      {new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      }).format(new Date(log.createdAt))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* TAB 4: QUEUE & SCHEDULED REMINDERS */}
      {tab === "QUEUE" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-heading text-base font-bold text-slate-900">
              Durable Outbox Queue ({queueData.outboxQueue.length})
            </h2>
            {queueData.outboxQueue.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No pending or failed outbox jobs in queue.
              </p>
            ) : (
              <div className="space-y-2.5">
                {queueData.outboxQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900">
                        {item.channel} • {item.eventType}
                      </span>
                      <p className="text-[11px] text-slate-500">
                        Recipient: {item.maskedRecipient} • Status:{" "}
                        <strong>{item.status}</strong> ({item.attemptCount}/{item.maxAttempts})
                      </p>
                      {item.lastError ? (
                        <p className="text-[11px] text-rose-600">{item.lastError}</p>
                      ) : null}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleQueueAction("OUTBOX_JOB", item.id, "RETRY")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Retry</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleQueueAction("OUTBOX_JOB", item.id, "CANCEL")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-800"
                      >
                        <XCircle className="h-3 w-3" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-heading text-base font-bold text-slate-900">
              Scheduled Reminders ({queueData.scheduledReminders.length})
            </h2>
            {queueData.scheduledReminders.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No scheduled reminders recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {queueData.scheduledReminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900">
                        {rem.reminderType} ({rem.relatedEntityType})
                      </span>
                      <p className="text-[11px] text-slate-500">
                        Scheduled:{" "}
                        {new Intl.DateTimeFormat("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(rem.scheduledAt))}{" "}
                        • Status: <strong>{rem.status}</strong>
                      </p>
                      {rem.cancellationReason ? (
                        <p className="text-[11px] text-amber-800">
                          {rem.cancellationReason}
                        </p>
                      ) : null}
                    </div>
                    {rem.status === "SCHEDULED" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleQueueAction("SCHEDULED_REMINDER", rem.id, "CANCEL")
                        }
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-800"
                      >
                        Cancel Reminder
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 5: PROVIDER & WORKER SETTINGS */}
      {tab === "SETTINGS" ? (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Notification Channels, Reminder Intervals &amp; Retry Policies
            </h2>
            <p className="text-xs text-slate-600">
              Provider keys stay on the server and are never shown here.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(
              [
                ["enableInApp", "In-App Notifications"],
                ["enableEmail", "Transactional Email"],
                ["enableSms", "SMS Adapter (DLT)"],
                ["enableWhatsapp", "WhatsApp Cloud API"],
                ["blockDemoExternalDelivery", "Block Demo Outbound"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-bold text-slate-800"
              >
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, [key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-burgundy-700"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="set-visit-hr" className="block text-xs font-bold text-slate-700">
                Site Visit Advance Reminder (Hours)
              </label>
              <input
                id="set-visit-hr"
                type="number"
                min={1}
                max={72}
                value={settings.siteVisitReminderHoursBefore}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    siteVisitReminderHoursBefore: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="set-retries" className="block text-xs font-bold text-slate-700">
                Max Outbox Retries
              </label>
              <input
                id="set-retries"
                type="number"
                min={1}
                max={10}
                value={settings.maxOutboxRetries}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    maxOutboxRetries: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="set-poll" className="block text-xs font-bold text-slate-700">
                Bell Polling Interval (Seconds)
              </label>
              <input
                id="set-poll"
                type="number"
                min={10}
                max={120}
                value={settings.pollingIntervalSeconds}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    pollingIntervalSeconds: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-burgundy-700 px-5 py-2.5 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
            >
              Save Provider &amp; Worker Settings
            </button>
          </div>
        </form>
      ) : null}

      {/* TAB 6: NOTIFICATION CMS */}
      {tab === "CMS" ? (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-burgundy-700">
                CMS Page: /notifications (v{cmsDraftVersion})
              </span>
              <h2 className="mt-1 font-heading text-lg font-bold text-slate-900">
                Notification Center, Preferences &amp; Email Branding CMS
              </h2>
              <p className="text-xs text-slate-600">
                Controls editorial presentation and email branding copy while operational services enforce recipient authorization and consent.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveAndPublishCms(false)}
                className="rounded-xl border border-p25-neutral-200 bg-ivory-50 px-4 py-2 text-xs font-bold text-p25-neutral-900 hover:bg-ivory-100"
              >
                Save CMS Draft
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmPublishAction("CMS")}
                className="rounded-xl bg-burgundy-700 px-5 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
              >
                Publish CMS Live
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cms-center-title" className="block text-xs font-bold text-slate-700">
                Notification Center Heading
              </label>
              <input
                id="cms-center-title"
                type="text"
                value={cmsConfig.centerTitle}
                onChange={(e) =>
                  setCmsConfig((c) => ({ ...c, centerTitle: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="cms-empty-title" className="block text-xs font-bold text-slate-700">
                Empty-State Heading
              </label>
              <input
                id="cms-empty-title"
                type="text"
                value={cmsConfig.emptyStateTitle}
                onChange={(e) =>
                  setCmsConfig((c) => ({ ...c, emptyStateTitle: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cms-center-sub" className="block text-xs font-bold text-slate-700">
              Notification Center Description
            </label>
            <textarea
              id="cms-center-sub"
              rows={2}
              value={cmsConfig.centerSubtitle}
              onChange={(e) =>
                setCmsConfig((c) => ({ ...c, centerSubtitle: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cms-email-header" className="block text-xs font-bold text-slate-700">
                Email Brand Header Title
              </label>
              <input
                id="cms-email-header"
                type="text"
                value={cmsConfig.emailBrandHeaderTitle}
                onChange={(e) =>
                  setCmsConfig((c) => ({ ...c, emailBrandHeaderTitle: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="cms-email-color" className="block text-xs font-bold text-slate-700">
                Email Brand Primary Hex Color
              </label>
              <input
                id="cms-email-color"
                type="text"
                value={cmsConfig.emailBrandPrimaryColor}
                onChange={(e) =>
                  setCmsConfig((c) => ({ ...c, emailBrandPrimaryColor: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cms-email-footer" className="block text-xs font-bold text-slate-700">
              Email Footer Disclosure Text
            </label>
            <textarea
              id="cms-email-footer"
              rows={2}
              value={cmsConfig.emailBrandFooterText}
              onChange={(e) =>
                setCmsConfig((c) => ({ ...c, emailBrandFooterText: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs"
            />
          </div>
        </div>
      ) : null}

      <PublishingConfirmationDialog
        open={confirmPublishAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmPublishAction(null);
        }}
        title={
          confirmPublishAction === "TEMPLATE"
            ? "Publish Notification Template Live?"
            : "Publish Notification Center CMS Live?"
        }
        description={
          confirmPublishAction === "TEMPLATE"
            ? "Publishing promotes this draft to the active template version for future transactional events without dispatching retroactive messages."
            : "Publishing updates live Notification Center headings and email brand footer disclosures across Property25."
        }
        scopeSummary={
          confirmPublishAction === "TEMPLATE"
            ? `Template: ${activeTemplate?.name ?? "Selected template"} (${activeTemplate?.channel ?? "EMAIL"}) · People who opted out will not get it.`
            : `CMS Page: /notifications (v${cmsDraftVersion}) · Only editorial branding copy is updated.`
        }
        confirmLabel={
          confirmPublishAction === "TEMPLATE" ? "Publish Template" : "Publish CMS Live"
        }
        busy={busy}
        onConfirm={async () => {
          const action = confirmPublishAction;
          setConfirmPublishAction(null);
          if (action === "TEMPLATE") {
            await handlePublishTemplate();
          } else if (action === "CMS") {
            await handleSaveAndPublishCms(true);
          }
        }}
      />
    </div>
  );
}
