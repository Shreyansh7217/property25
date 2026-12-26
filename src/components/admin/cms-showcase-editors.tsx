"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  FolderTree,
  MapPin,
  Plus,
  Save,
  Search,
  Send,
  SlidersHorizontal,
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
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import {
  MARKETPLACE_MEDIA_CATALOG,
  resolveCategoryImage,
  resolveCityImage,
} from "@/lib/constants/media-assets";

type CategoryShowcaseSection = Extract<CmsSectionInput, { type: "CATEGORY_SHOWCASE" }>;
type LocationShowcaseSection = Extract<CmsSectionInput, { type: "LOCATION_SHOWCASE" }>;
type BrowseConfigSection = Extract<CmsSectionInput, { type: "CATEGORY_BROWSE_CONFIG" }>;
type SearchPageConfigSection = Extract<CmsSectionInput, { type: "SEARCH_PAGE_CONFIG" }>;
type FaqSection = Extract<CmsSectionInput, { type: "FAQ" }>;

interface TaxonomyTargetOption {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  isVisible: boolean;
  categorySlug?: string;
}

interface LocationTargetOption {
  id: string;
  name: string;
  slug: string;
  stateName?: string;
  isActive: boolean;
}

function errorText(body: { message?: string; error?: string }) {
  return body.message ?? body.error ?? "The request failed.";
}

async function fetchPageBySlug(slug: string) {
  const listRes = await fetch(`/api/admin/cms/pages?page=1&pageSize=50&query=${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  const listBody = await listRes.json();
  if (!listRes.ok) throw new Error(errorText(listBody));
  const match = (listBody.items as Array<{ id: string; slug: string }>).find(
    (item) => item.slug === slug
  );
  if (!match) return null;

  const detailRes = await fetch(`/api/admin/cms/pages/${match.id}`, {
    cache: "no-store",
  });
  const detail = await detailRes.json();
  if (!detailRes.ok) throw new Error(errorText(detail));
  const rawSections = Array.isArray(detail.sections) ? detail.sections : [];
  const normalizedSections = rawSections.map((s: Record<string, unknown>, idx: number) => ({
    key: String(s.key ?? `section-${idx + 1}`),
    type: s.type,
    heading: (s.heading as string | null) ?? null,
    payload: s.payload,
    sortOrder: typeof s.sortOrder === "number" ? s.sortOrder : idx,
    isEnabled: s.isEnabled !== false,
    assetId: (s.assetId as string | null) ?? null,
  })) as CmsPageInput["sections"];

  return {
    ...(detail as {
      id: string;
      slug: string;
      title: string;
      summary: string | null;
      seoTitle: string | null;
      seoDescription: string | null;
      canonicalUrl: string | null;
      noIndex: boolean;
      draftVersion: number;
      publishedVersion: number | null;
      status: string;
    }),
    sections: normalizedSections,
  };
}

export function HomepageCategoryCmsEditor() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(0);
  const [pageMeta, setPageMeta] = React.useState<Omit<CmsPageInput, "sections"> | null>(null);
  const [otherSections, setOtherSections] = React.useState<CmsPageInput["sections"]>([]);
  const [section, setSection] = React.useState<CategoryShowcaseSection>({
    key: "homepage-categories",
    type: "CATEGORY_SHOWCASE",
    heading: "Explore By Property Category",
    sortOrder: 1,
    isEnabled: true,
    assetId: null,
    payload: {
      eyebrow: "Browse by Asset Class",
      description: "Select a residential, commercial, land, coworking, industrial, or co-living property category.",
      cards: [],
    },
  });

  const [categories, setCategories] = React.useState<TaxonomyTargetOption[]>([]);
  const [types, setTypes] = React.useState<TaxonomyTargetOption[]>([]);
  const [addTargetType, setAddTargetType] = React.useState<"CATEGORY" | "PROPERTY_TYPE">("CATEGORY");
  const [addTargetCode, setAddTargetCode] = React.useState("");
  const [previewOpen, setPreviewOpen] = React.useState(false);

  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [home, catRes, typeRes] = await Promise.all([
        fetchPageBySlug("home"),
        fetch("/api/admin/taxonomy/categories?pageSize=100", { cache: "no-store" }),
        fetch("/api/admin/taxonomy/types?pageSize=100", { cache: "no-store" }),
      ]);
      const [catBody, typeBody] = await Promise.all([catRes.json(), typeRes.json()]);
      if (catRes.ok) setCategories(catBody.items ?? []);
      if (typeRes.ok) {
        setTypes(
          (typeBody.items ?? []).map((t: TaxonomyTargetOption & { category?: { slug: string } }) => ({
            ...t,
            categorySlug: t.category?.slug,
          }))
        );
      }

      if (!home) {
        throw new Error('The "home" CMS page has not been initialized yet. Run database seed first.');
      }

      setPageId(home.id);
      setVersion(home.draftVersion);
      setPageMeta({
        slug: home.slug,
        title: home.title,
        summary: home.summary ?? "",
        seoTitle: home.seoTitle ?? "",
        seoDescription: home.seoDescription ?? "",
        canonicalUrl: home.canonicalUrl,
        noIndex: home.noIndex,
      });
      const existing = home.sections.find(
        (s): s is CategoryShowcaseSection => s.type === "CATEGORY_SHOWCASE"
      );
      setOtherSections(home.sections.filter((s) => s.type !== "CATEGORY_SHOWCASE"));
      if (existing) {
        setSection(existing);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Homepage Categories CMS.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const addCard = () => {
    if (!addTargetCode) return;
    const pool = addTargetType === "CATEGORY" ? categories : types;
    const match = pool.find((p) => p.code === addTargetCode);
    if (!match) return;
    const defaultHref =
      addTargetType === "CATEGORY"
        ? `/properties?category=${encodeURIComponent(match.slug)}`
        : `/properties?category=${encodeURIComponent(match.categorySlug ?? "residential")}&type=${encodeURIComponent(match.slug)}`;

    setSection((prev) => ({
      ...prev,
      payload: {
        ...prev.payload,
        cards: [
          ...prev.payload.cards,
          {
            id: `${addTargetType.toLowerCase()}-${match.slug}-${Date.now().toString(36)}`,
            targetType: addTargetType,
            targetCode: match.code,
            titleOverride: match.name,
            subtitleOverride: match.description ?? "",
            imageUrl: null,
            ctaLabel: `Explore ${match.name}`,
            ctaHref: defaultHref,
            displayOrder: prev.payload.cards.length,
            isVisible: true,
          },
        ],
      },
    }));
    setAddTargetCode("");
  };

  const moveCard = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= section.payload.cards.length) return;
    const next = [...section.payload.cards];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    setSection((prev) => ({
      ...prev,
      payload: {
        ...prev.payload,
        cards: next.map((c, idx) => ({ ...c, displayOrder: idx })),
      },
    }));
  };

  const saveAndMaybePublish = async (publishAfter = false) => {
    if (!pageId || !pageMeta) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const mergedSections = [...otherSections, section].map((s, idx) => ({
        ...s,
        sortOrder: s.type === "HERO" ? 0 : idx + 1,
      }));
      const saveRes = await fetch(`/api/admin/cms/pages/${pageId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          expectedVersion: version,
          page: { ...pageMeta, sections: mergedSections },
        }),
      });
      const saveBody = await saveRes.json();
      if (!saveRes.ok) throw new Error(errorText(saveBody));

      setVersion(saveBody.draftVersion);
      if (publishAfter) {
        const pubRes = await fetch(`/api/admin/cms/pages/${pageId}/publish`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expectedVersion: saveBody.draftVersion }),
        });
        const pubBody = await pubRes.json();
        if (!pubRes.ok) throw new Error(errorText(pubBody));
        setNotice(`Homepage Categories published live at version ${pubBody.version}.`);
      } else {
        setNotice(`Homepage Categories draft saved at version ${saveBody.draftVersion}.`);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save Homepage Categories.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="p-8 text-sm text-muted-foreground">Loading Homepage Categories CMS…</p>;
  }

  return (
    <div className="space-y-5">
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
            <CardTitle className="flex items-center gap-2 text-lg">
              <FolderTree className="h-5 w-5 text-accent" />
              <span>Homepage Category Showcase</span>
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Every card links to a canonical PropertyCategory or PropertyType record in the database. Disabled taxonomy items are automatically hidden from the public site.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen((p) => !p)}
            >
              <Eye className="h-4 w-4" />
              <span>{previewOpen ? "Hide Preview" : "Preview Draft"}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !pageId}
              onClick={() => void saveAndMaybePublish(false)}
            >
              <Save className="h-4 w-4" />
              <span>Save Draft</span>
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={busy || !pageId}
              onClick={() => void saveAndMaybePublish(true)}
            >
              <Send className="h-4 w-4" />
              <span>Save & Publish</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-section-heading" className="text-xs font-semibold">Section Heading</label>
              <Input id="cms-showcase-editors-section-heading"
                value={section.heading ?? ""}
                onChange={(e) => setSection((p) => ({ ...p, heading: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-eyebrow-label" className="text-xs font-semibold">Eyebrow Label</label>
              <Input id="cms-showcase-editors-eyebrow-label"
                value={section.payload.eyebrow ?? ""}
                onChange={(e) =>
                  setSection((p) => ({
                    ...p,
                    payload: { ...p.payload, eyebrow: e.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-section-description" className="text-xs font-semibold">Section Description</label>
              <Input id="cms-showcase-editors-section-description"
                value={section.payload.description ?? ""}
                onChange={(e) =>
                  setSection((p) => ({
                    ...p,
                    payload: { ...p.payload, description: e.target.value },
                  }))
                }
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={section.isEnabled}
              onCheckedChange={(s) => setSection((p) => ({ ...p, isEnabled: Boolean(s) }))}
            />
            <span>Display Category Showcase section on public homepage</span>
          </label>

          {/* Add linked category/type card */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface-muted/40 p-4 sm:flex-row sm:items-center">
            <Select
              value={addTargetType}
              onValueChange={(v) => {
                setAddTargetType(v as "CATEGORY" | "PROPERTY_TYPE");
                setAddTargetCode("");
              }}
            >
              <SelectTrigger className="h-10 w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CATEGORY">Property Category</SelectItem>
                <SelectItem value="PROPERTY_TYPE">Property Subtype</SelectItem>
              </SelectContent>
            </Select>

            <Select value={addTargetCode} onValueChange={setAddTargetCode}>
              <SelectTrigger className="h-10 flex-1">
                <SelectValue placeholder="Choose real taxonomy record…" />
              </SelectTrigger>
              <SelectContent>
                {(addTargetType === "CATEGORY" ? categories : types).map((item) => (
                  <SelectItem key={item.id} value={item.code}>
                    {item.name} ({item.code})
                    {item.status !== "ACTIVE" ? " [Inactive]" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button type="button" variant="outline" onClick={addCard} disabled={!addTargetCode}>
              <Plus className="h-4 w-4" />
              <span>Add Card</span>
            </Button>
          </div>

          {/* Cards Editor */}
          <div className="space-y-3">
            {section.payload.cards.map((card, idx) => {
              const linked = (card.targetType === "CATEGORY" ? categories : types).find(
                (item) => item.code === card.targetCode
              );
              return (
                <div
                  key={card.id}
                  className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-subtle"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {card.targetType}: {card.targetCode}
                      </Badge>
                      {linked && linked.status !== "ACTIVE" ? (
                        <Badge variant="warning" className="text-[10px]">
                          Linked taxonomy is {linked.status} (hidden publicly)
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        aria-label="Move up"
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={idx === 0}
                        onClick={() => moveCard(idx, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        aria-label="Move down"
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={idx === section.payload.cards.length - 1}
                        onClick={() => moveCard(idx, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        aria-label="Remove"
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() =>
                          setSection((p) => ({
                            ...p,
                            payload: {
                              ...p.payload,
                              cards: p.payload.cards.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                      <label htmlFor="cms-showcase-editors-title-override" className="text-[11px] font-semibold">Title Override</label>
                      <Input id="cms-showcase-editors-title-override"
                        value={card.titleOverride ?? ""}
                        onChange={(e) => {
                          const cards = [...section.payload.cards];
                          cards[idx] = { ...card, titleOverride: e.target.value };
                          setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="cms-showcase-editors-card-subtitle" className="text-[11px] font-semibold">Card Subtitle</label>
                      <Input id="cms-showcase-editors-card-subtitle"
                        value={card.subtitleOverride ?? ""}
                        onChange={(e) => {
                          const cards = [...section.payload.cards];
                          cards[idx] = { ...card, subtitleOverride: e.target.value };
                          setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="cms-showcase-editors-image-url-optional" className="text-[11px] font-semibold">Image URL (Optional)</label>
                      <Input id="cms-showcase-editors-image-url-optional"
                        value={card.imageUrl ?? ""}
                        placeholder="/images/... or https://..."
                        onChange={(e) => {
                          const cards = [...section.payload.cards];
                          cards[idx] = { ...card, imageUrl: e.target.value || null };
                          setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                        }}
                      />
                      <select
                        aria-label="Choose category image from gallery"
                        value=""
                        onChange={(e) => {
                          if (!e.target.value) return;
                          const cards = [...section.payload.cards];
                          cards[idx] = { ...card, imageUrl: e.target.value };
                          setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                        }}
                        className="mt-1 h-8 w-full rounded-md border border-input bg-surface px-2 text-[11px] text-foreground"
                      >
                        <option value="">Pick curated image…</option>
                        {MARKETPLACE_MEDIA_CATALOG.filter((m) => m.group === "Category" || m.group === "Hero").map((asset) => (
                          <option key={asset.id} value={asset.url}>
                            {asset.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="cms-showcase-editors-cta-destination-preview" className="text-[11px] font-semibold">CTA Destination & Preview</label>
                      <Input id="cms-showcase-editors-cta-destination-preview"
                        value={card.ctaHref ?? ""}
                        onChange={(e) => {
                          const cards = [...section.payload.cards];
                          cards[idx] = { ...card, ctaHref: e.target.value || null };
                          setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                        }}
                      />
                      <MarketplaceImage
                        src={resolveCategoryImage(card.targetCode, card.imageUrl)}
                        alt={card.titleOverride || card.targetCode}
                        aspectClassName="aspect-[16/9] h-14 rounded-lg border border-border"
                        hoverZoom={false}
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium">
                    <Checkbox
                      checked={card.isVisible}
                      onCheckedChange={(s) => {
                        const cards = [...section.payload.cards];
                        cards[idx] = { ...card, isVisible: Boolean(s) };
                        setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                      }}
                    />
                    <span>Card visible</span>
                  </label>
                </div>
              );
            })}
          </div>

          {previewOpen ? (
            <div className="rounded-xl border border-accent/30 bg-background p-5">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-accent">
                Draft Preview ({section.isEnabled ? "Section Enabled" : "Section Hidden"})
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {section.payload.cards
                  .filter((c) => c.isVisible)
                  .map((card) => (
                    <div
                      key={card.id}
                      className="overflow-hidden rounded-xl border border-border bg-surface text-xs shadow-subtle"
                    >
                      <MarketplaceImage
                        src={resolveCategoryImage(card.targetCode, card.imageUrl)}
                        alt={card.titleOverride || card.targetCode}
                        aspectClassName="aspect-[16/10]"
                        hoverZoom={false}
                      />
                      <div className="p-3">
                        <p className="font-semibold text-foreground">
                          {card.titleOverride || card.targetCode}
                        </p>
                        <p className="mt-1 line-clamp-2 text-muted-foreground">{card.subtitleOverride}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export function HomepageLocationCmsEditor() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(0);
  const [pageMeta, setPageMeta] = React.useState<Omit<CmsPageInput, "sections"> | null>(null);
  const [otherSections, setOtherSections] = React.useState<CmsPageInput["sections"]>([]);
  const [section, setSection] = React.useState<LocationShowcaseSection>({
    key: "homepage-locations",
    type: "LOCATION_SHOWCASE",
    heading: "Explore Popular Locations",
    sortOrder: 2,
    isEnabled: true,
    assetId: null,
    payload: {
      eyebrow: "India City & Region Directory",
      description: "Select a canonical Indian metropolitan city or multi-city search corridor.",
      cards: [],
    },
  });

  const [cities, setCities] = React.useState<LocationTargetOption[]>([]);
  const [regions, setRegions] = React.useState<LocationTargetOption[]>([]);
  const [addTargetType, setAddTargetType] = React.useState<"CITY" | "SEARCH_REGION">("CITY");
  const [addTargetSlug, setAddTargetSlug] = React.useState("");
  const [previewOpen, setPreviewOpen] = React.useState(false);

  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [home, cityRes, regRes] = await Promise.all([
        fetchPageBySlug("home"),
        fetch("/api/admin/locations?level=CITY&pageSize=100", { cache: "no-store" }),
        fetch("/api/admin/locations?level=SEARCH_REGION&pageSize=50", { cache: "no-store" }),
      ]);
      const [cityBody, regBody] = await Promise.all([cityRes.json(), regRes.json()]);
      if (cityRes.ok) {
        setCities(
          (cityBody.items ?? []).map((c: { id: string; name: string; slug: string; isActive: boolean; state?: { name: string } }) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            isActive: c.isActive,
            stateName: c.state?.name,
          }))
        );
      }
      if (regRes.ok) {
        setRegions(regBody.items ?? []);
      }

      if (!home) {
        throw new Error('The "home" CMS page has not been initialized yet. Run database seed first.');
      }

      setPageId(home.id);
      setVersion(home.draftVersion);
      setPageMeta({
        slug: home.slug,
        title: home.title,
        summary: home.summary ?? "",
        seoTitle: home.seoTitle ?? "",
        seoDescription: home.seoDescription ?? "",
        canonicalUrl: home.canonicalUrl,
        noIndex: home.noIndex,
      });
      const existing = home.sections.find(
        (s): s is LocationShowcaseSection => s.type === "LOCATION_SHOWCASE"
      );
      setOtherSections(home.sections.filter((s) => s.type !== "LOCATION_SHOWCASE"));
      if (existing) {
        setSection(existing);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Homepage Locations CMS.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const addCard = () => {
    if (!addTargetSlug) return;
    const pool = addTargetType === "CITY" ? cities : regions;
    const match = pool.find((p) => p.slug === addTargetSlug);
    if (!match) return;

    setSection((prev) => ({
      ...prev,
      payload: {
        ...prev.payload,
        cards: [
          ...prev.payload.cards,
          {
            id: `${addTargetType.toLowerCase()}-${match.slug}-${Date.now().toString(36)}`,
            targetType: addTargetType,
            targetSlug: match.slug,
            titleOverride: null,
            supportingText:
              addTargetType === "CITY"
                ? `Explore residential & commercial localities in ${match.name}`
                : `Multi-city search region across ${match.name}`,
            imageUrl: null,
            displayOrder: prev.payload.cards.length,
            isVisible: true,
          },
        ],
      },
    }));
    setAddTargetSlug("");
  };

  const moveCard = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= section.payload.cards.length) return;
    const next = [...section.payload.cards];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    setSection((prev) => ({
      ...prev,
      payload: {
        ...prev.payload,
        cards: next.map((c, idx) => ({ ...c, displayOrder: idx })),
      },
    }));
  };

  const saveAndMaybePublish = async (publishAfter = false) => {
    if (!pageId || !pageMeta) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const mergedSections = [...otherSections, section].map((s, idx) => ({
        ...s,
        sortOrder: s.type === "HERO" ? 0 : idx + 1,
      }));
      const saveRes = await fetch(`/api/admin/cms/pages/${pageId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          expectedVersion: version,
          page: { ...pageMeta, sections: mergedSections },
        }),
      });
      const saveBody = await saveRes.json();
      if (!saveRes.ok) throw new Error(errorText(saveBody));

      setVersion(saveBody.draftVersion);
      if (publishAfter) {
        const pubRes = await fetch(`/api/admin/cms/pages/${pageId}/publish`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expectedVersion: saveBody.draftVersion }),
        });
        const pubBody = await pubRes.json();
        if (!pubRes.ok) throw new Error(errorText(pubBody));
        setNotice(`Homepage Popular Cities published live at version ${pubBody.version}.`);
      } else {
        setNotice(`Homepage Popular Cities draft saved at version ${saveBody.draftVersion}.`);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save Homepage Locations.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="p-8 text-sm text-muted-foreground">Loading Homepage Locations CMS…</p>;
  }

  return (
    <div className="space-y-5">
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
            <CardTitle className="flex items-center gap-2 text-lg">
              <MapPin className="h-5 w-5 text-accent" />
              <span>Homepage Popular Cities & Regions CMS</span>
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Select canonical City or SearchRegion records and customize editorial imagery and supporting copy without creating duplicate locations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen((p) => !p)}
            >
              <Eye className="h-4 w-4" />
              <span>{previewOpen ? "Hide Preview" : "Preview Draft"}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !pageId}
              onClick={() => void saveAndMaybePublish(false)}
            >
              <Save className="h-4 w-4" />
              <span>Save Draft</span>
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={busy || !pageId}
              onClick={() => void saveAndMaybePublish(true)}
            >
              <Send className="h-4 w-4" />
              <span>Save & Publish</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-section-heading-2" className="text-xs font-semibold">Section Heading</label>
              <Input id="cms-showcase-editors-section-heading-2"
                value={section.heading ?? ""}
                onChange={(e) => setSection((p) => ({ ...p, heading: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-eyebrow-label-2" className="text-xs font-semibold">Eyebrow Label</label>
              <Input id="cms-showcase-editors-eyebrow-label-2"
                value={section.payload.eyebrow ?? ""}
                onChange={(e) =>
                  setSection((p) => ({
                    ...p,
                    payload: { ...p.payload, eyebrow: e.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-section-description-2" className="text-xs font-semibold">Section Description</label>
              <Input id="cms-showcase-editors-section-description-2"
                value={section.payload.description ?? ""}
                onChange={(e) =>
                  setSection((p) => ({
                    ...p,
                    payload: { ...p.payload, description: e.target.value },
                  }))
                }
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={section.isEnabled}
              onCheckedChange={(s) => setSection((p) => ({ ...p, isEnabled: Boolean(s) }))}
            />
            <span>Display Popular Locations section on public homepage</span>
          </label>

          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface-muted/40 p-4 sm:flex-row sm:items-center">
            <Select
              value={addTargetType}
              onValueChange={(v) => {
                setAddTargetType(v as "CITY" | "SEARCH_REGION");
                setAddTargetSlug("");
              }}
            >
              <SelectTrigger className="h-10 w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CITY">Canonical City</SelectItem>
                <SelectItem value="SEARCH_REGION">Search Region</SelectItem>
              </SelectContent>
            </Select>

            <Select value={addTargetSlug} onValueChange={setAddTargetSlug}>
              <SelectTrigger className="h-10 flex-1">
                <SelectValue placeholder="Choose canonical City or Search Region…" />
              </SelectTrigger>
              <SelectContent>
                {(addTargetType === "CITY" ? cities : regions).map((item) => (
                  <SelectItem key={item.id} value={item.slug}>
                    {item.name}
                    {item.stateName ? ` (${item.stateName})` : ""}
                    {!item.isActive ? " [Inactive]" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button type="button" variant="outline" onClick={addCard} disabled={!addTargetSlug}>
              <Plus className="h-4 w-4" />
              <span>Add Location Card</span>
            </Button>
          </div>

          <div className="space-y-3">
            {section.payload.cards.map((card, idx) => {
              const linked = (card.targetType === "CITY" ? cities : regions).find(
                (item) => item.slug === card.targetSlug
              );
              return (
                <div
                  key={card.id}
                  className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-subtle"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {card.targetType}: {card.targetSlug}
                      </Badge>
                      {linked ? (
                        <span className="text-xs font-semibold text-foreground">
                          Canonical: {linked.name}
                        </span>
                      ) : null}
                      {linked && !linked.isActive ? (
                        <Badge variant="warning" className="text-[10px]">
                          Location inactive (hidden publicly)
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        aria-label="Move up"
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={idx === 0}
                        onClick={() => moveCard(idx, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        aria-label="Move down"
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={idx === section.payload.cards.length - 1}
                        onClick={() => moveCard(idx, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        aria-label="Remove"
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() =>
                          setSection((p) => ({
                            ...p,
                            payload: {
                              ...p.payload,
                              cards: p.payload.cards.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label htmlFor="cms-showcase-editors-editorial-title-override-optional" className="text-[11px] font-semibold">
                        Editorial Title Override (Optional)
                      </label>
                      <Input id="cms-showcase-editors-editorial-title-override-optional"
                        value={card.titleOverride ?? ""}
                        placeholder={linked?.name ?? card.targetSlug}
                        onChange={(e) => {
                          const cards = [...section.payload.cards];
                          cards[idx] = { ...card, titleOverride: e.target.value || null };
                          setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="cms-showcase-editors-supporting-copy" className="text-[11px] font-semibold">Supporting Copy</label>
                      <Input id="cms-showcase-editors-supporting-copy"
                        value={card.supportingText ?? ""}
                        onChange={(e) => {
                          const cards = [...section.payload.cards];
                          cards[idx] = { ...card, supportingText: e.target.value || null };
                          setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="cms-showcase-editors-city-image-url-optional" className="text-[11px] font-semibold">City Image URL (Optional)</label>
                      <Input id="cms-showcase-editors-city-image-url-optional"
                        value={card.imageUrl ?? ""}
                        placeholder="/images/... or https://..."
                        onChange={(e) => {
                          const cards = [...section.payload.cards];
                          cards[idx] = { ...card, imageUrl: e.target.value || null };
                          setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                        }}
                      />
                      <div className="mt-1.5 flex items-center gap-2">
                        <select
                          aria-label="Choose city image from gallery"
                          value=""
                          onChange={(e) => {
                            if (!e.target.value) return;
                            const cards = [...section.payload.cards];
                            cards[idx] = { ...card, imageUrl: e.target.value };
                            setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                          }}
                          className="h-8 flex-1 rounded-md border border-input bg-surface px-2 text-[11px] text-foreground"
                        >
                          <option value="">Pick curated city photo…</option>
                          {MARKETPLACE_MEDIA_CATALOG.filter((m) => m.group === "City").map((asset) => (
                            <option key={asset.id} value={asset.url}>
                              {asset.label}
                            </option>
                          ))}
                        </select>
                        <MarketplaceImage
                          src={resolveCityImage(card.targetSlug, card.imageUrl)}
                          alt={card.titleOverride || card.targetSlug}
                          fallbackVariant="city"
                          aspectClassName="aspect-[16/10] h-10 w-16 shrink-0 rounded-md border border-border"
                          hoverZoom={false}
                        />
                      </div>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium">
                    <Checkbox
                      checked={card.isVisible}
                      onCheckedChange={(s) => {
                        const cards = [...section.payload.cards];
                        cards[idx] = { ...card, isVisible: Boolean(s) };
                        setSection((p) => ({ ...p, payload: { ...p.payload, cards } }));
                      }}
                    />
                    <span>Card visible</span>
                  </label>
                </div>
              );
            })}
          </div>

          {previewOpen ? (
            <div className="rounded-xl border border-accent/30 bg-background p-5">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-accent">
                Draft Preview ({section.isEnabled ? "Section Enabled" : "Section Hidden"})
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {section.payload.cards
                  .filter((c) => c.isVisible)
                  .map((card) => {
                    const linked = (card.targetType === "CITY" ? cities : regions).find(
                      (item) => item.slug === card.targetSlug
                    );
                    const name = card.titleOverride || linked?.name || card.targetSlug;
                    return (
                      <div
                        key={card.id}
                        className="overflow-hidden rounded-xl border border-border bg-surface text-xs shadow-subtle"
                      >
                        <MarketplaceImage
                          src={resolveCityImage(card.targetSlug, card.imageUrl)}
                          alt={name}
                          fallbackVariant="city"
                          aspectClassName="aspect-[16/10]"
                          hoverZoom={false}
                        />
                        <div className="p-3">
                          <p className="font-semibold text-foreground">{name}</p>
                          <p className="mt-1 line-clamp-2 text-muted-foreground">{card.supportingText}</p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export function CategoryBrowseCmsEditor() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(0);
  const [seoTitle, setSeoTitle] = React.useState("");
  const [seoDescription, setSeoDescription] = React.useState("");
  const [title, setTitle] = React.useState("Explore Property Categories & Indian Locations");
  const [summary, setSummary] = React.useState("");
  const [config, setConfig] = React.useState<BrowseConfigSection["payload"]>({
    headingTemplate: "{purpose} {type} in {location}",
    introText: "Select your listing purpose, category, subtype, and Indian market location.",
    helpTitle: "How property25 Property Classification Works",
    helpBody: "",
    editorialBannerTitle: "Looking for RERA-Registered Builder Townships?",
    editorialBannerBody: "",
    editorialBannerHref: "/search?intent=projects",
    editorialBannerCtaLabel: "Explore New Projects",
    showFieldReadinessPanel: true,
    showEditorialBanner: true,
    showHelpSection: true,
  });
  const [otherSections, setOtherSections] = React.useState<CmsPageInput["sections"]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const browsePage = await fetchPageBySlug("properties-browse");
      if (!browsePage) {
        throw new Error(
          'The "properties-browse" CMS page has not been initialized yet. Run database seed first.'
        );
      }
      setPageId(browsePage.id);
      setVersion(browsePage.draftVersion);
      setTitle(browsePage.title);
      setSummary(browsePage.summary ?? "");
      setSeoTitle(browsePage.seoTitle ?? "");
      setSeoDescription(browsePage.seoDescription ?? "");

      const cfg = browsePage.sections.find(
        (s): s is BrowseConfigSection => s.type === "CATEGORY_BROWSE_CONFIG"
      );
      setOtherSections(
        browsePage.sections.filter((s) => s.type !== "CATEGORY_BROWSE_CONFIG")
      );
      if (cfg) {
        setConfig(cfg.payload);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Category Browsing CMS.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const saveAndMaybePublish = async (publishAfter = false) => {
    if (!pageId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const sections: CmsPageInput["sections"] = [
        {
          key: "category-browse-config",
          type: "CATEGORY_BROWSE_CONFIG",
          heading: "Property Discovery Configuration",
          sortOrder: 0,
          isEnabled: true,
          assetId: null,
          payload: config,
        },
        ...otherSections,
      ];

      const saveRes = await fetch(`/api/admin/cms/pages/${pageId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          expectedVersion: version,
          page: {
            slug: "properties-browse",
            title,
            summary,
            seoTitle,
            seoDescription,
            canonicalUrl: null,
            noIndex: true,
            sections,
          },
        }),
      });
      const saveBody = await saveRes.json();
      if (!saveRes.ok) throw new Error(errorText(saveBody));

      setVersion(saveBody.draftVersion);
      if (publishAfter) {
        const pubRes = await fetch(`/api/admin/cms/pages/${pageId}/publish`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expectedVersion: saveBody.draftVersion }),
        });
        const pubBody = await pubRes.json();
        if (!pubRes.ok) throw new Error(errorText(pubBody));
        setNotice(`Category Browsing CMS published at version ${pubBody.version}.`);
      } else {
        setNotice(`Category Browsing CMS draft saved at version ${saveBody.draftVersion}.`);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save Category Browsing CMS.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="p-8 text-sm text-muted-foreground">Loading Category Browsing CMS…</p>;
  }

  return (
    <div className="space-y-5">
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
            <CardTitle className="flex items-center gap-2 text-lg">
              <SlidersHorizontal className="h-5 w-5 text-accent" />
              <span>Category Browsing CMS (/properties)</span>
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage heading templates, introductory text, SEO metadata, editorial banners, help sections, and optional panel visibility for `/properties`.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !pageId}
              onClick={() => void saveAndMaybePublish(false)}
            >
              <Save className="h-4 w-4" />
              <span>Save Draft</span>
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={busy || !pageId}
              onClick={() => void saveAndMaybePublish(true)}
            >
              <Send className="h-4 w-4" />
              <span>Save & Publish</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-heading-template-supports" className="text-xs font-semibold">
                Heading Template (supports {"{purpose}"}, {"{category}"}, {"{type}"}, {"{location}"})
              </label>
              <Input id="cms-showcase-editors-heading-template-supports"
                value={config.headingTemplate}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, headingTemplate: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-seo-title" className="text-xs font-semibold">SEO Title</label>
              <Input id="cms-showcase-editors-seo-title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-introductory-copy" className="text-xs font-semibold">Introductory Copy</label>
              <textarea id="cms-showcase-editors-introductory-copy"
                rows={2}
                value={config.introText}
                onChange={(e) => setConfig((p) => ({ ...p, introText: e.target.value }))}
                className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-seo-description" className="text-xs font-semibold">SEO Description</label>
              <Input id="cms-showcase-editors-seo-description"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/30 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-editorial-banner-title" className="text-xs font-semibold">Editorial Banner Title</label>
              <Input id="cms-showcase-editors-editorial-banner-title"
                value={config.editorialBannerTitle ?? ""}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, editorialBannerTitle: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-banner-cta-destination" className="text-xs font-semibold">Banner CTA Destination</label>
              <Input id="cms-showcase-editors-banner-cta-destination"
                value={config.editorialBannerHref ?? "/search?intent=projects"}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, editorialBannerHref: e.target.value || null }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-editorial-banner-copy" className="text-xs font-semibold">Editorial Banner Copy</label>
              <Input id="cms-showcase-editors-editorial-banner-copy"
                value={config.editorialBannerBody ?? ""}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, editorialBannerBody: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/30 p-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-help-section-title" className="text-xs font-semibold">Help Section Title</label>
              <Input id="cms-showcase-editors-help-section-title"
                value={config.helpTitle ?? ""}
                onChange={(e) => setConfig((p) => ({ ...p, helpTitle: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-help-body-text" className="text-xs font-semibold">Help Body Text</label>
              <textarea id="cms-showcase-editors-help-body-text"
                rows={3}
                value={config.helpBody ?? ""}
                onChange={(e) => setConfig((p) => ({ ...p, helpBody: e.target.value }))}
                className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={config.showFieldReadinessPanel}
                onCheckedChange={(s) =>
                  setConfig((p) => ({ ...p, showFieldReadinessPanel: Boolean(s) }))
                }
              />
              <span>Show dynamic field schema panel</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={config.showEditorialBanner}
                onCheckedChange={(s) =>
                  setConfig((p) => ({ ...p, showEditorialBanner: Boolean(s) }))
                }
              />
              <span>Show New Projects banner</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={config.showHelpSection}
                onCheckedChange={(s) =>
                  setConfig((p) => ({ ...p, showHelpSection: Boolean(s) }))
                }
              />
              <span>Show classification help & FAQ</span>
            </label>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const DEFAULT_SEARCH_PAGE_CONFIG: SearchPageConfigSection["payload"] = {
  headingTemplate: "{purpose} {type} in {location}",
  introText:
    "Discover properties across India with category-aware specifications, verified locality intelligence, and structured transparency.",
  bannerImageUrl: "/images/hero/luxury-living-interior.jpg",
  bannerImageAlt: "Sunlit contemporary residential apartment interior in an Indian city",
  helpTitle: "How Intelligent Property Filtering Works",
  helpBody:
    "property25 adapts search controls dynamically to your selected asset class—showing BHK and carpet area for apartments, sharing and meals for PG / Co-living, workstations for offices, and road width for land plots.",
  emptyStateTitle: "No live published listings match these exact filters yet",
  emptyStateBody:
    "Try clearing one or more filters, expanding your location to the city or Delhi NCR region, or preview illustrative sample listings to inspect result cards.",
  ctaTitle: "List Your Property Directly on property25",
  ctaBody:
    "Property owners, RERA-registered builders, and licensed channel partners can register to prepare listings for verification.",
  ctaButtonLabel: "Explore New Projects",
  ctaButtonHref: "/search?intent=projects",
  seoTitleTemplate: "{purpose} {type} in {location} | property25",
  seoDescriptionTemplate:
    "Search {purpose} {type} across {location} using verified Indian localities, budget slabs, and taxonomy-specific filters.",
  ogImageUrl: "/images/hero/luxury-living-interior.jpg",
  showBanner: true,
  showFieldReadinessPanel: true,
  showHelpSection: true,
  showCta: true,
};

export function SearchPageCmsEditor() {
  const [pageId, setPageId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(0);
  const [title, setTitle] = React.useState("Search Properties Across India");
  const [summary, setSummary] = React.useState(
    "Advanced property search powered by property25 taxonomy and India location directory."
  );
  const [seoTitle, setSeoTitle] = React.useState(
    "Property Search Across India | Apartments, Villas, Plots & Commercial | property25"
  );
  const [seoDescription, setSeoDescription] = React.useState(
    "Filter Indian properties by purpose, category, subtype, BHK, budget, carpet area, amenities, and verified localities."
  );
  const [config, setConfig] = React.useState<SearchPageConfigSection["payload"]>(
    DEFAULT_SEARCH_PAGE_CONFIG
  );
  const [faqs, setFaqs] = React.useState<FaqSection["payload"]["items"]>([
    {
      question: "Why do filter options change when I switch between Apartments, PG, and Plots?",
      answer:
        "Each property classification defines relevant attributes in the database so non-applicable filters never clutter or distort search queries.",
    },
    {
      question: "How are property budgets and areas compared fairly across units?",
      answer:
        "Users can enter area thresholds in Sq. Ft., Sq. Yd., Sq. Meter, or Acres, and the backend normalizes all comparisons.",
    },
  ]);
  const [otherSections, setOtherSections] = React.useState<CmsPageInput["sections"]>([]);
  const [revisions, setRevisions] = React.useState<
    Array<{ id: string; revisionNumber: number; event: string; createdAt: string }>
  >([]);
  const [newLocSlug, setNewLocSlug] = React.useState("");
  const [newLocHeading, setNewLocHeading] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const searchPage = await fetchPageBySlug("search-page");
      if (!searchPage) {
        setPageId(null);
        setLoading(false);
        return;
      }
      setPageId(searchPage.id);
      setVersion(searchPage.draftVersion);
      setTitle(searchPage.title);
      setSummary(searchPage.summary ?? "");
      setSeoTitle(searchPage.seoTitle ?? "");
      setSeoDescription(searchPage.seoDescription ?? "");

      const cfg = searchPage.sections.find(
        (s): s is SearchPageConfigSection => s.type === "SEARCH_PAGE_CONFIG"
      );
      const faq = searchPage.sections.find((s): s is FaqSection => s.type === "FAQ");
      setOtherSections(
        searchPage.sections.filter((s) => s.type !== "SEARCH_PAGE_CONFIG" && s.type !== "FAQ")
      );
      if (cfg) setConfig({ ...DEFAULT_SEARCH_PAGE_CONFIG, ...cfg.payload });
      if (faq?.payload.items) setFaqs(faq.payload.items);

      const revRes = await fetch(`/api/admin/cms/pages/${searchPage.id}/revisions`, {
        cache: "no-store",
      });
      if (revRes.ok) {
        const revBody = await revRes.json();
        setRevisions(Array.isArray(revBody) ? revBody : revBody.items ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Search Page CMS.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const initializeSearchPage = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/cms/pages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: "search-page",
          title,
          summary,
          seoTitle,
          seoDescription,
          canonicalUrl: null,
          noIndex: false,
          sections: [
            {
              key: "search-page-config",
              type: "SEARCH_PAGE_CONFIG",
              heading: "Search Page Configuration",
              sortOrder: 0,
              isEnabled: true,
              assetId: null,
              payload: config,
            },
            {
              key: "search-page-faq",
              type: "FAQ",
              heading: "Search & Filter Questions",
              sortOrder: 1,
              isEnabled: true,
              assetId: null,
              payload: { items: faqs },
            },
          ],
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(errorText(body));
      setNotice("Initialized Search Page CMS record. Review settings and click Save & Publish.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not initialize Search Page CMS.");
    } finally {
      setBusy(false);
    }
  };

  const saveAndMaybePublish = async (publishAfter = false) => {
    if (!pageId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const cleanedFaqs = faqs.filter((f) => f.question.trim() && f.answer.trim());
      const sections: CmsPageInput["sections"] = [
        {
          key: "search-page-config",
          type: "SEARCH_PAGE_CONFIG",
          heading: "Search Page Configuration",
          sortOrder: 0,
          isEnabled: true,
          assetId: null,
          payload: config,
        },
        ...(cleanedFaqs.length > 0
          ? [
              {
                key: "search-page-faq",
                type: "FAQ" as const,
                heading: "Search & Filter Questions",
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
            slug: "search-page",
            title,
            summary,
            seoTitle,
            seoDescription,
            canonicalUrl: null,
            noIndex: false,
            sections,
          },
        }),
      });
      const saveBody = await saveRes.json();
      if (!saveRes.ok) throw new Error(errorText(saveBody));
      setVersion(saveBody.draftVersion);

      if (publishAfter) {
        const pubRes = await fetch(`/api/admin/cms/pages/${pageId}/publish`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expectedVersion: saveBody.draftVersion }),
        });
        const pubBody = await pubRes.json();
        if (!pubRes.ok) throw new Error(errorText(pubBody));
        setNotice(`Search Page CMS published at version ${pubBody.version}.`);
      } else {
        setNotice(`Search Page CMS draft saved at version ${saveBody.draftVersion}.`);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save Search Page CMS.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="p-8 text-sm text-muted-foreground">Loading Search Page CMS…</p>;
  }

  return (
    <div className="space-y-5">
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
            <CardTitle className="flex items-center gap-2 text-lg">
              <Search className="h-5 w-5 text-accent" />
              <span>Search Page CMS (/properties)</span>
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage search page headings, hero banner imagery, empty-state messaging, CTAs, SEO templates, and FAQs.
            </p>
          </div>
          {!pageId ? (
            <Button type="button" variant="accent" size="sm" disabled={busy} onClick={() => void initializeSearchPage()}>
              <Plus className="h-4 w-4" />
              <span>Initialize Search Page CMS</span>
            </Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button asChild type="button" variant="ghost" size="sm">
                <a href="/properties" target="_blank" rel="noreferrer">
                  <Eye className="h-4 w-4" />
                  <span>Preview Live Results</span>
                </a>
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void saveAndMaybePublish(false)}>
                <Save className="h-4 w-4" />
                <span>Save Draft</span>
              </Button>
              <Button type="button" variant="accent" size="sm" disabled={busy} onClick={() => void saveAndMaybePublish(true)}>
                <Send className="h-4 w-4" />
                <span>Save & Publish</span>
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-6 pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-heading-template" className="text-xs font-semibold">
                Heading Template ({"{purpose}"}, {"{category}"}, {"{type}"}, {"{location}"})
              </label>
              <Input id="cms-showcase-editors-heading-template"
                value={config.headingTemplate}
                onChange={(e) => setConfig((p) => ({ ...p, headingTemplate: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-seo-title-template" className="text-xs font-semibold">SEO Title Template</label>
              <Input id="cms-showcase-editors-seo-title-template"
                value={config.seoTitleTemplate ?? ""}
                onChange={(e) => setConfig((p) => ({ ...p, seoTitleTemplate: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-search-introduction-copy" className="text-xs font-semibold">Search Introduction Copy</label>
              <textarea id="cms-showcase-editors-search-introduction-copy"
                rows={2}
                value={config.introText}
                onChange={(e) => setConfig((p) => ({ ...p, introText: e.target.value }))}
                className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-seo-description-template" className="text-xs font-semibold">SEO Description Template</label>
              <Input id="cms-showcase-editors-seo-description-template"
                value={config.seoDescriptionTemplate ?? ""}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, seoDescriptionTemplate: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/30 p-4 lg:grid-cols-3">
            <div className="space-y-2 lg:col-span-2">
              <label className="text-xs font-semibold">Header Banner Image</label>
              <Select
                value={config.bannerImageUrl || "__none"}
                onValueChange={(v) =>
                  setConfig((p) => ({ ...p, bannerImageUrl: v === "__none" ? null : v }))
                }
              >
                <SelectTrigger aria-label="Header Banner Image">
                  <SelectValue placeholder="Choose curated real estate image" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">No custom banner image</SelectItem>
                  {MARKETPLACE_MEDIA_CATALOG.map((asset) => (
                    <SelectItem key={asset.id} value={asset.url}>
                      {asset.group}: {asset.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="space-y-1">
                <label htmlFor="cms-showcase-editors-banner-image-alt-text" className="text-xs font-semibold">Banner Image Alt Text</label>
                <Input id="cms-showcase-editors-banner-image-alt-text"
                  value={config.bannerImageAlt ?? ""}
                  onChange={(e) => setConfig((p) => ({ ...p, bannerImageAlt: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">OG Share Image</label>
                <Select
                  value={config.ogImageUrl || "__none"}
                  onValueChange={(v) =>
                    setConfig((p) => ({ ...p, ogImageUrl: v === "__none" ? null : v }))
                  }
                >
                  <SelectTrigger aria-label="OG Share Image">
                    <SelectValue placeholder="Choose curated OG share image" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Default site OG image</SelectItem>
                    {MARKETPLACE_MEDIA_CATALOG.map((asset) => (
                      <SelectItem key={`og-${asset.id}`} value={asset.url}>
                        {asset.group}: {asset.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-col justify-center">
              {config.bannerImageUrl ? (
                <div className="overflow-hidden rounded-xl border border-border bg-surface">
                  <MarketplaceImage
                    src={config.bannerImageUrl}
                    alt={config.bannerImageAlt || "Search banner preview"}
                    aspectClassName="aspect-[16/9]"
                    sizes="320px"
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/30 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-empty-state-title" className="text-xs font-semibold">Empty-State Title</label>
              <Input id="cms-showcase-editors-empty-state-title"
                value={config.emptyStateTitle ?? ""}
                onChange={(e) => setConfig((p) => ({ ...p, emptyStateTitle: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-cta-button-label" className="text-xs font-semibold">CTA Button Label</label>
              <Input id="cms-showcase-editors-cta-button-label"
                value={config.ctaButtonLabel ?? ""}
                onChange={(e) => setConfig((p) => ({ ...p, ctaButtonLabel: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-empty-state-guidance-copy" className="text-xs font-semibold">Empty-State Guidance Copy</label>
              <Input id="cms-showcase-editors-empty-state-guidance-copy"
                value={config.emptyStateBody ?? ""}
                onChange={(e) => setConfig((p) => ({ ...p, emptyStateBody: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-editorial-cta-heading" className="text-xs font-semibold">Editorial CTA Heading</label>
              <Input id="cms-showcase-editors-editorial-cta-heading"
                value={config.ctaTitle ?? ""}
                onChange={(e) => setConfig((p) => ({ ...p, ctaTitle: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cms-showcase-editors-cta-link-destination" className="text-xs font-semibold">CTA Link Destination</label>
              <Input id="cms-showcase-editors-cta-link-destination"
                value={config.ctaButtonHref ?? "/search?intent=projects"}
                onChange={(e) => setConfig((p) => ({ ...p, ctaButtonHref: e.target.value || null }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="cms-showcase-editors-editorial-cta-body-copy" className="text-xs font-semibold">Editorial CTA Body Copy</label>
              <Input id="cms-showcase-editors-editorial-cta-body-copy"
                value={config.ctaBody ?? ""}
                onChange={(e) => setConfig((p) => ({ ...p, ctaBody: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-surface-muted/20 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Search Page FAQs ({faqs.length})
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setFaqs((p) => [...p, { question: "New question", answer: "Helpful answer." }])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add FAQ</span>
              </Button>
            </div>
            {faqs.map((faq, idx) => (
              <div key={idx} className="grid gap-2 rounded-lg border border-border bg-surface p-3 sm:grid-cols-2">
                <Input
                  value={faq.question}
                  placeholder="Question"
                  onChange={(e) => {
                    const next = [...faqs];
                    next[idx] = { ...faq, question: e.target.value };
                    setFaqs(next);
                  }}
                />
                <div className="flex gap-2">
                  <Input
                    value={faq.answer}
                    placeholder="Answer"
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...faq, answer: e.target.value };
                      setFaqs(next);
                    }}
                  />
                  <Button
                    aria-label="Remove"
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="shrink-0 text-destructive"
                    onClick={() => setFaqs((p) => p.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={config.showBanner}
                onCheckedChange={(s) => setConfig((p) => ({ ...p, showBanner: Boolean(s) }))}
              />
              <span>Show Search Hero Banner</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={config.showFieldReadinessPanel}
                onCheckedChange={(s) =>
                  setConfig((p) => ({ ...p, showFieldReadinessPanel: Boolean(s) }))
                }
              />
              <span>Show Dynamic Filter Readiness Panel</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={config.showHelpSection}
                onCheckedChange={(s) => setConfig((p) => ({ ...p, showHelpSection: Boolean(s) }))}
              />
              <span>Show Search Help & FAQs</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={config.showCta}
                onCheckedChange={(s) => setConfig((p) => ({ ...p, showCta: Boolean(s) }))}
              />
              <span>Show Bottom Conversion CTA</span>
            </label>
          </div>

          {/* Category-Specific & Location-Specific Editorial Overrides */}
          <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/20 p-4 lg:grid-cols-2">
            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Category Intro Overrides
              </span>
              {["residential", "commercial", "pg-coliving", "land-plots"].map((slug) => (
                <div key={slug} className="space-y-1">
                  <label className="font-mono text-[11px] font-semibold text-muted-foreground">
                    {slug}
                  </label>
                  <Input
                    value={config.categoryDescriptions?.[slug] ?? ""}
                    placeholder={`Custom intro when filtering ${slug}…`}
                    onChange={(e) => {
                      const next = { ...(config.categoryDescriptions ?? {}) };
                      if (e.target.value.trim()) next[slug] = e.target.value;
                      else delete next[slug];
                      setConfig((p) => ({ ...p, categoryDescriptions: next }));
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Location Heading Overrides ({Object.keys(config.locationHeadings ?? {}).length})
              </span>
              {Object.entries(config.locationHeadings ?? {}).map(([slug, val]) => (
                <div key={slug} className="flex items-center gap-2 rounded-lg border border-border bg-surface p-2.5 text-xs">
                  <Badge variant="outline" className="font-mono">{slug}</Badge>
                  <span className="min-w-0 flex-1 truncate font-medium">{val.heading}</span>
                  <Button
                    aria-label="Remove"
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive"
                    onClick={() => {
                      const next = { ...(config.locationHeadings ?? {}) };
                      delete next[slug];
                      setConfig((p) => ({ ...p, locationHeadings: next }));
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              <div className="grid grid-cols-[120px_1fr_auto] gap-2">
                <Input
                  value={newLocSlug}
                  placeholder="city slug (gurugram)"
                  className="text-xs"
                  onChange={(e) => setNewLocSlug(e.target.value.toLowerCase())}
                />
                <Input
                  value={newLocHeading}
                  placeholder="Custom location heading…"
                  className="text-xs"
                  onChange={(e) => setNewLocHeading(e.target.value)}
                />
                <Button
                  aria-label="Add"
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!newLocSlug.trim() || !newLocHeading.trim()}
                  onClick={() => {
                    const slug = newLocSlug.trim();
                    const heading = newLocHeading.trim();
                    if (!slug || !heading) return;
                    setConfig((p) => ({
                      ...p,
                      locationHeadings: {
                        ...(p.locationHeadings ?? {}),
                        [slug]: { heading },
                      },
                    }));
                    setNewLocSlug("");
                    setNewLocHeading("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>

          {/* Revision History & Restore */}
          {pageId && revisions.length > 0 ? (
            <div className="space-y-2.5 rounded-xl border border-border bg-surface-muted/20 p-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Revision History & Restore ({revisions.length})
              </span>
              <div className="divide-y divide-border rounded-lg border border-border bg-surface">
                {revisions.slice(0, 6).map((rev) => (
                  <div key={rev.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">v{rev.revisionNumber}</Badge>
                      <span className="font-medium text-foreground">{rev.event}</span>
                      <span className="text-muted-foreground">
                        {new Date(rev.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      className="h-7 text-xs"
                      onClick={async () => {
                        setBusy(true);
                        setError("");
                        try {
                          const res = await fetch(
                            `/api/admin/cms/pages/${pageId}/revisions/${rev.id}/restore`,
                            {
                              method: "POST",
                              headers: { "content-type": "application/json" },
                              body: JSON.stringify({ expectedVersion: version }),
                            }
                          );
                          const body = await res.json();
                          if (!res.ok) throw new Error(errorText(body));
                          setNotice(`Restored revision v${rev.revisionNumber} to draft. Save & Publish to go live.`);
                          await load();
                        } catch (err) {
                          setError(err instanceof Error ? err.message : "Could not restore revision.");
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Restore to Draft
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
