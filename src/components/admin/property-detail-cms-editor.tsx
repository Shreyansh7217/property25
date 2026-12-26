"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CmsPageInput, CmsSectionInput } from "@/validations/cms";
import {
  DEFAULT_PROPERTY_DETAIL_CMS_CONFIG,
  type PropertyDetailConfigPayload,
} from "@/validations/property-detail";

type PropertyDetailConfigSection = Extract<
  CmsSectionInput,
  { type: "PROPERTY_DETAIL_CONFIG" }
>;
type FaqSection = Extract<CmsSectionInput, { type: "FAQ" }>;

interface CmsRevisionRow {
  id: string;
  revisionNumber: number;
  event: string;
  createdAt: string;
  actorEmail?: string | null;
}

const SECTION_LABELS: Record<
  PropertyDetailConfigPayload["sectionOrder"][number],
  string
> = {
  overview: "Property Overview",
  pricing: "Price & Area Breakdown",
  specifications: "Detailed Specifications",
  amenities: "Amenities & Features",
  floorPlans: "Floor Plans & Layouts",
  location: "Location & Coordinates",
  related: "Similar Properties Nearby",
};

const VISIBILITY_FIELDS: Array<{
  key: keyof PropertyDetailConfigPayload["visibility"];
  label: string;
}> = [
  { key: "showGallery", label: "Media Gallery & Lightbox" },
  { key: "showHighlights", label: "Key Highlights Grid" },
  { key: "showOverview", label: "Property Overview" },
  { key: "showPriceAreaBreakdown", label: "Price & Area Breakdown" },
  { key: "showDynamicSpecifications", label: "Dynamic Specifications" },
  { key: "showAmenities", label: "Amenities Grid" },
  { key: "showFloorPlans", label: "Floor Plans Section" },
  { key: "showLocationMap", label: "Location & Coordinates Section" },
  { key: "showAdvertiserCard", label: "Advertiser Sticky Card & CTA" },
  { key: "showRelatedProperties", label: "Similar Properties Nearby" },
  { key: "showFaqs", label: "CMS Buyer FAQs" },
  { key: "showComplianceDisclaimer", label: "Compliance & Legal Disclaimer" },
];

function errorText(body: { message?: string; error?: string }) {
  return body.message ?? body.error ?? "The request failed.";
}

export function PropertyDetailCmsEditor() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(1);
  const [status, setStatus] = React.useState<string>("DRAFT");
  const [publishedVersion, setPublishedVersion] = React.useState<number | null>(null);
  const [title, setTitle] = React.useState("Property Details Experience Configuration");
  const [summary, setSummary] = React.useState(
    "Controls section visibility, ordering, gallery behavior, CTA labels, compliance text, SEO templates, and FAQs on /property/[slug]."
  );
  const [seoTitle, setSeoTitle] = React.useState("");
  const [seoDescription, setSeoDescription] = React.useState("");
  const [config, setConfig] = React.useState<PropertyDetailConfigPayload>(
    DEFAULT_PROPERTY_DETAIL_CMS_CONFIG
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
      if (Array.isArray(body.items)) {
        setRevisions(body.items);
      } else if (Array.isArray(body)) {
        setRevisions(body);
      }
    } catch {
      // Optional revisions fetch
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const listRes = await fetch(
        `/api/admin/cms/pages?page=1&pageSize=50&query=${encodeURIComponent("property-details")}`,
        { cache: "no-store" }
      );
      const listBody = await listRes.json();
      if (!listRes.ok) throw new Error(errorText(listBody));
      const match = (listBody.items as Array<{ id: string; slug: string }>).find(
        (item) => item.slug === "property-details"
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
      setSeoTitle(detail.seoTitle ?? "");
      setSeoDescription(detail.seoDescription ?? "");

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
        (s): s is PropertyDetailConfigSection => s.type === "PROPERTY_DETAIL_CONFIG"
      );
      const faqSection = sections.find((s): s is FaqSection => s.type === "FAQ");

      if (cfgSection) {
        setConfig({
          ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG,
          ...cfgSection.payload,
          visibility: {
            ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.visibility,
            ...cfgSection.payload.visibility,
          },
          headings: {
            ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.headings,
            ...cfgSection.payload.headings,
          },
          labels: {
            ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.labels,
            ...cfgSection.payload.labels,
          },
          mediaPolicy: {
            ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.mediaPolicy,
            ...cfgSection.payload.mediaPolicy,
          },
          relatedConfig: {
            ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.relatedConfig,
            ...cfgSection.payload.relatedConfig,
          },
        });
      }
      setFaqs(faqSection?.payload.items ?? []);
      setOtherSections(
        sections.filter(
          (s) => s.type !== "PROPERTY_DETAIL_CONFIG" && s.type !== "FAQ"
        )
      );
      await loadRevisions(detail.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load Property Details CMS configuration."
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
          slug: "property-details",
          title,
          summary,
          seoTitle,
          seoDescription,
          canonicalUrl: null,
          noIndex: false,
          sections: [
            {
              key: "property-detail-config",
              type: "PROPERTY_DETAIL_CONFIG",
              heading: "Property Detail Layout & Copy",
              sortOrder: 0,
              isEnabled: true,
              assetId: null,
              payload: config,
            },
            ...(faqs.length > 0
              ? [
                  {
                    key: "property-detail-faq",
                    type: "FAQ",
                    heading: "Property Detail FAQs",
                    sortOrder: 1,
                    isEnabled: true,
                    assetId: null,
                    payload: { items: faqs },
                  },
                ]
              : []),
          ],
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(errorText(body));
      setNotice("Initialized Property Details CMS record.");
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not initialize CMS page."
      );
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
          key: "property-detail-config",
          type: "PROPERTY_DETAIL_CONFIG",
          heading: "Property Detail Layout & Copy",
          sortOrder: 0,
          isEnabled: true,
          assetId: null,
          payload: config,
        },
        ...(cleanedFaqs.length > 0
          ? [
              {
                key: "property-detail-faq",
                type: "FAQ" as const,
                heading: "Property Detail FAQs",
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
            slug: "property-details",
            title,
            summary,
            seoTitle: seoTitle || null,
            seoDescription: seoDescription || null,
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
        setNotice(`Property Details CMS published at version ${pubBody.version}.`);
      } else {
        setNotice(`Property Details CMS draft saved at version ${saveBody.draftVersion}.`);
      }
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save Property Details CMS."
      );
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
      setNotice(`Restored revision #${revisionNumber} as current draft.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore revision failed.");
    } finally {
      setBusy(false);
    }
  };

  const moveSectionOrder = (idx: number, direction: -1 | 1) => {
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= config.sectionOrder.length) return;
    setConfig((prev) => {
      const copy = [...prev.sectionOrder];
      const [item] = copy.splice(idx, 1);
      if (item) copy.splice(nextIdx, 0, item);
      return { ...prev, sectionOrder: copy };
    });
  };

  if (loading) {
    return (
      <p className="p-8 text-sm text-muted-foreground">
        Loading Property Details CMS…
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Header Toolbar */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
              <LayoutTemplate className="h-5 w-5 text-accent" />
              <span>Property Details CMS (/property/[slug])</span>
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
              Manage detail layout variant, section order/visibility, headings, CTA labels, compliance text, FAQs, revisions, and SEO templates.
            </p>
          </div>

          {!pageId ? (
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={busy}
              onClick={() => void initializePage()}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Initialize Property Details CMS</span>
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild type="button" variant="ghost" size="sm" className="gap-1.5">
                <a
                  href="/property/demo/sample-apartment-gurugram-design-preview"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Eye className="h-4 w-4" />
                  <span>Preview Detail Template</span>
                </a>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void saveAndMaybePublish(false)}
                className="gap-1.5"
              >
                <Save className="h-4 w-4" />
                <span>Save Draft</span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={busy}
                onClick={() => void saveAndMaybePublish(true)}
                className="gap-1.5"
              >
                <Send className="h-4 w-4" />
                <span>Save &amp; Publish</span>
              </Button>
            </div>
          )}
        </CardHeader>
      </Card>

      {pageId ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Layout, Visibility, Section Ordering */}
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Layout Variant &amp; Media Policy
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Hero &amp; Gallery Placement
                  </label>
                  <Select
                    value={config.layoutVariant}
                    onValueChange={(value) =>
                      setConfig((prev) => ({
                        ...prev,
                        layoutVariant: value as PropertyDetailConfigPayload["layoutVariant"],
                      }))
                    }
                  >
                    <SelectTrigger aria-label="Hero and Gallery Placement">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gallery-top">Gallery Showcase Top (Default)</SelectItem>
                      <SelectItem value="classic">Hero Title Top, Gallery Below</SelectItem>
                      <SelectItem value="split-hero">Balanced Showcase View</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="property-detail-cms-editor-max-initial-gallery-thumbs" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Max Initial Gallery Thumbs
                    </label>
                    <Input id="property-detail-cms-editor-max-initial-gallery-thumbs"
                      type="number"
                      min={2}
                      max={12}
                      value={config.mediaPolicy.maxInitialGalleryThumbs}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          mediaPolicy: {
                            ...prev.mediaPolicy,
                            maxInitialGalleryThumbs: Math.max(
                              2,
                              Math.min(12, Number(e.target.value) || 5)
                            ),
                          },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="property-detail-cms-editor-max-related-cards" className="mb-1 block text-xs font-medium text-muted-foreground">
                      Max Related Cards
                    </label>
                    <Input id="property-detail-cms-editor-max-related-cards"
                      type="number"
                      min={2}
                      max={8}
                      value={config.relatedConfig.maxCards}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          relatedConfig: {
                            ...prev.relatedConfig,
                            maxCards: Math.max(
                              2,
                              Math.min(8, Number(e.target.value) || 4)
                            ),
                          },
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <Checkbox
                      checked={config.mediaPolicy.enableLightbox}
                      onCheckedChange={(v) =>
                        setConfig((prev) => ({
                          ...prev,
                          mediaPolicy: { ...prev.mediaPolicy, enableLightbox: Boolean(v) },
                        }))
                      }
                    />
                    <span>Enable Full-Screen Lightbox Viewer</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <Checkbox
                      checked={config.mediaPolicy.enableCategoryTabs}
                      onCheckedChange={(v) =>
                        setConfig((prev) => ({
                          ...prev,
                          mediaPolicy: {
                            ...prev.mediaPolicy,
                            enableCategoryTabs: Boolean(v),
                          },
                        }))
                      }
                    />
                    <span>Enable Gallery Category Filter Chips</span>
                  </label>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Section Ordering &amp; Visibility
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Main Column Sequence
                  </p>
                  {config.sectionOrder.map((key, idx) => (
                    <div
                      key={key}
                      className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/35 px-3 py-2 text-xs font-medium"
                    >
                      <span>
                        {idx + 1}. {SECTION_LABELS[key] ?? key}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={idx === 0}
                          onClick={() => moveSectionOrder(idx, -1)}
                          aria-label={`Move ${key} up`}
                          className="h-7 w-7 p-0"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={idx === config.sectionOrder.length - 1}
                          onClick={() => moveSectionOrder(idx, 1)}
                          aria-label={`Move ${key} down`}
                          className="h-7 w-7 p-0"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Visible Sections
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                    {VISIBILITY_FIELDS.map((field) => (
                      <label
                        key={field.key}
                        className="flex cursor-pointer items-center gap-2 text-xs"
                      >
                        <Checkbox
                          checked={config.visibility[field.key]}
                          onCheckedChange={(v) =>
                            setConfig((prev) => ({
                              ...prev,
                              visibility: {
                                ...prev.visibility,
                                [field.key]: Boolean(v),
                              },
                            }))
                          }
                        />
                        <span>{field.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Headings, Labels, Compliance, SEO, FAQs & Revisions */}
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Headings &amp; Action Copy
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    ["highlightsHeading", "Highlights Heading"],
                    ["overviewHeading", "Overview Heading"],
                    ["priceBreakdownHeading", "Price & Area Heading"],
                    ["specificationsHeading", "Specifications Heading"],
                    ["amenitiesHeading", "Amenities Heading"],
                    ["floorPlansHeading", "Floor Plans Heading"],
                    ["locationHeading", "Location Heading"],
                    ["advertiserCardTitle", "Advertiser Card Title"],
                    ["relatedHeading", "Similar Properties Heading"],
                  ] as const
                ).map(([fieldKey, label]) => (
                  <div key={fieldKey}>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      {label}
                    </label>
                    <Input
                      value={config.headings[fieldKey] ?? ""}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          headings: { ...prev.headings, [fieldKey]: e.target.value },
                        }))
                      }
                    />
                  </div>
                ))}

                <div>
                  <label htmlFor="property-detail-cms-editor-verified-badge-copy" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Verified Badge Copy
                  </label>
                  <Input id="property-detail-cms-editor-verified-badge-copy"
                    value={config.labels.verifiedBadgeText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        labels: { ...prev.labels, verifiedBadgeText: e.target.value },
                      }))
                    }
                  />
                </div>

                <div>
                  <label htmlFor="property-detail-cms-editor-primary-contact-cta" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Primary Contact CTA
                  </label>
                  <Input id="property-detail-cms-editor-primary-contact-cta"
                    value={config.labels.contactCtaLabel}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        labels: { ...prev.labels, contactCtaLabel: e.target.value },
                      }))
                    }
                  />
                </div>

                <div>
                  <label htmlFor="property-detail-cms-editor-site-visit-cta" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Site Visit CTA
                  </label>
                  <Input id="property-detail-cms-editor-site-visit-cta"
                    value={config.labels.siteVisitCtaLabel}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        labels: { ...prev.labels, siteVisitCtaLabel: e.target.value },
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  SEO Templates &amp; Regulatory Notices
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label htmlFor="property-detail-cms-editor-seo-title-template-tokens" className="mb-1 block text-xs font-medium text-muted-foreground">
                    SEO Title Template (tokens: {"{title}"}, {"{locality}"}, {"{city}"}, {"{price}"})
                  </label>
                  <Input id="property-detail-cms-editor-seo-title-template-tokens"
                    value={config.seoTitleTemplate}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, seoTitleTemplate: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label htmlFor="property-detail-cms-editor-seo-description-template" className="mb-1 block text-xs font-medium text-muted-foreground">
                    SEO Description Template
                  </label>
                  <textarea id="property-detail-cms-editor-seo-description-template"
                    rows={2}
                    value={config.seoDescriptionTemplate}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        seoDescriptionTemplate: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label htmlFor="property-detail-cms-editor-enquiry-readiness-notice-prompt-13-boundary" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Enquiry Readiness Notice (Prompt 13 Boundary)
                  </label>
                  <textarea id="property-detail-cms-editor-enquiry-readiness-notice-prompt-13-boundary"
                    rows={2}
                    value={config.labels.enquiryPhaseNotice}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        labels: {
                          ...prev.labels,
                          enquiryPhaseNotice: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label htmlFor="property-detail-cms-editor-location-and-map-readiness-notice-prompt-14" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Location &amp; Map Readiness Notice (Prompt 14 Boundary)
                  </label>
                  <textarea id="property-detail-cms-editor-location-and-map-readiness-notice-prompt-14"
                    rows={2}
                    value={config.labels.locationMapNotice}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        labels: {
                          ...prev.labels,
                          locationMapNotice: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label htmlFor="property-detail-cms-editor-regulatory-compliance-disclaimer" className="mb-1 block text-xs font-medium text-muted-foreground">
                    Regulatory Compliance Disclaimer
                  </label>
                  <textarea id="property-detail-cms-editor-regulatory-compliance-disclaimer"
                    rows={3}
                    value={config.complianceDisclaimer}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        complianceDisclaimer: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Buyer FAQs Editor */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">
                  Detail Page Buyer FAQs ({faqs.length})
                </CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setFaqs((prev) => [
                      ...prev,
                      { question: "", answer: "" },
                    ])
                  }
                  className="gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add FAQ</span>
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-lg border border-border bg-surface-muted/30 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        placeholder="Question"
                        value={faq.question}
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx ? { ...row, question: e.target.value } : row
                            )
                          )
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setFaqs((prev) => prev.filter((_, rIdx) => rIdx !== idx))
                        }
                        aria-label="Remove FAQ"
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Answer"
                      value={faq.answer}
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

            {/* Revision History & Restore */}
            {revisions.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <History className="h-4 w-4 text-accent" />
                    <span>CMS Revision History ({revisions.length})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border text-xs">
                  {revisions.slice(0, 8).map((rev) => (
                    <div
                      key={rev.id}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <span className="font-semibold text-foreground">
                          Revision #{rev.revisionNumber} · {rev.event}
                        </span>
                        <span className="block text-muted-foreground">
                          {new Date(rev.createdAt).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void restoreRevision(rev.id, rev.revisionNumber)}
                        className="gap-1 text-xs"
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
