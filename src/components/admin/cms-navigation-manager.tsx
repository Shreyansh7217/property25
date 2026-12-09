"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Menu,
  PanelBottom,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { CmsEditorialActionBar, type CmsSaveStatus } from "@/components/admin/cms-save-bar";
import { AdminEmptyState } from "@/components/admin/admin-primitives";
import { Button } from "@/components/ui/button";
import { cmsNavigationSchema, type CmsNavigationInput } from "@/validations/cms";

type Placement = "HEADER" | "FOOTER";

interface NavLinkItem {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
}

interface FooterColumnItem {
  id: string;
  title: string;
  links: NavLinkItem[];
}

const LOCKED_MODULE_PREFIXES = [
  "/dashboard",
  "/owner",
  "/broker",
  "/agency",
  "/post-property",
  "/saved-searches",
  "/shortlist",
  "/crm",
  "/billing",
  "/subscriptions",
  "/analytics",
];

function isLockedPublicHref(href: string): boolean {
  const normalized = href.trim().toLowerCase();
  return LOCKED_MODULE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`) || normalized.startsWith(`${prefix}?`)
  );
}

function makeSlugId(prefix: string, seed: string): string {
  const cleaned = seed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const rand = Date.now().toString(36).slice(-4);
  return `${prefix}-${cleaned || "item"}-${rand}`.replace(/^-+/, "");
}

function extractError(body: Record<string, unknown>, fallback: string): string {
  if (typeof body.error === "object" && body.error && "message" in body.error) {
    return String((body.error as { message?: string }).message ?? fallback);
  }
  if (typeof body.message === "string" && body.message.trim()) return body.message;
  return fallback;
}

export function CmsNavigationManager() {
  const [placement, setPlacement] = React.useState<Placement>("HEADER");
  const [loading, setLoading] = React.useState(true);
  const [version, setVersion] = React.useState(1);
  const [publishedVersion, setPublishedVersion] = React.useState<number | null>(null);
  const [headerItems, setHeaderItems] = React.useState<NavLinkItem[]>([]);
  const [footerColumns, setFooterColumns] = React.useState<FooterColumnItem[]>([]);

  const [saveStatus, setSaveStatus] = React.useState<CmsSaveStatus>("idle");
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadMenu = React.useCallback(async (targetPlacement: Placement) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/cms/navigation?placement=${targetPlacement}`, {
        cache: "no-store",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(extractError(body ?? {}, "Could not load navigation menu configuration."));
        return;
      }

      if (!body) {
        setVersion(0);
        setPublishedVersion(null);
        if (targetPlacement === "HEADER") setHeaderItems([]);
        else setFooterColumns([]);
        setSaveStatus("idle");
        return;
      }

      setVersion(typeof body.version === "number" ? body.version : 1);
      setPublishedVersion(typeof body.publishedVersion === "number" ? body.publishedVersion : null);

      const draftData = (body.draftItems ?? body.publishedItems ?? {}) as Record<string, unknown>;
      if (targetPlacement === "HEADER") {
        const items = Array.isArray(draftData.items) ? (draftData.items as NavLinkItem[]) : [];
        setHeaderItems(
          items.map((item, idx) => ({
            id: item.id || `nav-link-${idx + 1}`,
            label: item.label || "Link",
            href: item.href || "/",
            enabled: item.enabled !== false,
          }))
        );
      } else {
        const cols = Array.isArray(draftData.columns)
          ? (draftData.columns as FooterColumnItem[])
          : [];
        setFooterColumns(
          cols.map((col, cIdx) => ({
            id: col.id || `footer-col-${cIdx + 1}`,
            title: col.title || `Column ${cIdx + 1}`,
            links: Array.isArray(col.links)
              ? col.links.map((link, lIdx) => ({
                  id: link.id || `footer-link-${cIdx + 1}-${lIdx + 1}`,
                  label: link.label || "Link",
                  href: link.href || "/",
                  enabled: link.enabled !== false,
                }))
              : [],
          }))
        );
      }
      setSaveStatus("idle");
    } catch {
      setError("Network error while loading navigation menus.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadMenu(placement);
  }, [placement, loadMenu]);

  function markUnsaved() {
    setSaveStatus("unsaved");
    setNotice(null);
  }

  function validateMenuPayload(): { payload?: CmsNavigationInput; errorMsg?: string } {
    if (placement === "HEADER") {
      const blocked = headerItems.find((item) => item.enabled && isLockedPublicHref(item.href));
      if (blocked) {
        return {
          errorMsg: `Blocked locked-module URL "${blocked.href}" on "${blocked.label}". Locked future modules cannot be linked in public navigation.`,
        };
      }
      const parsed = cmsNavigationSchema.safeParse({
        placement: "HEADER",
        items: headerItems,
      });
      if (!parsed.success) {
        return { errorMsg: parsed.error.issues[0]?.message ?? "Invalid header menu configuration." };
      }
      return { payload: parsed.data };
    }

    for (const col of footerColumns) {
      const blocked = col.links.find((item) => item.enabled && isLockedPublicHref(item.href));
      if (blocked) {
        return {
          errorMsg: `Blocked locked-module URL "${blocked.href}" in column "${col.title}". Locked future modules cannot be exposed in the public footer.`,
        };
      }
    }

    const parsed = cmsNavigationSchema.safeParse({
      placement: "FOOTER",
      columns: footerColumns,
    });
    if (!parsed.success) {
      return { errorMsg: parsed.error.issues[0]?.message ?? "Invalid footer navigation configuration." };
    }
    return { payload: parsed.data };
  }

  async function handleSaveDraft(): Promise<number | null> {
    const { payload, errorMsg } = validateMenuPayload();
    if (!payload) {
      setError(errorMsg ?? "Please check menu link fields before saving.");
      setSaveStatus("failed");
      return null;
    }

    setBusy(true);
    setSaveStatus("saving");
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/cms/navigation", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedVersion: Math.max(1, version),
          menu: payload,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(extractError(body, "Failed to save navigation draft."));
        setSaveStatus("failed");
        return null;
      }

      const nextVer = typeof body.version === "number" ? body.version : version + 1;
      setVersion(nextVer);
      setSaveStatus("saved");
      setNotice(
        `Saved ${placement === "HEADER" ? "Header" : "Footer"} navigation draft (v${nextVer}). Publish live to update the public website.`
      );
      return nextVer;
    } catch {
      setError("Network error while saving navigation draft.");
      setSaveStatus("failed");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishLive() {
    let targetVersion = version;
    if (saveStatus === "unsaved" || saveStatus === "failed") {
      const savedVer = await handleSaveDraft();
      if (savedVer === null) return;
      targetVersion = savedVer;
    } else {
      const { errorMsg } = validateMenuPayload();
      if (errorMsg) {
        setError(errorMsg);
        setSaveStatus("failed");
        return;
      }
    }

    setBusy(true);
    setSaveStatus("publishing");
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/admin/cms/navigation/${placement}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: Math.max(1, targetVersion) }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(extractError(body, "Failed to publish navigation menu."));
        setSaveStatus("failed");
        return;
      }

      const pubVer = typeof body.version === "number" ? body.version : targetVersion;
      setPublishedVersion(pubVer);
      setSaveStatus("published");
      setNotice(
        `Published ${placement === "HEADER" ? "Header" : "Footer"} navigation (v${pubVer}) live across the website.`
      );
    } catch {
      setError("Network error while publishing navigation menu.");
      setSaveStatus("failed");
    } finally {
      setBusy(false);
    }
  }

  function moveHeaderItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= headerItems.length) return;
    const copy = [...headerItems];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(target, 0, moved);
    setHeaderItems(copy);
    markUnsaved();
  }

  function updateHeaderItem(index: number, patch: Partial<NavLinkItem>) {
    setHeaderItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
    markUnsaved();
  }

  function addHeaderItem() {
    if (headerItems.length >= 12) {
      setError("Header navigation supports up to 12 top-level links.");
      return;
    }
    setHeaderItems((prev) => [
      ...prev,
      {
        id: makeSlugId("header", `link-${prev.length + 1}`),
        label: "New Menu Link",
        href: "/search?intent=buy",
        enabled: true,
      },
    ]);
    markUnsaved();
  }

  function removeHeaderItem(index: number) {
    setHeaderItems((prev) => prev.filter((_, idx) => idx !== index));
    markUnsaved();
  }

  function addFooterColumn() {
    if (footerColumns.length >= 12) {
      setError("Footer navigation supports up to 12 columns.");
      return;
    }
    setFooterColumns((prev) => [
      ...prev,
      {
        id: makeSlugId("col", `group-${prev.length + 1}`),
        title: "New Footer Group",
        links: [
          {
            id: makeSlugId("flink", "home"),
            label: "Browse Properties",
            href: "/search?intent=buy",
            enabled: true,
          },
        ],
      },
    ]);
    markUnsaved();
  }

  function updateFooterColumnTitle(colIdx: number, title: string) {
    setFooterColumns((prev) =>
      prev.map((col, idx) => (idx === colIdx ? { ...col, title } : col))
    );
    markUnsaved();
  }

  function removeFooterColumn(colIdx: number) {
    setFooterColumns((prev) => prev.filter((_, idx) => idx !== colIdx));
    markUnsaved();
  }

  function addFooterLink(colIdx: number) {
    setFooterColumns((prev) =>
      prev.map((col, idx) =>
        idx === colIdx
          ? {
              ...col,
              links: [
                ...col.links,
                {
                  id: makeSlugId("flink", `item-${col.links.length + 1}`),
                  label: "New Footer Link",
                  href: "/about",
                  enabled: true,
                },
              ],
            }
          : col
      )
    );
    markUnsaved();
  }

  function updateFooterLink(colIdx: number, linkIdx: number, patch: Partial<NavLinkItem>) {
    setFooterColumns((prev) =>
      prev.map((col, cIdx) =>
        cIdx === colIdx
          ? {
              ...col,
              links: col.links.map((l, lIdx) => (lIdx === linkIdx ? { ...l, ...patch } : l)),
            }
          : col
      )
    );
    markUnsaved();
  }

  function moveFooterLink(colIdx: number, linkIdx: number, delta: -1 | 1) {
    setFooterColumns((prev) =>
      prev.map((col, cIdx) => {
        if (cIdx !== colIdx) return col;
        const target = linkIdx + delta;
        if (target < 0 || target >= col.links.length) return col;
        const links = [...col.links];
        const [moved] = links.splice(linkIdx, 1);
        if (!moved) return col;
        links.splice(target, 0, moved);
        return { ...col, links };
      })
    );
    markUnsaved();
  }

  function removeFooterLink(colIdx: number, linkIdx: number) {
    setFooterColumns((prev) =>
      prev.map((col, cIdx) =>
        cIdx === colIdx
          ? { ...col, links: col.links.filter((_, lIdx) => lIdx !== linkIdx) }
          : col
      )
    );
    markUnsaved();
  }

  return (
    <div className="space-y-5">
      <CmsEditorialActionBar
        eyebrow="Navigation & Menu Governance"
        title={placement === "HEADER" ? "Header Navigation Menu" : "Footer Link Columns"}
        subtitle="Manage public website menu labels, URLs, order, and visibility. Locked future modules cannot be exposed."
        status={saveStatus}
        draftVersion={version}
        publishedVersion={publishedVersion}
        busy={busy || loading}
        onSaveDraft={() => void handleSaveDraft()}
        onPublish={() => void handlePublishLive()}
        extraActions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || loading}
            onClick={() => void loadMenu(placement)}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>Reload</span>
          </Button>
        }
      />

      {/* Placement Switcher + Safety Note */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-subtle">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Menu placement">
          <button
            type="button"
            role="tab"
            aria-selected={placement === "HEADER"}
            onClick={() => setPlacement("HEADER")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              placement === "HEADER"
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            <Menu className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Header Navigation</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={placement === "FOOTER"}
            onClick={() => setPlacement("FOOTER")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              placement === "FOOTER"
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            <PanelBottom className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Footer Columns</span>
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-section px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
          <ShieldAlert className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>Locked routes (/dashboard, /post-property, /crm) are blocked automatically</span>
        </span>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 animate-pulse rounded-xl border border-border bg-surface-muted"
            />
          ))}
        </div>
      ) : placement === "HEADER" ? (
        <div className="space-y-5">
          {/* Live Header Preview Bar */}
          <div className="rounded-xl border border-border bg-section p-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                Live Public Header Preview
              </span>
              <span>
                {headerItems.filter((i) => i.enabled).length} of {headerItems.length} links visible
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface px-4 py-3">
              <span className="font-display text-sm font-bold text-primary">property25</span>
              <span className="h-4 w-px bg-border" aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground">
                {headerItems.filter((i) => i.enabled).length === 0 ? (
                  <span className="italic text-muted-foreground">No visible links enabled</span>
                ) : (
                  headerItems
                    .filter((i) => i.enabled)
                    .map((item) => (
                      <span
                        key={item.id}
                        className={`rounded-md px-2 py-1 ${
                          isLockedPublicHref(item.href)
                            ? "bg-destructive/10 text-destructive line-through"
                            : "text-foreground"
                        }`}
                      >
                        {item.label}
                      </span>
                    ))
                )}
              </div>
            </div>
          </div>

          {/* Header Links Editor */}
          <div className="rounded-xl border border-border bg-surface p-5 shadow-subtle">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-primary">
                  Top-Level Header Links ({headerItems.length}/12)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Reorder links, toggle visibility, or adjust target paths.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addHeaderItem}
                className="gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Header Link</span>
              </Button>
            </div>

            {headerItems.length === 0 ? (
              <AdminEmptyState
                icon={Link2}
                title="No header menu links configured"
                description="Add your first navigation link to customize the public website navbar."
                primaryAction={{ label: "Add Header Link", onClick: addHeaderItem }}
              />
            ) : (
              <div className="space-y-3">
                {headerItems.map((item, idx) => {
                  const lockedWarning = isLockedPublicHref(item.href);
                  return (
                    <div
                      key={item.id}
                      className={`grid gap-3 rounded-xl border p-3.5 sm:grid-cols-[1fr_1.2fr_auto] sm:items-end ${
                        lockedWarning
                          ? "border-destructive/40 bg-destructive/5"
                          : "border-border bg-section/40"
                      }`}
                    >
                      <label className="block space-y-1 text-xs font-semibold text-primary">
                        <span>Link Label</span>
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => updateHeaderItem(idx, { label: e.target.value })}
                          placeholder="e.g. Buy"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm font-normal text-foreground focus:border-accent focus:outline-none"
                        />
                      </label>

                      <label className="block space-y-1 text-xs font-semibold text-primary">
                        <span>Destination Path / URL</span>
                        <input
                          type="text"
                          value={item.href}
                          onChange={(e) => updateHeaderItem(idx, { href: e.target.value })}
                          placeholder="/search?intent=buy"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs font-normal text-foreground focus:border-accent focus:outline-none"
                        />
                        {lockedWarning ? (
                          <span className="block text-[11px] font-medium text-destructive">
                            Locked module path — remove or replace before publishing.
                          </span>
                        ) : null}
                      </label>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={idx === 0}
                          onClick={() => moveHeaderItem(idx, -1)}
                          aria-label={`Move ${item.label} up`}
                          className="h-9 w-9 p-0"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={idx === headerItems.length - 1}
                          onClick={() => moveHeaderItem(idx, 1)}
                          aria-label={`Move ${item.label} down`}
                          className="h-9 w-9 p-0"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => updateHeaderItem(idx, { enabled: !item.enabled })}
                          className={`h-9 gap-1.5 px-2.5 text-xs ${
                            item.enabled
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "text-muted-foreground"
                          }`}
                        >
                          {item.enabled ? (
                            <>
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Visible
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Hidden
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeHeaderItem(idx)}
                          aria-label={`Remove ${item.label}`}
                          className="h-9 w-9 p-0 text-destructive hover:border-destructive/40 hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-primary">
                Footer Navigation Columns ({footerColumns.length}/12)
              </h3>
              <p className="text-xs text-muted-foreground">
                Organize discovery, resources, and legal links inside the deep-navy public footer.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addFooterColumn}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Footer Column</span>
            </Button>
          </div>

          {footerColumns.length === 0 ? (
            <AdminEmptyState
              icon={PanelBottom}
              title="No footer columns configured"
              description="Create a column to organize public website footer navigation links."
              primaryAction={{ label: "Add Footer Column", onClick: addFooterColumn }}
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {footerColumns.map((col, cIdx) => (
                <div
                  key={col.id}
                  className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-subtle"
                >
                  <div className="flex items-center gap-2 border-b border-border pb-3">
                    <input
                      type="text"
                      aria-label={`Footer column ${cIdx + 1} title`}
                      value={col.title}
                      onChange={(e) => updateFooterColumnTitle(cIdx, e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-border bg-section/40 px-3 font-display text-sm font-bold text-primary focus:border-accent focus:bg-surface focus:outline-none"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addFooterLink(cIdx)}
                      className="h-9 gap-1 px-2.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Link
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeFooterColumn(cIdx)}
                      aria-label={`Delete column ${col.title}`}
                      className="h-9 w-9 p-0 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="space-y-2.5">
                    {col.links.map((link, lIdx) => {
                      const lockedWarning = isLockedPublicHref(link.href);
                      return (
                        <div
                          key={link.id}
                          className={`space-y-2 rounded-lg border p-2.5 ${
                            lockedWarning
                              ? "border-destructive/40 bg-destructive/5"
                              : "border-border bg-section/40"
                          }`}
                        >
                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              aria-label="Footer link label"
                              value={link.label}
                              onChange={(e) =>
                                updateFooterLink(cIdx, lIdx, { label: e.target.value })
                              }
                              placeholder="Link Label"
                              className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                            />
                            <input
                              type="text"
                              aria-label="Footer link URL"
                              value={link.href}
                              onChange={(e) =>
                                updateFooterLink(cIdx, lIdx, { href: e.target.value })
                              }
                              placeholder="/about"
                              className="h-8 rounded-md border border-border bg-surface px-2.5 font-mono text-xs text-foreground focus:border-accent focus:outline-none"
                            />
                          </div>
                          {lockedWarning ? (
                            <p className="text-[11px] font-medium text-destructive">
                              Locked module URL blocked from public footer.
                            </p>
                          ) : null}
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={lIdx === 0}
                                onClick={() => moveFooterLink(cIdx, lIdx, -1)}
                                aria-label={`Move ${link.label} up`}
                                className="rounded border border-border bg-surface p-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
                              >
                                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={lIdx === col.links.length - 1}
                                onClick={() => moveFooterLink(cIdx, lIdx, 1)}
                                aria-label={`Move ${link.label} down`}
                                className="rounded border border-border bg-surface p-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
                              >
                                <ArrowDown className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateFooterLink(cIdx, lIdx, { enabled: !link.enabled })
                                }
                                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  link.enabled
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-surface-muted text-muted-foreground"
                                }`}
                              >
                                {link.enabled ? "Visible" : "Hidden"}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFooterLink(cIdx, lIdx)}
                                aria-label={`Delete ${link.label}`}
                                className="rounded-md p-1 text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
