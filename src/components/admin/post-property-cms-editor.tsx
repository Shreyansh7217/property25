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
import { Input } from "@/components/ui/input";
import type { CmsPageInput, CmsSectionInput } from "@/validations/cms";
import {
  DEFAULT_POST_PROPERTY_CMS_CONFIG,
  type PostPropertyConfigPayload,
} from "@/validations/property-posting";
import { formatCodeWords } from "@/lib/property/listing-words";

type PostPropertyConfigSection = Extract<
  CmsSectionInput,
  { type: "POST_PROPERTY_CONFIG" }
>;
type FaqSection = Extract<CmsSectionInput, { type: "FAQ" }>;

interface CmsRevisionRow {
  id: string;
  revisionNumber: number;
  event: string;
  createdAt: string;
}

const STEP_LABELS: Array<{
  key: keyof PostPropertyConfigPayload["stepGuidance"];
  label: string;
}> = [
  { key: "purpose", label: "Step 1 — Purpose" },
  { key: "categoryType", label: "Step 2 — Category & Subtype" },
  { key: "location", label: "Step 3 — Location" },
  { key: "specifications", label: "Step 4 — Specifications" },
  { key: "pricing", label: "Step 5 — Pricing" },
  { key: "amenities", label: "Step 6 — Amenities" },
  { key: "media", label: "Step 7 — Media Uploads" },
  { key: "descriptionAdvertiser", label: "Step 8 — Description & Advertiser" },
  { key: "reviewSubmit", label: "Step 9 — Review & Submit" },
];

const HINT_KEYS = [
  "APARTMENT",
  "VILLA",
  "RESIDENTIAL_PLOT",
  "PG_ACCOMMODATION",
  "COMMERCIAL_OFFICE",
  "WAREHOUSE",
] as const;

function errorText(body: { message?: string; error?: string }) {
  return body.message ?? body.error ?? "The request failed.";
}

export function PostPropertyCmsEditor() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(1);
  const [status, setStatus] = React.useState("DRAFT");
  const [publishedVersion, setPublishedVersion] = React.useState<number | null>(null);
  const [title, setTitle] = React.useState("Post Property Experience Configuration");
  const [summary, setSummary] = React.useState(
    "Manages wizard step guidance, subtype hints, upload instructions, CTA labels, and FAQs on /post-property."
  );
  const [config, setConfig] = React.useState<PostPropertyConfigPayload>(
    DEFAULT_POST_PROPERTY_CMS_CONFIG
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
        `/api/admin/cms/pages?page=1&pageSize=50&query=${encodeURIComponent("post-property-guide")}`,
        { cache: "no-store" }
      );
      const listBody = await listRes.json();
      if (!listRes.ok) throw new Error(errorText(listBody));
      const match = (listBody.items as Array<{ id: string; slug: string }>).find(
        (item) => item.slug === "post-property-guide"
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
        (s): s is PostPropertyConfigSection => s.type === "POST_PROPERTY_CONFIG"
      );
      const faqSection = sections.find((s): s is FaqSection => s.type === "FAQ");

      if (cfgSection) {
        setConfig({
          ...DEFAULT_POST_PROPERTY_CMS_CONFIG,
          ...cfgSection.payload,
          stepGuidance: {
            ...DEFAULT_POST_PROPERTY_CMS_CONFIG.stepGuidance,
            ...cfgSection.payload.stepGuidance,
          },
          propertyTypeHints: {
            ...DEFAULT_POST_PROPERTY_CMS_CONFIG.propertyTypeHints,
            ...cfgSection.payload.propertyTypeHints,
          },
        });
      }
      setFaqs(faqSection?.payload.items ?? []);
      setOtherSections(
        sections.filter(
          (s) => s.type !== "POST_PROPERTY_CONFIG" && s.type !== "FAQ"
        )
      );
      await loadRevisions(detail.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load Post Property CMS configuration."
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
          slug: "post-property-guide",
          title,
          summary,
          seoTitle: config.seoTitle,
          seoDescription: config.seoDescription,
          canonicalUrl: null,
          noIndex: false,
          sections: [
            {
              key: "post-property-config",
              type: "POST_PROPERTY_CONFIG",
              heading: "Post Property Configuration",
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
      setNotice("Initialized Post Property CMS record.");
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
          key: "post-property-config",
          type: "POST_PROPERTY_CONFIG",
          heading: "Post Property Configuration",
          sortOrder: 0,
          isEnabled: true,
          assetId: null,
          payload: config,
        },
        ...(cleanedFaqs.length > 0
          ? [
              {
                key: "post-property-faq",
                type: "FAQ" as const,
                heading: "Property Posting FAQs",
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
            slug: "post-property-guide",
            title,
            summary,
            seoTitle: config.seoTitle,
            seoDescription: config.seoDescription,
            canonicalUrl: null,
            noIndex: false,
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
        setNotice(`Post Property CMS published at version ${pubBody.version}.`);
      } else {
        setNotice(`Post Property CMS draft saved at version ${saveBody.draftVersion}.`);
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
      setNotice(`Restored revision #${revisionNumber} to draft.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="p-8 text-sm text-muted-foreground">Loading Post Property CMS…</p>;
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
              <LayoutTemplate className="h-5 w-5 text-accent" />
              <span>Post Property Wizard CMS (/post-property)</span>
              <Badge variant={status === "PUBLISHED" ? "success" : "secondary"}>
                {status}
              </Badge>
              {publishedVersion ? (
                <Badge variant="outline" className="font-mono text-[11px]">
                  Published v{publishedVersion} · Draft v{version}
                </Badge>
              ) : null}
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage editorial hero copy, step-by-step wizard guidance, per-subtype hints, upload policy text, completion messaging, SEO, and FAQs.
            </p>
          </div>

          {!pageId ? (
            <Button type="button" variant="accent" size="sm" disabled={busy} onClick={() => void initializePage()} className="gap-1.5">
              <Plus className="h-4 w-4" />
              <span>Initialize Post Property CMS</span>
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild type="button" variant="ghost" size="sm" className="gap-1.5">
                <a href="/post-property" target="_blank" rel="noreferrer">
                  <Eye className="h-4 w-4" />
                  <span>Open /post-property</span>
                </a>
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void saveAndMaybePublish(false)} className="gap-1.5">
                <Save className="h-4 w-4" />
                <span>Save Draft</span>
              </Button>
              <Button type="button" variant="default" size="sm" disabled={busy} onClick={() => void saveAndMaybePublish(true)} className="gap-1.5">
                <Send className="h-4 w-4" />
                <span>Save &amp; Publish</span>
              </Button>
            </div>
          )}
        </CardHeader>
      </Card>

      {pageId ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Hero, Completion &amp; SEO Copy
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label htmlFor="post-property-cms-editor-hero-eyebrow" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Hero Eyebrow
                  </label>
                  <Input id="post-property-cms-editor-hero-eyebrow"
                    value={config.pageEyebrow}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, pageEyebrow: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label htmlFor="post-property-cms-editor-page-main-heading" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Page Main Heading
                  </label>
                  <Input id="post-property-cms-editor-page-main-heading"
                    value={config.pageTitle}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, pageTitle: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label htmlFor="post-property-cms-editor-hero-subtitle" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Hero Subtitle
                  </label>
                  <textarea id="post-property-cms-editor-hero-subtitle"
                    rows={2}
                    value={config.pageSubtitle}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, pageSubtitle: e.target.value }))
                    }
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="post-property-cms-editor-upload-guidance-body" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Upload Guidance Body
                  </label>
                  <textarea id="post-property-cms-editor-upload-guidance-body"
                    rows={2}
                    value={config.uploadGuidanceBody}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, uploadGuidanceBody: e.target.value }))
                    }
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="post-property-cms-editor-submit-button-copy" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Submit Button Copy
                    </label>
                    <Input id="post-property-cms-editor-submit-button-copy"
                      value={config.ctaButtonLabel}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, ctaButtonLabel: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="post-property-cms-editor-seo-title" className="mb-1 block text-xs font-medium text-muted-foreground">
                      SEO Title
                    </label>
                    <Input id="post-property-cms-editor-seo-title"
                      value={config.seoTitle}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, seoTitle: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Subtype Explanatory Hints
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {HINT_KEYS.map((hintKey) => (
                  <div key={hintKey}>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      {formatCodeWords(hintKey)}
                    </label>
                    <textarea
                      rows={2}
                      value={config.propertyTypeHints[hintKey] ?? ""}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          propertyTypeHints: {
                            ...prev.propertyTypeHints,
                            [hintKey]: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  9-Step Wizard Guidance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {STEP_LABELS.map((step) => {
                  const current = config.stepGuidance[step.key] ?? {
                    title: "",
                    subtitle: "",
                    helperTip: "",
                  };
                  return (
                    <div
                      key={step.key}
                      className="space-y-2 rounded-lg border border-border bg-surface-muted/25 p-3"
                    >
                      <p className="text-xs font-semibold text-foreground">{step.label}</p>
                      <Input
                        value={current.title}
                        placeholder="Step heading"
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            stepGuidance: {
                              ...prev.stepGuidance,
                              [step.key]: { ...current, title: e.target.value },
                            },
                          }))
                        }
                      />
                      <Input
                        value={current.subtitle}
                        placeholder="Step description"
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            stepGuidance: {
                              ...prev.stepGuidance,
                              [step.key]: { ...current, subtitle: e.target.value },
                            },
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">
                  Posting FAQs ({faqs.length})
                </CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add FAQ</span>
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div key={idx} className="space-y-2 rounded-lg border border-border p-3">
                    <div className="flex gap-2">
                      <Input
                        value={faq.question}
                        placeholder="Question"
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx ? { ...row, question: e.target.value } : row
                            )
                          )
                        }
                      />
                      <Button
                        aria-label="Remove"
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setFaqs((prev) => prev.filter((_, rIdx) => rIdx !== idx))
                        }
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
                          prev.map((row, rIdx) =>
                            rIdx === idx ? { ...row, answer: e.target.value } : row
                          )
                        )
                      }
                      className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {revisions.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <History className="h-4 w-4 text-accent" />
                    <span>CMS Revision History</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border text-xs">
                  {revisions.slice(0, 6).map((rev) => (
                    <div key={rev.id} className="flex items-center justify-between py-2">
                      <span>
                        v{rev.revisionNumber} · {rev.event}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void restoreRevision(rev.id, rev.revisionNumber)}
                        className="h-7 gap-1 px-2 text-xs"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Restore</span>
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
