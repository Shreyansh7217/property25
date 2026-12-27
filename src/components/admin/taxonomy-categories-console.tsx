"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderTree,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminPropertySubnav } from "@/components/admin/property-management-primitives";
import { TaxonomyIcon } from "@/components/property/taxonomy-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ALLOWED_TAXONOMY_ICONS,
  type ListingPurposeCodeValue,
  type TaxonomyStatusValue,
} from "@/validations/taxonomy";
import { cn } from "@/lib/utils/cn";

interface PurposeRecord {
  id: string;
  code: ListingPurposeCodeValue;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  enabled: boolean;
}

interface CategoryRecord {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  supportsNewProjects: boolean;
  displayOrder: number;
  status: TaxonomyStatusValue;
  isVisible: boolean;
  allowedPurposes: Array<{ purpose: PurposeRecord }>;
  _count: { propertyTypes: number; contextTypes: number; properties: number };
}

interface PropertyTypeRecord {
  id: string;
  categoryId: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  supportsNewProjects: boolean;
  schemaVersion: number;
  displayOrder: number;
  status: TaxonomyStatusValue;
  isVisible: boolean;
  category: { id: string; code: string; name: string; slug: string };
  displayContexts: Array<{ category: { id: string; code: string; name: string } }>;
  purposes: Array<{ purpose: PurposeRecord }>;
  _count: { fields: number; properties: number };
}

function toSlug(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toCode(input: string) {
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function StatusBadge({ status }: { status: TaxonomyStatusValue }) {
  if (status === "ACTIVE") {
    return <Badge variant="success">Active</Badge>;
  }
  if (status === "INACTIVE") {
    return <Badge variant="warning">Inactive</Badge>;
  }
  return <Badge variant="secondary">Archived</Badge>;
}

export function TaxonomyCategoriesConsole() {
  const [activeTab, setActiveTab] = React.useState<"categories" | "types" | "purposes">("categories");
  const [categories, setCategories] = React.useState<CategoryRecord[]>([]);
  const [types, setTypes] = React.useState<PropertyTypeRecord[]>([]);
  const [purposes, setPurposes] = React.useState<PurposeRecord[]>([]);

  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [typeCategoryFilter, setTypeCategoryFilter] = React.useState<string>("ALL");

  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [error, setError] = React.useState("");

  // Category drawer state
  const [catDrawerOpen, setCatDrawerOpen] = React.useState(false);
  const [editingCat, setEditingCat] = React.useState<CategoryRecord | null>(null);
  const [catForm, setCatForm] = React.useState({
    code: "",
    name: "",
    slug: "",
    description: "",
    icon: "Building2" as string,
    imageUrl: "",
    supportsNewProjects: false,
    displayOrder: 0,
    status: "ACTIVE" as TaxonomyStatusValue,
    isVisible: true,
    allowedPurposeCodes: ["BUY", "RENT"] as ListingPurposeCodeValue[],
  });

  // Property type drawer state
  const [typeDrawerOpen, setTypeDrawerOpen] = React.useState(false);
  const [editingType, setEditingType] = React.useState<PropertyTypeRecord | null>(null);
  const [typeForm, setTypeForm] = React.useState({
    categoryId: "",
    contextCategoryIds: [] as string[],
    code: "",
    name: "",
    slug: "",
    description: "",
    icon: "Building2" as string,
    imageUrl: "",
    supportsNewProjects: false,
    displayOrder: 0,
    status: "ACTIVE" as TaxonomyStatusValue,
    isVisible: true,
    allowedPurposeCodes: ["BUY", "RENT"] as ListingPurposeCodeValue[],
  });

  // Archive/Delete confirmation dialog
  const [confirmTarget, setConfirmTarget] = React.useState<{
    kind: "category" | "type";
    id: string;
    name: string;
    mode: "ARCHIVE" | "DELETE";
  } | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const catParams = new URLSearchParams({ pageSize: "100" });
      if (statusFilter !== "ALL") catParams.set("status", statusFilter);
      if (query.trim()) catParams.set("q", query.trim());

      const typeParams = new URLSearchParams({ pageSize: "100" });
      if (statusFilter !== "ALL") typeParams.set("status", statusFilter);
      if (typeCategoryFilter !== "ALL") typeParams.set("categoryId", typeCategoryFilter);
      if (query.trim()) typeParams.set("q", query.trim());

      const [catRes, typeRes, purposeRes] = await Promise.all([
        fetch(`/api/admin/taxonomy/categories?${catParams.toString()}`, { cache: "no-store" }),
        fetch(`/api/admin/taxonomy/types?${typeParams.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/taxonomy/purposes", { cache: "no-store" }),
      ]);

      const [catBody, typeBody, purposeBody] = await Promise.all([
        catRes.json(),
        typeRes.json(),
        purposeRes.json(),
      ]);

      if (!catRes.ok) throw new Error(catBody.message ?? "Failed to load categories.");
      if (!typeRes.ok) throw new Error(typeBody.message ?? "Failed to load property types.");
      if (!purposeRes.ok) throw new Error(purposeBody.message ?? "Failed to load purposes.");

      setCategories(catBody.items ?? []);
      setTypes(typeBody.items ?? []);
      setPurposes(purposeBody.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the categories.");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, typeCategoryFilter]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreateCategory = () => {
    setEditingCat(null);
    setCatForm({
      code: "",
      name: "",
      slug: "",
      description: "",
      icon: "Building2",
      imageUrl: "",
      supportsNewProjects: false,
      displayOrder: categories.length + 1,
      status: "ACTIVE",
      isVisible: true,
      allowedPurposeCodes: ["BUY", "RENT"],
    });
    setCatDrawerOpen(true);
  };

  const openEditCategory = (cat: CategoryRecord) => {
    setEditingCat(cat);
    setCatForm({
      code: cat.code,
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? "",
      icon: cat.icon ?? "Building2",
      imageUrl: cat.imageUrl ?? "",
      supportsNewProjects: cat.supportsNewProjects,
      displayOrder: cat.displayOrder,
      status: cat.status,
      isVisible: cat.isVisible,
      allowedPurposeCodes: cat.allowedPurposes.map((ap) => ap.purpose.code),
    });
    setCatDrawerOpen(true);
  };

  const submitCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...(editingCat ? {} : { code: catForm.code }),
        name: catForm.name,
        slug: catForm.slug,
        description: catForm.description || null,
        icon: catForm.icon || null,
        imageUrl: catForm.imageUrl.trim() || null,
        supportsNewProjects: catForm.supportsNewProjects,
        displayOrder: Number(catForm.displayOrder) || 0,
        status: catForm.status,
        isVisible: catForm.isVisible,
        allowedPurposeCodes: catForm.allowedPurposeCodes,
      };
      const url = editingCat
        ? `/api/admin/taxonomy/categories/${editingCat.id}`
        : "/api/admin/taxonomy/categories";
      const res = await fetch(url, {
        method: editingCat ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save category.");
      setCatDrawerOpen(false);
      setNotice(
        editingCat
          ? `Updated category "${body.name}".`
          : `Created category "${body.name}".`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save category.");
    } finally {
      setBusy(false);
    }
  };

  const toggleCategoryQuick = async (
    cat: CategoryRecord,
    patch: Partial<{ status: TaxonomyStatusValue; isVisible: boolean }>
  ) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/taxonomy/categories/${cat.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Failed to update category.");
      setNotice(`Updated "${cat.name}".`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const moveCategoryOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    setCategories(next);

    try {
      const res = await fetch("/api/admin/taxonomy/categories/reorder", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: next.map((c, idx) => ({ id: c.id, displayOrder: idx })),
        }),
      });
      if (!res.ok) throw new Error("Failed to save category ordering.");
      setNotice("Category display order saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reorder categories.");
      await loadAll();
    }
  };

  const openCreateType = () => {
    setEditingType(null);
    const defaultCat =
      typeCategoryFilter !== "ALL"
        ? categories.find((c) => c.id === typeCategoryFilter)
        : categories[0];
    setTypeForm({
      categoryId: defaultCat?.id ?? "",
      contextCategoryIds: [],
      code: "",
      name: "",
      slug: "",
      description: "",
      icon: "Building2",
      imageUrl: "",
      supportsNewProjects: false,
      displayOrder: types.length + 1,
      status: "ACTIVE",
      isVisible: true,
      allowedPurposeCodes:
        defaultCat?.allowedPurposes.map((ap) => ap.purpose.code) ?? ["BUY", "RENT"],
    });
    setTypeDrawerOpen(true);
  };

  const openEditType = (pt: PropertyTypeRecord) => {
    setEditingType(pt);
    setTypeForm({
      categoryId: pt.categoryId,
      contextCategoryIds: pt.displayContexts.map((ctx) => ctx.category.id),
      code: pt.code,
      name: pt.name,
      slug: pt.slug,
      description: pt.description ?? "",
      icon: pt.icon ?? "Building2",
      imageUrl: pt.imageUrl ?? "",
      supportsNewProjects: pt.supportsNewProjects,
      displayOrder: pt.displayOrder,
      status: pt.status,
      isVisible: pt.isVisible,
      allowedPurposeCodes: pt.purposes.map((p) => p.purpose.code),
    });
    setTypeDrawerOpen(true);
  };

  const submitPropertyType = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        categoryId: typeForm.categoryId,
        contextCategoryIds: typeForm.contextCategoryIds,
        ...(editingType ? {} : { code: typeForm.code }),
        name: typeForm.name,
        slug: typeForm.slug,
        description: typeForm.description || null,
        icon: typeForm.icon || null,
        imageUrl: typeForm.imageUrl.trim() || null,
        supportsNewProjects: typeForm.supportsNewProjects,
        displayOrder: Number(typeForm.displayOrder) || 0,
        status: typeForm.status,
        isVisible: typeForm.isVisible,
        allowedPurposeCodes: typeForm.allowedPurposeCodes,
      };
      const url = editingType
        ? `/api/admin/taxonomy/types/${editingType.id}`
        : "/api/admin/taxonomy/types";
      const res = await fetch(url, {
        method: editingType ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save property type.");
      setTypeDrawerOpen(false);
      setNotice(
        editingType
          ? `Updated property type "${body.name}".`
          : `Created property type "${body.name}".`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save property type.");
    } finally {
      setBusy(false);
    }
  };

  const toggleTypeQuick = async (
    pt: PropertyTypeRecord,
    patch: Partial<{ status: TaxonomyStatusValue; isVisible: boolean }>
  ) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/taxonomy/types/${pt.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Failed to update property type.");
      setNotice(`Updated "${pt.name}".`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const moveTypeOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= types.length) return;
    const next = [...types];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    setTypes(next);

    try {
      const res = await fetch("/api/admin/taxonomy/types/reorder", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: next.map((t, idx) => ({ id: t.id, displayOrder: idx })),
        }),
      });
      if (!res.ok) throw new Error("Failed to save type ordering.");
      setNotice("Property type ordering saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reorder property types.");
      await loadAll();
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const base =
        confirmTarget.kind === "category"
          ? `/api/admin/taxonomy/categories/${confirmTarget.id}`
          : `/api/admin/taxonomy/types/${confirmTarget.id}`;
      const res = await fetch(
        `${base}?mode=${confirmTarget.mode.toLowerCase()}`,
        { method: "DELETE" }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Operation failed.");
      setNotice(
        confirmTarget.mode === "DELETE"
          ? `Deleted "${confirmTarget.name}".`
          : `Archived "${confirmTarget.name}" and hid it from public selection.`
      );
      setConfirmTarget(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const togglePurpose = async (purpose: PurposeRecord) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/taxonomy/purposes/${purpose.id}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: purpose.name,
          description: purpose.description,
          displayOrder: purpose.displayOrder,
          enabled: !purpose.enabled,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not update purpose.");
      setNotice(
        `${purpose.name} is now ${body.enabled ? "enabled" : "disabled"}.`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Property Categories & Types"
      eyebrow="Property Operations"
      description="Categories, property types, where they show and what they can be listed for."
      actions={
        <>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/properties/field-configurations">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Field Attributes</span>
            </Link>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={openCreateCategory}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Category</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreateType}
            className="gap-1 bg-burgundy-700 text-white hover:bg-burgundy-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Property Type</span>
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <AdminPropertySubnav active="catalog" />
        {error ? (
          <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        {/* Summary Metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <AdminMetricCard
            label="Active Categories"
            value={categories.filter((c) => c.status === "ACTIVE").length}
            supportingText="Main property categories"
            icon={<FolderTree className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
          />
          <AdminMetricCard
            label="Active Property Subtypes"
            value={types.filter((t) => t.status === "ACTIVE").length}
            supportingText="Mapped to dynamic posting schemas"
            icon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
          />
          <AdminMetricCard
            label="Enabled Listing Purposes"
            value={purposes.filter((p) => p.enabled).length}
            supportingText={purposes.filter((p) => p.enabled).map((p) => p.name).join(" • ") || "None"}
            icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            tone="success"
          />
        </div>

        {/* Search & Status Filters */}
        <Card>
          <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_180px_220px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search category or type by name, slug, or code..."
                className="h-10 pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger aria-label="Filter by taxonomy status" className="h-10">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeCategoryFilter} onValueChange={setTypeCategoryFilter}>
              <SelectTrigger aria-label="Filter subtypes by category" className="h-10">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Main Management Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
          <TabsList>
            <TabsTrigger value="categories">
              Categories ({categories.length})
            </TabsTrigger>
            <TabsTrigger value="types">
              Property Types ({types.length})
            </TabsTrigger>
            <TabsTrigger value="purposes">
              Listing Purposes ({purposes.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Categories Table */}
          <TabsContent value="categories" className="mt-4">
            <Card>
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-base">Primary Property Categories</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table role="table" className="p25-card-table w-full min-w-[820px] text-left text-sm">
                    <thead className="border-b border-border bg-surface-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Slug</th>
                        <th className="px-4 py-3">Types</th>
                        <th className="px-4 py-3">Eligible Purposes</th>
                        <th className="px-4 py-3">Visibility</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup" className="divide-y divide-border">
                      {loading ? (
                        <tr role="row">
                          <td role="cell" colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                            Loading property categories…
                          </td>
                        </tr>
                      ) : categories.length === 0 ? (
                        <tr role="row">
                          <td role="cell" colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                            No categories found. Seed the database or create a category.
                          </td>
                        </tr>
                      ) : (
                        categories.map((cat, idx) => (
                          <tr role="row" key={cat.id} className="hover:bg-surface-muted/30">
                            <td role="cell" className="px-4 py-3.5">
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  disabled={idx === 0 || busy}
                                  aria-label={`Move ${cat.name} up`}
                                  onClick={() => void moveCategoryOrder(idx, -1)}
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  disabled={idx === categories.length - 1 || busy}
                                  aria-label={`Move ${cat.name} down`}
                                  onClick={() => void moveCategoryOrder(idx, 1)}
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                            <td role="cell" data-label="Category" className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-muted text-accent">
                                  <TaxonomyIcon name={cat.icon} className="h-4 w-4" />
                                </div>
                                <div>
                                  <p className="font-semibold text-foreground">{cat.name}</p>
                                  <p className="font-mono text-[11px] text-muted-foreground">
                                    {cat.code}
                                    {cat.supportsNewProjects ? " • New Projects Ready" : ""}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td role="cell" data-label="Slug" className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                              {cat.slug}
                            </td>
                            <td role="cell" data-label="Types" className="px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setTypeCategoryFilter(cat.id);
                                  setActiveTab("types");
                                }}
                                className="font-semibold text-accent hover:underline"
                              >
                                {cat._count.propertyTypes} subtypes
                              </button>
                            </td>
                            <td role="cell" data-label="Eligible Purposes" className="px-4 py-3.5">
                              <div className="flex flex-wrap gap-1">
                                {cat.allowedPurposes.map((ap) => (
                                  <Badge key={ap.purpose.id} variant="outline" className="text-[10px]">
                                    {ap.purpose.name}
                                  </Badge>
                                ))}
                              </div>
                            </td>
                            <td role="cell" data-label="Visibility" className="px-4 py-3.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={busy}
                                onClick={() =>
                                  void toggleCategoryQuick(cat, { isVisible: !cat.isVisible })
                                }
                                className="h-8 gap-1.5 text-xs"
                              >
                                {cat.isVisible ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5 text-success" />
                                    <span>Visible</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                                    <span>Hidden</span>
                                  </>
                                )}
                              </Button>
                            </td>
                            <td role="cell" data-label="Status" className="px-4 py-3.5">
                              <StatusBadge status={cat.status} />
                            </td>
                            <td role="cell" className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2.5 text-xs"
                                  onClick={() => openEditCategory(cat)}
                                >
                                  <Pencil className="mr-1 h-3.5 w-3.5" />
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2.5 text-xs"
                                  disabled={busy}
                                  onClick={() =>
                                    void toggleCategoryQuick(cat, {
                                      status: cat.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                                    })
                                  }
                                >
                                  {cat.status === "ACTIVE" ? "Disable" : "Enable"}
                                </Button>
                                <Button
                                  aria-label="Archive"
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
                                  onClick={() =>
                                    setConfirmTarget({
                                      kind: "category",
                                      id: cat.id,
                                      name: cat.name,
                                      mode: "ARCHIVE",
                                    })
                                  }
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: Property Types Table */}
          <TabsContent value="types" className="mt-4">
            <Card>
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-base">Property Subtypes</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table role="table" className="p25-card-table w-full min-w-[920px] text-left text-sm">
                    <thead className="border-b border-border bg-surface-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Subtype</th>
                        <th className="px-4 py-3">Primary Category & Contexts</th>
                        <th className="px-4 py-3">Purposes</th>
                        <th className="px-4 py-3">Fields</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup" className="divide-y divide-border">
                      {loading ? (
                        <tr role="row">
                          <td role="cell" colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                            Loading property subtypes…
                          </td>
                        </tr>
                      ) : types.length === 0 ? (
                        <tr role="row">
                          <td role="cell" colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                            No property subtypes match the current filters.
                          </td>
                        </tr>
                      ) : (
                        types.map((pt, idx) => (
                          <tr role="row" key={pt.id} className="hover:bg-surface-muted/30">
                            <td role="cell" className="px-4 py-3.5">
                              <div className="flex items-center gap-1">
                                <Button
                                  aria-label="Move up"
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  disabled={idx === 0 || busy}
                                  onClick={() => void moveTypeOrder(idx, -1)}
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  aria-label="Move down"
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  disabled={idx === types.length - 1 || busy}
                                  onClick={() => void moveTypeOrder(idx, 1)}
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                            <td role="cell" data-label="Subtype" className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-muted text-accent">
                                  <TaxonomyIcon name={pt.icon} className="h-4 w-4" />
                                </div>
                                <div>
                                  <p className="font-semibold text-foreground">{pt.name}</p>
                                  <p className="font-mono text-[11px] text-muted-foreground">
                                    {pt.code} · /{pt.slug}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td role="cell" data-label="Primary Category & Contexts" className="px-4 py-3.5">
                              <div className="flex flex-wrap items-center gap-1">
                                <Badge variant="secondary" className="text-[11px]">
                                  {pt.category.name}
                                </Badge>
                                {pt.displayContexts.map((ctx) => (
                                  <Badge key={ctx.category.id} variant="outline" className="text-[10px]">
                                    +{ctx.category.name}
                                  </Badge>
                                ))}
                              </div>
                            </td>
                            <td role="cell" data-label="Purposes" className="px-4 py-3.5">
                              <div className="flex flex-wrap gap-1">
                                {pt.purposes.map((p) => (
                                  <Badge key={p.purpose.id} variant="outline" className="text-[10px]">
                                    {p.purpose.name}
                                  </Badge>
                                ))}
                              </div>
                            </td>
                            <td role="cell" data-label="Fields" className="px-4 py-3.5">
                              <Link
                                href={`/admin/properties/field-configurations?typeId=${encodeURIComponent(pt.id)}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                              >
                                <SlidersHorizontal className="h-3 w-3" />
                                <span>{pt._count.fields} fields (v{pt.schemaVersion})</span>
                              </Link>
                            </td>
                            <td role="cell" data-label="Status" className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5">
                                <StatusBadge status={pt.status} />
                                {!pt.isVisible ? (
                                  <Badge variant="outline" className="text-[10px]">
                                    Hidden
                                  </Badge>
                                ) : null}
                              </div>
                            </td>
                            <td role="cell" className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2.5 text-xs"
                                  onClick={() => openEditType(pt)}
                                >
                                  <Pencil className="mr-1 h-3.5 w-3.5" />
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2.5 text-xs"
                                  disabled={busy}
                                  onClick={() =>
                                    void toggleTypeQuick(pt, {
                                      status: pt.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                                    })
                                  }
                                >
                                  {pt.status === "ACTIVE" ? "Disable" : "Enable"}
                                </Button>
                                <Button
                                  aria-label="Archive"
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
                                  onClick={() =>
                                    setConfirmTarget({
                                      kind: "type",
                                      id: pt.id,
                                      name: pt.name,
                                      mode: "ARCHIVE",
                                    })
                                  }
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: Listing Purposes */}
          <TabsContent value="purposes" className="mt-4">
            <div className="grid gap-4 md:grid-cols-3">
              {purposes.map((purpose) => (
                <Card key={purpose.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="font-mono text-xs">
                        {purpose.code}
                      </Badge>
                      <Badge variant={purpose.enabled ? "success" : "secondary"}>
                        {purpose.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                    <CardTitle className="pt-2 text-lg">{purpose.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {purpose.description}
                    </p>
                    <Button
                      type="button"
                      variant={purpose.enabled ? "outline" : "accent"}
                      size="sm"
                      disabled={busy}
                      onClick={() => void togglePurpose(purpose)}
                    >
                      {purpose.enabled ? "Disable Purpose" : "Enable Purpose"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Category Create / Edit Drawer */}
      <Sheet open={catDrawerOpen} onOpenChange={setCatDrawerOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>
              {editingCat ? `Edit Category: ${editingCat.name}` : "Create Property Category"}
            </SheetTitle>
            <SheetDescription>
              Name, visibility and what listings in it can be for.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={submitCategory} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="taxonomy-categories-console-category-name" className="text-xs font-semibold text-foreground">Category Name</label>
                <Input id="taxonomy-categories-console-category-name"
                  required
                  value={catForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setCatForm((prev) => ({
                      ...prev,
                      name,
                      ...(editingCat
                        ? {}
                        : { slug: toSlug(name), code: toCode(name) }),
                    }));
                  }}
                  placeholder="e.g., Residential"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="taxonomy-categories-console-canonical-code" className="text-xs font-semibold text-foreground">Canonical Code</label>
                <Input id="taxonomy-categories-console-canonical-code"
                  required
                  disabled={Boolean(editingCat)}
                  value={catForm.code}
                  onChange={(e) =>
                    setCatForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="RESIDENTIAL"
                  className="font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taxonomy-categories-console-seo-slug" className="text-xs font-semibold text-foreground">SEO Slug</label>
              <Input id="taxonomy-categories-console-seo-slug"
                required
                value={catForm.slug}
                onChange={(e) =>
                  setCatForm((prev) => ({ ...prev, slug: toSlug(e.target.value) }))
                }
                placeholder="residential"
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taxonomy-categories-console-description" className="text-xs font-semibold text-foreground">Description</label>
              <textarea id="taxonomy-categories-console-description"
                rows={3}
                value={catForm.description}
                onChange={(e) =>
                  setCatForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Icon</label>
                <Select
                  value={catForm.icon}
                  onValueChange={(v) => setCatForm((prev) => ({ ...prev, icon: v }))}
                >
                  <SelectTrigger aria-label="Icon">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALLOWED_TAXONOMY_ICONS.map((icon) => (
                      <SelectItem key={icon} value={icon}>
                        {icon}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Status</label>
                <Select
                  value={catForm.status}
                  onValueChange={(v) =>
                    setCatForm((prev) => ({ ...prev, status: v as TaxonomyStatusValue }))
                  }
                >
                  <SelectTrigger aria-label="Status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taxonomy-categories-console-optional-image-url-https-or-images" className="text-xs font-semibold text-foreground">
                Optional Image URL (HTTPS or /images/...)
              </label>
              <Input id="taxonomy-categories-console-optional-image-url-https-or-images"
                value={catForm.imageUrl}
                onChange={(e) =>
                  setCatForm((prev) => ({ ...prev, imageUrl: e.target.value }))
                }
                placeholder="https://..."
              />
            </div>

            <div className="space-y-2 rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <span className="block text-xs font-semibold text-foreground">
                Eligible Listing Purposes
              </span>
              <div className="flex flex-wrap gap-4">
                {(["BUY", "RENT", "LEASE"] as const).map((code) => {
                  const checked = catForm.allowedPurposeCodes.includes(code);
                  return (
                    <label key={code} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(state) => {
                          setCatForm((prev) => {
                            const next = state
                              ? Array.from(new Set([...prev.allowedPurposeCodes, code]))
                              : prev.allowedPurposeCodes.filter((c) => c !== code);
                            return { ...prev, allowedPurposeCodes: next };
                          });
                        }}
                      />
                      <span>{code}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={catForm.isVisible}
                  onCheckedChange={(s) =>
                    setCatForm((prev) => ({ ...prev, isVisible: Boolean(s) }))
                  }
                />
                <span>Visible on public discovery & navigation</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={catForm.supportsNewProjects}
                  onCheckedChange={(s) =>
                    setCatForm((prev) => ({
                      ...prev,
                      supportsNewProjects: Boolean(s),
                    }))
                  }
                />
                <span>Eligible for New Projects builder directory integration</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCatDrawerOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={busy}>
                {editingCat ? "Save Changes" : "Create Category"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Property Type Create / Edit Drawer */}
      <Sheet open={typeDrawerOpen} onOpenChange={setTypeDrawerOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>
              {editingType ? `Edit Type: ${editingType.name}` : "Create Property Subtype"}
            </SheetTitle>
            <SheetDescription>
              Its main category, other categories it also shows in, and what it can be listed for.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={submitPropertyType} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Primary Category</label>
              <Select
                value={typeForm.categoryId}
                onValueChange={(v) =>
                  setTypeForm((prev) => ({
                    ...prev,
                    categoryId: v,
                    contextCategoryIds: prev.contextCategoryIds.filter((c) => c !== v),
                  }))
                }
              >
                <SelectTrigger aria-label="Primary Category">
                  <SelectValue placeholder="Select Primary Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="taxonomy-categories-console-subtype-name" className="text-xs font-semibold text-foreground">Subtype Name</label>
                <Input id="taxonomy-categories-console-subtype-name"
                  required
                  value={typeForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setTypeForm((prev) => ({
                      ...prev,
                      name,
                      ...(editingType
                        ? {}
                        : { slug: toSlug(name), code: toCode(name) }),
                    }));
                  }}
                  placeholder="e.g., Serviced Apartment"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="taxonomy-categories-console-canonical-code-2" className="text-xs font-semibold text-foreground">Canonical Code</label>
                <Input id="taxonomy-categories-console-canonical-code-2"
                  required
                  disabled={Boolean(editingType)}
                  value={typeForm.code}
                  onChange={(e) =>
                    setTypeForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="SERVICED_APARTMENT"
                  className="font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taxonomy-categories-console-seo-slug-2" className="text-xs font-semibold text-foreground">SEO Slug</label>
              <Input id="taxonomy-categories-console-seo-slug-2"
                required
                value={typeForm.slug}
                onChange={(e) =>
                  setTypeForm((prev) => ({ ...prev, slug: toSlug(e.target.value) }))
                }
                placeholder="serviced-apartment"
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taxonomy-categories-console-description-2" className="text-xs font-semibold text-foreground">Description</label>
              <textarea id="taxonomy-categories-console-description-2"
                rows={3}
                value={typeForm.description}
                onChange={(e) =>
                  setTypeForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-2 rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <span className="block text-xs font-semibold text-foreground">
                Additional Display Context Categories (Optional)
              </span>
              <p className="text-[11px] text-muted-foreground">
                Also show this type under other categories, e.g. Residential Plot under Residential.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {categories
                  .filter((c) => c.id !== typeForm.categoryId)
                  .map((cat) => {
                    const checked = typeForm.contextCategoryIds.includes(cat.id);
                    return (
                      <label key={cat.id} className="flex items-center gap-2 text-xs">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(s) =>
                            setTypeForm((prev) => ({
                              ...prev,
                              contextCategoryIds: s
                                ? [...prev.contextCategoryIds, cat.id]
                                : prev.contextCategoryIds.filter((id) => id !== cat.id),
                            }))
                          }
                        />
                        <span>{cat.name}</span>
                      </label>
                    );
                  })}
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <span className="block text-xs font-semibold text-foreground">
                Eligible Listing Purposes
              </span>
              <div className="flex flex-wrap gap-4">
                {(["BUY", "RENT", "LEASE"] as const).map((code) => {
                  const checked = typeForm.allowedPurposeCodes.includes(code);
                  return (
                    <label key={code} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(state) => {
                          setTypeForm((prev) => {
                            const next = state
                              ? Array.from(new Set([...prev.allowedPurposeCodes, code]))
                              : prev.allowedPurposeCodes.filter((c) => c !== code);
                            return { ...prev, allowedPurposeCodes: next };
                          });
                        }}
                      />
                      <span>{code}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Icon</label>
                <Select
                  value={typeForm.icon}
                  onValueChange={(v) => setTypeForm((prev) => ({ ...prev, icon: v }))}
                >
                  <SelectTrigger aria-label="Icon">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALLOWED_TAXONOMY_ICONS.map((icon) => (
                      <SelectItem key={icon} value={icon}>
                        {icon}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Status</label>
                <Select
                  value={typeForm.status}
                  onValueChange={(v) =>
                    setTypeForm((prev) => ({ ...prev, status: v as TaxonomyStatusValue }))
                  }
                >
                  <SelectTrigger aria-label="Status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={typeForm.isVisible}
                  onCheckedChange={(s) =>
                    setTypeForm((prev) => ({ ...prev, isVisible: Boolean(s) }))
                  }
                />
                <span>Visible on public category discovery</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={typeForm.supportsNewProjects}
                  onCheckedChange={(s) =>
                    setTypeForm((prev) => ({
                      ...prev,
                      supportsNewProjects: Boolean(s),
                    }))
                  }
                />
                <span>Can be used for units in new projects</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTypeDrawerOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={busy}>
                {editingType ? "Save Changes" : "Create Property Type"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Archive / Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Archive or Delete &ldquo;{confirmTarget?.name}&rdquo;
            </DialogTitle>
            <DialogDescription>
              Archiving hides it from new listings and keeps old ones working. It can be deleted only when no listing or type uses it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (confirmTarget) {
                  setConfirmTarget({ ...confirmTarget, mode: "DELETE" });
                }
              }}
              className={cn(confirmTarget?.mode === "DELETE" && "hidden")}
            >
              Delete Permanently
            </Button>
            <Button
              type="button"
              variant={confirmTarget?.mode === "DELETE" ? "destructive" : "accent"}
              disabled={busy}
              onClick={() => void executeConfirmAction()}
            >
              {confirmTarget?.mode === "DELETE"
                ? "Confirm Permanent Delete"
                : "Confirm Archive"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
