"use client";

import * as React from "react";
import {
  CheckCircle2,
  Eye,
  History,
  LayoutTemplate,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
  type BrokerDashboardConfigPayload,
} from "@/validations/broker-dashboard";
import type { CmsPageInput, CmsSectionInput } from "@/validations/cms";

type BrokerConfigSection = Extract<CmsSectionInput, { type: "BROKER_DASHBOARD_CONFIG" }>;
type FaqSection = Extract<CmsSectionInput, { type: "FAQ" }>;

interface CmsRevisionRow {
  id: string;
  revisionNumber: number;
  event: string;
  createdAt: string;
}

function errorText(body: { message?: string; error?: string }) {
  return body.message ?? body.error ?? "The request failed.";
}

export function BrokerDashboardCmsEditor() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(1);
  const [status, setStatus] = React.useState("DRAFT");
  const [publishedVersion, setPublishedVersion] = React.useState<number | null>(null);
  const [title, setTitle] = React.useState("Broker & Agency Dashboard Configuration");
  const [summary, setSummary] = React.useState(
    "Manages Broker & Agency Dashboard messaging, team/CRM guidance copy, quick actions, operational notes, visibility toggles, and FAQs."
  );
  const [config, setConfig] = React.useState<BrokerDashboardConfigPayload>(
    DEFAULT_BROKER_DASHBOARD_CMS_CONFIG
  );
  const [faqs, setFaqs] = React.useState<Array<{ question: string; answer: string }>>([]);
  const [otherSections, setOtherSections] = React.useState<CmsPageInput["sections"]>([]);
  const [revisions, setRevisions] = React.useState<CmsRevisionRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const loadRevisions = React.useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/admin/cms/pages/${id}/revisions`, { cache: "no-store" });
      if (!res.ok) return;
      const body = await res.json();
      setRevisions(Array.isArray(body.items) ? body.items : Array.isArray(body) ? body : []);
    } catch {
      // Optional revisions fetch
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const listRes = await fetch(
        `/api/admin/cms/pages?page=1&pageSize=50&query=${encodeURIComponent("broker-dashboard")}`,
        { cache: "no-store" }
      );
      const listBody = await listRes.json();
      if (!listRes.ok) throw new Error(errorText(listBody));
      const match = (listBody.items as Array<{ id: string; slug: string }>).find(
        (item) => item.slug === "broker-dashboard"
      );

      if (!match) {
        setPageId(null);
        return;
      }

      const detailRes = await fetch(`/api/admin/cms/pages/${match.id}`, { cache: "no-store" });
      const detail = await detailRes.json();
      if (!detailRes.ok) throw new Error(errorText(detail));

      setPageId(detail.id);
      setVersion(detail.draftVersion ?? 1);
      setStatus(detail.status ?? "DRAFT");
      setPublishedVersion(detail.publishedVersion ?? null);
      setTitle(detail.title ?? "Broker & Agency Dashboard Configuration");
      setSummary(detail.summary ?? "");

      const sections = ((detail.sections ?? []) as Array<Record<string, unknown>>).map(
        (s, idx) => ({
          key: String(s.key ?? `section-${idx + 1}`),
          type: s.type,
          heading: (s.heading as string | null) ?? null,
          payload: s.payload,
          sortOrder: typeof s.sortOrder === "number" ? s.sortOrder : idx,
          isEnabled: s.isEnabled !== false,
          assetId: (s.assetId as string | null) ?? null,
        })
      ) as CmsPageInput["sections"];
      const cfgSection = sections.find(
        (s): s is BrokerConfigSection => s.type === "BROKER_DASHBOARD_CONFIG"
      );
      const faqSection = sections.find((s): s is FaqSection => s.type === "FAQ");

      if (cfgSection) {
        setConfig({
          ...DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
          ...cfgSection.payload,
        });
      }
      setFaqs(faqSection?.payload.items ?? []);
      setOtherSections(
        sections.filter((s) => s.type !== "BROKER_DASHBOARD_CONFIG" && s.type !== "FAQ")
      );
      await loadRevisions(detail.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load Broker Dashboard CMS record."
      );
    } finally {
      setLoading(false);
    }
  }, [loadRevisions]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const initializePage = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/cms/pages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: "broker-dashboard",
          title,
          summary,
          seoTitle: config.seoTitle,
          seoDescription: config.seoDescription,
          canonicalUrl: null,
          noIndex: true,
          sections: [
            {
              key: "broker-dashboard-config",
              type: "BROKER_DASHBOARD_CONFIG",
              heading: "Broker Dashboard Configuration",
              sortOrder: 0,
              isEnabled: true,
              assetId: null,
              payload: config,
            },
          ],
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(errorText(body));
      setNotice("Initialized Broker Dashboard CMS configuration.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Initialization failed.");
    } finally {
      setBusy(false);
    }
  };

  const saveAndMaybePublish = async (publishAfter: boolean) => {
    if (!pageId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const cleanedFaqs = faqs.filter((f) => f.question.trim() && f.answer.trim());
      const sections: CmsPageInput["sections"] = [
        {
          key: "broker-dashboard-config",
          type: "BROKER_DASHBOARD_CONFIG",
          heading: "Broker Dashboard Configuration",
          sortOrder: 0,
          isEnabled: true,
          assetId: null,
          payload: config,
        },
        ...(cleanedFaqs.length > 0
          ? [
              {
                key: "broker-dashboard-faq",
                type: "FAQ" as const,
                heading: "Broker & Agency FAQ",
                sortOrder: 1,
                isEnabled: true,
                assetId: null,
                payload: { items: cleanedFaqs },
              },
            ]
          : []),
        ...otherSections,
      ];

      const saveRes = await fetch(`/api/admin/cms/pages/${pageId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          expectedVersion: version,
          page: {
            slug: "broker-dashboard",
            title,
            summary,
            seoTitle: config.seoTitle,
            seoDescription: config.seoDescription,
            canonicalUrl: null,
            noIndex: true,
            sections,
          },
        }),
      });
      const saveBody = await saveRes.json();
      if (!saveRes.ok) throw new Error(errorText(saveBody));

      if (publishAfter) {
        const pubRes = await fetch(`/api/admin/cms/pages/${pageId}/publish`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expectedVersion: saveBody.draftVersion }),
        });
        const pubBody = await pubRes.json();
        if (!pubRes.ok) throw new Error(errorText(pubBody));
        setNotice(`Broker Dashboard CMS published at version ${pubBody.version}.`);
      } else {
        setNotice(`Broker Dashboard CMS draft saved at version ${saveBody.draftVersion}.`);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save CMS updates.");
    } finally {
      setBusy(false);
    }
  };

  const restoreRevision = async (revisionId: string, revisionNumber: number) => {
    if (!pageId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(
        `/api/admin/cms/pages/${pageId}/revisions/${revisionId}/restore`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expectedVersion: version }),
        }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(errorText(body));
      setNotice(`Restored revision #${revisionNumber} into current draft.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not restore revision.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Card className="border-border bg-surface p-8 text-center text-sm text-muted-foreground">
        Loading Broker &amp; Agency Dashboard CMS configuration...
      </Card>
    );
  }

  if (!pageId) {
    return (
      <Card className="border-border bg-surface p-6 shadow-subtle">
        <h3 className="font-display text-lg font-bold text-foreground">
          Initialize Broker Dashboard CMS Page
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          No CMS record exists for slug <code>broker-dashboard</code> yet. Create it to manage
          Broker &amp; Agency workspace headlines, visibility flags, and FAQs dynamically.
        </p>
        <Button type="button" className="mt-4" disabled={busy} onClick={() => void initializePage()}>
          Initialize Broker Dashboard CMS Record
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-subtle">
        <div className="flex flex-wrap items-center gap-2">
          <LayoutTemplate className="h-4 w-4 text-accent" />
          <span className="font-semibold text-foreground">broker-dashboard</span>
          <Badge variant={status === "PUBLISHED" ? "success" : "warning"}>{status}</Badge>
          <span className="text-xs text-muted-foreground">
            Draft v{version}
            {publishedVersion ? ` · Published v${publishedVersion}` : " · Not published"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <a href="/dashboard/broker" target="_blank" rel="noreferrer">
              <Eye className="h-3.5 w-3.5" />
              <span>Preview Portal</span>
            </a>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void saveAndMaybePublish(false)}
            className="gap-1.5"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Draft</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="default"
            disabled={busy}
            onClick={() => void saveAndMaybePublish(true)}
            className="gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Save &amp; Publish</span>
          </Button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Hero &amp; Section Copy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            <div>
              <label htmlFor="broker-dashboard-cms-editor-welcome-eyebrow" className="mb-1 block text-xs font-medium text-muted-foreground">
                Welcome Eyebrow
              </label>
              <Input id="broker-dashboard-cms-editor-welcome-eyebrow"
                value={config.welcomeEyebrow}
                onChange={(e) => setConfig((p) => ({ ...p, welcomeEyebrow: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="broker-dashboard-cms-editor-welcome-heading" className="mb-1 block text-xs font-medium text-muted-foreground">
                Welcome Heading
              </label>
              <Input id="broker-dashboard-cms-editor-welcome-heading"
                value={config.welcomeHeading}
                onChange={(e) => setConfig((p) => ({ ...p, welcomeHeading: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="broker-dashboard-cms-editor-welcome-subtitle" className="mb-1 block text-xs font-medium text-muted-foreground">
                Welcome Subtitle
              </label>
              <textarea id="broker-dashboard-cms-editor-welcome-subtitle"
                rows={2}
                value={config.welcomeSubtitle}
                onChange={(e) => setConfig((p) => ({ ...p, welcomeSubtitle: e.target.value }))}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="broker-dashboard-cms-editor-crm-section-heading" className="mb-1 block text-xs font-medium text-muted-foreground">
                  CRM Section Heading
                </label>
                <Input id="broker-dashboard-cms-editor-crm-section-heading"
                  value={config.crmHeading}
                  onChange={(e) => setConfig((p) => ({ ...p, crmHeading: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="broker-dashboard-cms-editor-analytics-section-heading" className="mb-1 block text-xs font-medium text-muted-foreground">
                  Analytics Section Heading
                </label>
                <Input id="broker-dashboard-cms-editor-analytics-section-heading"
                  value={config.analyticsHeading}
                  onChange={(e) => setConfig((p) => ({ ...p, analyticsHeading: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label htmlFor="broker-dashboard-cms-editor-invitation-guidance-copy" className="mb-1 block text-xs font-medium text-muted-foreground">
                Invitation Guidance Copy
              </label>
              <textarea id="broker-dashboard-cms-editor-invitation-guidance-copy"
                rows={2}
                value={config.invitationGuidance}
                onChange={(e) => setConfig((p) => ({ ...p, invitationGuidance: e.target.value }))}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="broker-dashboard-cms-editor-crm-empty-description" className="mb-1 block text-xs font-medium text-muted-foreground">
                CRM Empty Description
              </label>
              <textarea id="broker-dashboard-cms-editor-crm-empty-description"
                rows={2}
                value={config.crmEmptyDescription}
                onChange={(e) => setConfig((p) => ({ ...p, crmEmptyDescription: e.target.value }))}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">
              Module Visibility &amp; Verification Notice
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            <div className="space-y-2.5">
              {(
                [
                  ["showAnalyticsWidget", "Show Performance Analytics Chart & Summary Cards"],
                  ["showAssignedSection", "Show Assigned Agency Listings Overview Section"],
                  ["showAgencyActivity", "Show Agency Overview & Verification Panel"],
                  ["showCrmSection", "Show Leads & CRM Pipeline Foundation Card"],
                  ["showVerificationBanner", "Show Compliance Verification Banner"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <Checkbox
                    checked={Boolean(config[key])}
                    onCheckedChange={(v) =>
                      setConfig((prev) => ({ ...prev, [key]: Boolean(v) }))
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div>
              <label htmlFor="broker-dashboard-cms-editor-verification-notice-title" className="mb-1 block text-xs font-medium text-muted-foreground">
                Verification Notice Title
              </label>
              <Input id="broker-dashboard-cms-editor-verification-notice-title"
                value={config.verificationNoticeTitle}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, verificationNoticeTitle: e.target.value }))
                }
              />
            </div>
            <div>
              <label htmlFor="broker-dashboard-cms-editor-verification-notice-body" className="mb-1 block text-xs font-medium text-muted-foreground">
                Verification Notice Body
              </label>
              <textarea id="broker-dashboard-cms-editor-verification-notice-body"
                rows={2}
                value={config.verificationNoticeBody}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, verificationNoticeBody: e.target.value }))
                }
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="broker-dashboard-cms-editor-profile-compliance-guidance" className="mb-1 block text-xs font-medium text-muted-foreground">
                Profile Compliance Guidance
              </label>
              <textarea id="broker-dashboard-cms-editor-profile-compliance-guidance"
                rows={2}
                value={config.profileGuidance}
                onChange={(e) => setConfig((p) => ({ ...p, profileGuidance: e.target.value }))}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* FAQs */}
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
          <CardTitle className="font-display text-lg">Broker &amp; Agency Help FAQs</CardTitle>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add FAQ</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 p-5">
          {faqs.map((faq, idx) => (
            <div key={idx} className="space-y-2 rounded-xl border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <Input
                  value={faq.question}
                  placeholder="Question"
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, question: e.target.value } : item
                      )
                    )
                  }
                />
                <Button
                  aria-label="Remove"
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                placeholder="Answer"
                onChange={(e) =>
                  setFaqs((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, answer: e.target.value } : item
                    )
                  )
                }
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Revisions */}
      {revisions.length > 0 ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-base">
              <History className="h-4 w-4 text-accent" />
              <span>Revision History</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-5">
            {revisions.slice(0, 8).map((rev) => (
              <div
                key={rev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 p-2.5 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold">v{rev.revisionNumber}</span>
                  <span className="ml-2 text-muted-foreground">{rev.event}</span>
                  <span className="ml-2 text-muted-foreground">
                    · {new Date(rev.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => void restoreRevision(rev.id, rev.revisionNumber)}
                  className="gap-1 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restore Draft</span>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
