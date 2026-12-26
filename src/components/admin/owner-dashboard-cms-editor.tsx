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
import type { CmsPageInput, CmsSectionInput } from "@/validations/cms";
import {
  DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
  type OwnerDashboardConfigPayload,
} from "@/validations/owner-dashboard";

type OwnerDashboardConfigSection = Extract<
  CmsSectionInput,
  { type: "OWNER_DASHBOARD_CONFIG" }
>;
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

export function OwnerDashboardCmsEditor() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(1);
  const [status, setStatus] = React.useState("DRAFT");
  const [publishedVersion, setPublishedVersion] = React.useState<number | null>(null);
  const [title, setTitle] = React.useState("Owner & Landlord Dashboard Configuration");
  const [summary, setSummary] = React.useState(
    "Manages Owner Dashboard banner messaging, onboarding guidance, visibility toggles, quick actions, owner tips, and FAQs."
  );
  const [config, setConfig] = React.useState<OwnerDashboardConfigPayload>(
    DEFAULT_OWNER_DASHBOARD_CMS_CONFIG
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
      const res = await fetch(`/api/admin/cms/pages/${id}/revisions`, {
        cache: "no-store",
      });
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
        `/api/admin/cms/pages?page=1&pageSize=50&query=${encodeURIComponent("owner-dashboard")}`,
        { cache: "no-store" }
      );
      const listBody = await listRes.json();
      if (!listRes.ok) throw new Error(errorText(listBody));
      const match = (listBody.items as Array<{ id: string; slug: string }>).find(
        (item) => item.slug === "owner-dashboard"
      );

      if (!match) {
        setPageId(null);
        return;
      }

      const detailRes = await fetch(`/api/admin/cms/pages/${match.id}`, {
        cache: "no-store",
      });
      const detail = await detailRes.json();
      if (!detailRes.ok) throw new Error(errorText(detail));

      setPageId(detail.id);
      setVersion(detail.draftVersion);
      setStatus(detail.status);
      setPublishedVersion(detail.publishedVersion);
      setTitle(detail.title);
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
        (s): s is OwnerDashboardConfigSection => s.type === "OWNER_DASHBOARD_CONFIG"
      );
      const faqSection = sections.find((s): s is FaqSection => s.type === "FAQ");

      if (cfgSection) {
        setConfig({
          ...DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
          ...cfgSection.payload,
        });
      }
      setFaqs(faqSection?.payload.items ?? []);
      setOtherSections(
        sections.filter(
          (s) => s.type !== "OWNER_DASHBOARD_CONFIG" && s.type !== "FAQ"
        )
      );
      await loadRevisions(detail.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load Owner Dashboard CMS configuration."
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
          slug: "owner-dashboard",
          title,
          summary,
          seoTitle: config.seoTitle,
          seoDescription: config.seoDescription,
          canonicalUrl: null,
          noIndex: true,
          sections: [
            {
              key: "owner-dashboard-config",
              type: "OWNER_DASHBOARD_CONFIG",
              heading: "Owner Dashboard Configuration",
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
      setNotice("Initialized Owner Dashboard CMS record.");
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
          key: "owner-dashboard-config",
          type: "OWNER_DASHBOARD_CONFIG",
          heading: "Owner Dashboard Configuration",
          sortOrder: 0,
          isEnabled: true,
          assetId: null,
          payload: config,
        },
        ...(cleanedFaqs.length > 0
          ? [
              {
                key: "owner-dashboard-faq",
                type: "FAQ" as const,
                heading: "Owner Dashboard Help & Policy",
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
            slug: "owner-dashboard",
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
        setNotice(`Owner Dashboard CMS published at version ${pubBody.version}.`);
      } else {
        setNotice(`Owner Dashboard CMS draft saved at version ${saveBody.draftVersion}.`);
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
      setNotice(`Restored revision #${revisionNumber} into draft.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="p-8 text-sm text-muted-foreground">Loading Owner Dashboard CMS…</p>;
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      <Card className="border-border bg-surface shadow-subtle">
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={status === "PUBLISHED" ? "success" : "secondary"}>{status}</Badge>
              <span className="text-xs text-muted-foreground">
                Draft v{version} {publishedVersion ? `· Live v${publishedVersion}` : ""}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-foreground">
              Owner Dashboard Editorial &amp; Modules
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {!pageId ? (
              <Button type="button" onClick={() => void initializePage()} disabled={busy}>
                Initialize Owner Dashboard CMS
              </Button>
            ) : (
              <>
                <Button asChild size="sm" variant="outline" className="gap-1.5">
                  <a href="/dashboard/owner" target="_blank" rel="noreferrer">
                    <Eye className="h-4 w-4" /> Preview Live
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
                  <Save className="h-4 w-4" /> Save Draft
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  disabled={busy}
                  onClick={() => void saveAndMaybePublish(true)}
                  className="gap-1.5"
                >
                  <Send className="h-4 w-4" /> Publish Live
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {pageId ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <LayoutTemplate className="h-4 w-4 text-accent" />
                  <span>Welcome Banner &amp; Onboarding Content</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="owner-dashboard-cms-editor-welcome-eyebrow" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Welcome Eyebrow
                    </label>
                    <Input id="owner-dashboard-cms-editor-welcome-eyebrow"
                      value={config.welcomeEyebrow}
                      onChange={(e) => setConfig((c) => ({ ...c, welcomeEyebrow: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-dashboard-cms-editor-welcome-heading" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Welcome Heading
                    </label>
                    <Input id="owner-dashboard-cms-editor-welcome-heading"
                      value={config.welcomeHeading}
                      onChange={(e) => setConfig((c) => ({ ...c, welcomeHeading: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="owner-dashboard-cms-editor-welcome-subtitle" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Welcome Subtitle
                  </label>
                  <textarea id="owner-dashboard-cms-editor-welcome-subtitle"
                    rows={2}
                    value={config.welcomeSubtitle}
                    onChange={(e) => setConfig((c) => ({ ...c, welcomeSubtitle: e.target.value }))}
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="owner-dashboard-cms-editor-empty-state-onboarding-heading" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Empty-State Onboarding Heading
                    </label>
                    <Input id="owner-dashboard-cms-editor-empty-state-onboarding-heading"
                      value={config.onboardingTitle}
                      onChange={(e) => setConfig((c) => ({ ...c, onboardingTitle: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-dashboard-cms-editor-empty-state-cta-button" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Empty-State CTA Button
                    </label>
                    <Input id="owner-dashboard-cms-editor-empty-state-cta-button"
                      value={config.onboardingCtaLabel}
                      onChange={(e) => setConfig((c) => ({ ...c, onboardingCtaLabel: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="owner-dashboard-cms-editor-empty-state-onboarding-copy" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Empty-State Onboarding Copy
                  </label>
                  <textarea id="owner-dashboard-cms-editor-empty-state-onboarding-copy"
                    rows={2}
                    value={config.onboardingDescription}
                    onChange={(e) => setConfig((c) => ({ ...c, onboardingDescription: e.target.value }))}
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="owner-dashboard-cms-editor-analytics-disclaimer" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Analytics Disclaimer
                    </label>
                    <textarea id="owner-dashboard-cms-editor-analytics-disclaimer"
                      rows={2}
                      value={config.analyticsDisclaimer}
                      onChange={(e) => setConfig((c) => ({ ...c, analyticsDisclaimer: e.target.value }))}
                      className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-dashboard-cms-editor-enquiries-feature-notice" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Enquiries Feature Notice
                    </label>
                    <textarea id="owner-dashboard-cms-editor-enquiries-feature-notice"
                      rows={2}
                      value={config.enquiryFeatureNotice}
                      onChange={(e) => setConfig((c) => ({ ...c, enquiryFeatureNotice: e.target.value }))}
                      className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Module Visibility Switches</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ["showAnalyticsCards", "Show Summary Stat Cards"],
                    ["showPerformanceWidget", "Show 30-Day Performance Widget"],
                    ["showEnquiryPreview", "Show Recent Enquiries Preview"],
                    ["showPendingActions", "Show Pending Moderation Actions"],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border p-3 text-xs">
                    <Checkbox
                      checked={config[field]}
                      onCheckedChange={(v) => setConfig((c) => ({ ...c, [field]: Boolean(v) }))}
                    />
                    <span className="font-medium text-foreground">{label}</span>
                  </label>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base font-semibold">Owner Tips &amp; Guidance</CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      ownerTips: [
                        ...c.ownerTips,
                        { id: `tip-${Date.now()}`, title: "New Tip", body: "Add helpful guidance for owners." },
                      ],
                    }))
                  }
                  className="gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Tip
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {config.ownerTips.map((tip, idx) => (
                  <div key={tip.id} className="space-y-2 rounded-lg border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        value={tip.title}
                        onChange={(e) => {
                          const next = [...config.ownerTips];
                          next[idx] = { ...tip, title: e.target.value };
                          setConfig((c) => ({ ...c, ownerTips: next }));
                        }}
                      />
                      <Button
                        aria-label="Remove"
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setConfig((c) => ({
                            ...c,
                            ownerTips: c.ownerTips.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                    <textarea
                      rows={2}
                      value={tip.body}
                      onChange={(e) => {
                        const next = [...config.ownerTips];
                        next[idx] = { ...tip, body: e.target.value };
                        setConfig((c) => ({ ...c, ownerTips: next }));
                      }}
                      className="w-full rounded-md border border-border bg-surface px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base font-semibold">Owner FAQ Section</CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}
                  className="gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add FAQ
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {faqs.map((item, idx) => (
                  <div key={idx} className="space-y-2 rounded-lg border border-border p-3">
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Question"
                        value={item.question}
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, question: e.target.value } : row))
                          )
                        }
                      />
                      <Button
                        aria-label="Remove"
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Answer"
                      value={item.answer}
                      onChange={(e) =>
                        setFaqs((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, answer: e.target.value } : row))
                        )
                      }
                      className="w-full rounded-md border border-border bg-surface px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <History className="h-4 w-4 text-accent" />
                  <span>Revision History</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {revisions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No revisions recorded yet.</p>
                ) : (
                  revisions.slice(0, 12).map((rev) => (
                    <div
                      key={rev.id}
                      className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-foreground">
                          v{rev.revisionNumber} · {rev.event}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
                            new Date(rev.createdAt)
                          )}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => void restoreRevision(rev.id, rev.revisionNumber)}
                        className="gap-1 text-xs"
                      >
                        <RotateCcw className="h-3 w-3" /> Restore
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
