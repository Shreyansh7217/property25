"use client";

import * as React from "react";
import {
  CheckCircle2,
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
import type { CmsPageInput, CmsSectionInput } from "@/validations/cms";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PORTALS_CMS_CONFIG,
  type ContactAdvertiserConfigPayload,
  type CrmPortalsConfigPayload,
} from "@/validations/crm";

type ContactConfigSection = Extract<CmsSectionInput, { type: "CONTACT_ADVERTISER_CONFIG" }>;
type PortalsConfigSection = Extract<CmsSectionInput, { type: "CRM_PORTALS_CONFIG" }>;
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

export type CrmCmsEditorFocus =
  | "contact-advertiser"
  | "enquiries"
  | "site-visits"
  | "lead-dashboard"
  | "all";

export function CrmCmsEditor({
  focus = "all",
}: {
  focus?: CrmCmsEditorFocus;
}) {
  const [activeDoc, setActiveDoc] = React.useState<"contact-advertiser" | "crm-portals">(
    focus === "contact-advertiser" ? "contact-advertiser" : focus === "all" ? "contact-advertiser" : "crm-portals"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-subtle">
        <div className="text-xs">
          <p className="font-semibold text-foreground">
            CRM &amp; Enquiry CMS Configurations (Draft / Publish Workflow)
          </p>
          <p className="text-muted-foreground">
            Changes remain in Draft until explicitly published to public listing drawers and dashboards.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={activeDoc === "contact-advertiser" ? "default" : "outline"}
            onClick={() => setActiveDoc("contact-advertiser")}
          >
            Contact Advertiser Modal Copy
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeDoc === "crm-portals" ? "default" : "outline"}
            onClick={() => setActiveDoc("crm-portals")}
          >
            Enquiries, Site Visits &amp; Lead CRM Portals
          </Button>
        </div>
      </div>

      {activeDoc === "contact-advertiser" ? (
        <ContactAdvertiserCmsForm />
      ) : (
        <CrmPortalsCmsForm focus={focus} />
      )}
    </div>
  );
}

function ContactAdvertiserCmsForm() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(1);
  const [status, setStatus] = React.useState("DRAFT");
  const [publishedVersion, setPublishedVersion] = React.useState<number | null>(null);
  const [config, setConfig] = React.useState<ContactAdvertiserConfigPayload>(
    DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG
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
        `/api/admin/cms/pages?page=1&pageSize=50&query=${encodeURIComponent("contact-advertiser")}`,
        { cache: "no-store" }
      );
      const listBody = await listRes.json();
      if (!listRes.ok) throw new Error(errorText(listBody));
      const match = (listBody.items as Array<{ id: string; slug: string }>).find(
        (item) => item.slug === "contact-advertiser"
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
      ) as CmsSectionInput[];
      const cfg = sections.find(
        (s): s is ContactConfigSection => s.type === "CONTACT_ADVERTISER_CONFIG"
      );
      const faq = sections.find((s): s is FaqSection => s.type === "FAQ");
      setConfig(cfg ? cfg.payload : DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG);
      setFaqs(faq?.payload.items ?? []);
      setOtherSections(
        sections.filter((s) => s.type !== "CONTACT_ADVERTISER_CONFIG" && s.type !== "FAQ")
      );
      void loadRevisions(detail.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Contact Advertiser CMS.");
    } finally {
      setLoading(false);
    }
  }, [loadRevisions]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function initPage() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/cms/pages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: "contact-advertiser",
          title: "Contact Advertiser & Site Visit Form Config",
          summary: "Copy, consent text, CTAs, and success messaging for the public contact form.",
          seoTitle: config.seoTitle,
          seoDescription: config.seoDescription,
          canonicalUrl: null,
          noIndex: true,
          sections: [
            {
              key: "contact-advertiser-config",
              type: "CONTACT_ADVERTISER_CONFIG",
              heading: "Contact Advertiser Copy & Form Settings",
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
      setNotice("Initialized Contact Advertiser CMS record.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Initialization failed.");
    } finally {
      setBusy(false);
    }
  }

  async function save(publishAfter: boolean) {
    if (!pageId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const cleanedFaqs = faqs.filter((f) => f.question.trim() && f.answer.trim());
      const sections: CmsPageInput["sections"] = [
        {
          key: "contact-advertiser-config",
          type: "CONTACT_ADVERTISER_CONFIG",
          heading: "Contact Advertiser Copy & Form Settings",
          sortOrder: 0,
          isEnabled: true,
          assetId: null,
          payload: config,
        },
        ...(cleanedFaqs.length > 0
          ? [
              {
                key: "contact-advertiser-faq",
                type: "FAQ" as const,
                heading: "Enquiry & Site Visit FAQs",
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
            slug: "contact-advertiser",
            title: "Contact Advertiser & Site Visit Form Config",
            summary: "Copy, consent text, CTAs, and success messaging for the public contact form.",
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
        setNotice("Published Contact Advertiser CMS changes live.");
      } else {
        setNotice("Saved Draft version of Contact Advertiser CMS.");
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function restoreRevision(revisionId: string) {
    if (!pageId) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/cms/pages/${pageId}/revisions/${revisionId}/restore`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expectedVersion: version }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(errorText(body));
      setNotice("Restored revision into Draft.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <Card className="p-8 text-center text-xs text-muted-foreground">
        Loading Contact Advertiser CMS configuration...
      </Card>
    );
  }

  if (!pageId) {
    return (
      <Card className="p-6 text-xs">
        <p className="font-semibold text-foreground">Contact Advertiser CMS entry not initialized.</p>
        <Button type="button" size="sm" className="mt-3" disabled={busy} onClick={() => void initPage()}>
          Initialize Contact Advertiser CMS Page
        </Button>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-surface shadow-subtle">
      <CardHeader className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <LayoutTemplate className="h-4 w-4 text-accent" />
            <CardTitle className="font-display text-base">Contact Advertiser Modal &amp; Form CMS</CardTitle>
            <Badge variant={status === "PUBLISHED" ? "default" : "outline"}>{status}</Badge>
            <Badge variant="outline">Draft v{version}</Badge>
            {publishedVersion ? <Badge variant="secondary">Live v{publishedVersion}</Badge> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void save(false)}>
            <Save className="mr-1.5 h-3.5 w-3.5" />
            Save Draft
          </Button>
          <Button type="button" size="sm" disabled={busy} onClick={() => void save(true)}>
            <Send className="mr-1.5 h-3.5 w-3.5" />
            Save &amp; Publish
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5 text-xs">
        {error ? (
          <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["modalHeading", "Enquiry Modal Heading"],
              ["callbackHeading", "Callback Tab Heading"],
              ["visitHeading", "Site Visit Tab Heading"],
              ["submitEnquiryCtaLabel", "Submit Enquiry CTA"],
              ["submitCallbackCtaLabel", "Submit Callback CTA"],
              ["submitVisitCtaLabel", "Submit Site Visit CTA"],
              ["revealPhoneCtaLabel", "Reveal Phone Desk CTA"],
              ["successHeading", "Enquiry Success Heading"],
              ["visitSuccessHeading", "Visit Request Success Heading"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="space-y-1">
              <span className="font-semibold text-foreground">{label}</span>
              <input
                type="text"
                value={config[key]}
                onChange={(e) => setConfig((c) => ({ ...c, [key]: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
          ))}
        </div>

        {(
          [
            ["modalDescription", "Modal Intro Copy"],
            ["privacyGuidance", "Privacy & Non-Spam Guidance"],
            ["consentLabel", "Primary Consent Label"],
            ["whatsappConsentLabel", "Optional WhatsApp Opt-In Label"],
            ["successBody", "Enquiry Success Message"],
            ["visitSuccessBody", "Site Visit Success Message"],
            ["errorMessageFallback", "Fallback Error Copy"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="block space-y-1">
            <span className="font-semibold text-foreground">{label}</span>
            <textarea
              rows={2}
              value={config[key]}
              onChange={(e) => setConfig((c) => ({ ...c, [key]: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background p-2.5"
            />
          </label>
        ))}

        {/* FAQs */}
        <div className="space-y-2 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">Enquiry &amp; Site Visit FAQs</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setFaqs((f) => [...f, { question: "", answer: "" }])}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add FAQ
            </Button>
          </div>
          {faqs.map((faq, idx) => (
            <div key={idx} className="grid gap-2 rounded-lg border border-border bg-surface-subtle p-3 sm:grid-cols-[1fr_1.3fr_auto]">
              <input
                type="text"
                value={faq.question}
                placeholder="Question"
                onChange={(e) =>
                  setFaqs((prev) => prev.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x)))
                }
                className="rounded-lg border border-border bg-background px-2.5 py-1.5"
              />
              <input
                type="text"
                value={faq.answer}
                placeholder="Answer"
                onChange={(e) =>
                  setFaqs((prev) => prev.map((x, i) => (i === idx ? { ...x, answer: e.target.value } : x)))
                }
                className="rounded-lg border border-border bg-background px-2.5 py-1.5"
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
          ))}
        </div>

        {revisions.length > 0 ? (
          <div className="space-y-2 border-t border-border pt-4">
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              <History className="h-3.5 w-3.5 text-accent" />
              Revision History
            </p>
            <div className="flex flex-wrap gap-2">
              {revisions.slice(0, 6).map((rev) => (
                <Button
                  key={rev.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void restoreRevision(rev.id)}
                >
                  <RotateCcw className="mr-1 h-3 w-3" />
                  v{rev.revisionNumber} ({rev.event})
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function CrmPortalsCmsForm({ focus }: { focus: CrmCmsEditorFocus }) {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(1);
  const [status, setStatus] = React.useState("DRAFT");
  const [publishedVersion, setPublishedVersion] = React.useState<number | null>(null);
  const [config, setConfig] = React.useState<CrmPortalsConfigPayload>(
    DEFAULT_CRM_PORTALS_CMS_CONFIG
  );
  const [otherSections, setOtherSections] = React.useState<CmsPageInput["sections"]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const listRes = await fetch(
        `/api/admin/cms/pages?page=1&pageSize=50&query=${encodeURIComponent("crm-portals")}`,
        { cache: "no-store" }
      );
      const listBody = await listRes.json();
      if (!listRes.ok) throw new Error(errorText(listBody));
      const match = (listBody.items as Array<{ id: string; slug: string }>).find(
        (item) => item.slug === "crm-portals"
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
      ) as CmsSectionInput[];
      const cfg = sections.find((s): s is PortalsConfigSection => s.type === "CRM_PORTALS_CONFIG");
      setConfig(cfg ? cfg.payload : DEFAULT_CRM_PORTALS_CMS_CONFIG);
      setOtherSections(sections.filter((s) => s.type !== "CRM_PORTALS_CONFIG"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load CRM Portals CMS.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function save(publishAfter: boolean) {
    if (!pageId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const saveRes = await fetch(`/api/admin/cms/pages/${pageId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          expectedVersion: version,
          page: {
            slug: "crm-portals",
            title: "Buyer, Owner & Broker CRM Portals Configuration",
            summary: "Editorial copy for Buyer Enquiries, Owner Inbox, Site Visits, and Broker CRM.",
            seoTitle: config.seoTitle,
            seoDescription: config.seoDescription,
            canonicalUrl: null,
            noIndex: true,
            sections: [
              {
                key: "crm-portals-config",
                type: "CRM_PORTALS_CONFIG",
                heading: "Enquiries, Site Visits & Lead Dashboard Copy",
                sortOrder: 0,
                isEnabled: true,
                assetId: null,
                payload: config,
              },
              ...otherSections,
            ],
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
        setNotice("Published CRM Portals CMS changes live.");
      } else {
        setNotice("Saved Draft version of CRM Portals CMS.");
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <Card className="p-8 text-center text-xs text-muted-foreground">
        Loading CRM Portals CMS configuration...
      </Card>
    );
  }

  if (!pageId) {
    return (
      <Card className="p-6 text-xs text-muted-foreground">
        CRM Portals CMS page (&quot;crm-portals&quot;) was not found. Seed database to initialize.
      </Card>
    );
  }

  return (
    <Card className="border-border bg-surface shadow-subtle">
      <CardHeader className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <LayoutTemplate className="h-4 w-4 text-accent" />
          <CardTitle className="font-display text-base">
            Enquiries, Site Visits &amp; Lead CRM Portals Copy
          </CardTitle>
          <Badge variant={status === "PUBLISHED" ? "default" : "outline"}>{status}</Badge>
          <Badge variant="outline">Draft v{version}</Badge>
          {publishedVersion ? <Badge variant="secondary">Live v{publishedVersion}</Badge> : null}
          {focus !== "all" ? <Badge variant="outline">Focus: {focus}</Badge> : null}
        </div>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void save(false)}>
            <Save className="mr-1.5 h-3.5 w-3.5" />
            Save Draft
          </Button>
          <Button type="button" size="sm" disabled={busy} onClick={() => void save(true)}>
            <Send className="mr-1.5 h-3.5 w-3.5" />
            Save &amp; Publish
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5 text-xs">
        {error ? (
          <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["buyerHeading", "Buyer Enquiries Portal Heading"],
              ["buyerEmptyTitle", "Buyer Empty State Title"],
              ["ownerHeading", "Owner Enquiries Portal Heading"],
              ["ownerEmptyTitle", "Owner Empty State Title"],
              ["brokerWelcomeHeading", "Broker CRM Workspace Heading"],
              ["siteVisitHeading", "Site Visits Section Heading"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="space-y-1">
              <span className="font-semibold text-foreground">{label}</span>
              <input
                type="text"
                value={config[key]}
                onChange={(e) => setConfig((c) => ({ ...c, [key]: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
          ))}
        </div>

        {(
          [
            ["buyerIntro", "Buyer Portal Intro"],
            ["buyerStatusHelpCopy", "Buyer Honest Status Explanation"],
            ["ownerIntro", "Owner Portal Intro"],
            ["brokerCrmInstructions", "Broker CRM Instructions"],
            ["followUpGuidance", "Follow-Up Schedule Timezone Guidance"],
            ["siteVisitInstructions", "Site Visit Verification Instructions"],
            ["siteVisitConfirmationTemplate", "Site Visit Confirmation Notice Template"],
            ["siteVisitCancellationGuidance", "Site Visit Cancellation Policy Copy"],
            ["statusExplanationCopy", "Lead Status Progression Copy"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="block space-y-1">
            <span className="font-semibold text-foreground">{label}</span>
            <textarea
              rows={2}
              value={config[key]}
              onChange={(e) => setConfig((c) => ({ ...c, [key]: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background p-2.5"
            />
          </label>
        ))}
      </CardContent>
    </Card>
  );
}
