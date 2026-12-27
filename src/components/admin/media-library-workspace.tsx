"use client";

import * as React from "react";
import {
  Check,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  AdminDataTablePagination,
  AdminEmptyState,
  AdminSlideDrawer,
} from "@/components/admin/admin-primitives";
import { MediaDetailInspector } from "@/components/media/media-detail-inspector";
import { OptimizedMediaImage } from "@/components/media/optimized-media";
import {
  formatBytesReadable,
  type MediaAssetDto,
  type MediaFolderDto,
  type MediaTagDto,
} from "@/components/media/media-types";

type SimpleMediaFilter = "ALL" | "IMAGES" | "VIDEOS" | "DOCUMENTS" | "ARCHIVED";
type MediaSortBy = "newest" | "oldest" | "name" | "size" | "usage";

export function MediaLibraryWorkspace({
  canPermanentDelete = false,
}: {
  canPermanentDelete?: boolean;
}) {
  const [assets, setAssets] = React.useState<MediaAssetDto[]>([]);
  const [totalCount, setTotalCount] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);

  const [folders, setFolders] = React.useState<MediaFolderDto[]>([]);
  const [tags, setTags] = React.useState<MediaTagDto[]>([]);
  const [storageLabel, setStorageLabel] = React.useState<string>("");
  const [cloudinaryReady, setCloudinaryReady] = React.useState<boolean>(false);

  const [filter, setFilter] = React.useState<SimpleMediaFilter>("ALL");
  const [sortBy, setSortBy] = React.useState<MediaSortBy>("newest");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");

  const [dragActive, setDragActive] = React.useState(false);
  const [uploadingFiles, setUploadingFiles] = React.useState<string[]>([]);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [busyAssetId, setBusyAssetId] = React.useState<string | null>(null);
  const [editingAsset, setEditingAsset] = React.useState<MediaAssetDto | null>(null);

  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCatalogs = React.useCallback(async () => {
    try {
      const [fRes, tRes, oRes] = await Promise.all([
        fetch("/api/media/folders?scopeMode=ADMIN_LIBRARY", { cache: "no-store" }),
        fetch("/api/media/tags", { cache: "no-store" }),
        fetch("/api/admin/media/overview", { cache: "no-store" }),
      ]);
      const [fJson, tJson, oJson] = await Promise.all([
        fRes.json().catch(() => ({})),
        tRes.json().catch(() => ({})),
        oRes.json().catch(() => ({})),
      ]);
      if (fRes.ok && fJson?.data?.items) setFolders(fJson.data.items);
      if (tRes.ok && tJson?.data?.items) setTags(tJson.data.items);
      if (oRes.ok && oJson?.data?.storageStatus) {
        setStorageLabel(oJson.data.storageStatus.modeLabel ?? "");
        setCloudinaryReady(Boolean(oJson.data.storageStatus.cloudinaryConfigured));
      }
    } catch {
      // Ignore in offline tests
    }
  }, []);

  const loadAssets = React.useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          scopeMode: "ADMIN_LIBRARY",
          page: String(page),
          pageSize: "24",
          sortBy,
          status: filter === "ARCHIVED" ? "ARCHIVED" : "AVAILABLE",
        });
        if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
        if (filter === "IMAGES") params.set("type", "IMAGE");
        else if (filter === "VIDEOS") params.set("type", "VIDEO");
        else if (filter === "DOCUMENTS") params.set("type", "DOCUMENT");

        const res = await fetch(`/api/media/assets?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const json = await res.json();
        if (res.ok && json?.data) {
          setAssets(json.data.items ?? []);
          setTotalCount(json.data.totalCount ?? 0);
          setTotalPages(Math.max(1, json.data.totalPages ?? 1));
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      } finally {
        setLoading(false);
      }
    },
    [page, filter, sortBy, debouncedQuery]
  );

  React.useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  React.useEffect(() => {
    const controller = new AbortController();
    void loadAssets(controller.signal);
    return () => controller.abort();
  }, [loadAssets]);

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setError(null);
    setNotice(null);
    setUploadingFiles(files.map((f) => f.name));

    let uploadedCount = 0;
    const failures: string[] = [];

    for (const file of files) {
      try {
        const lowerMime = file.type.toLowerCase();
        const isVideo = lowerMime.startsWith("video/");
        const isPdf = lowerMime === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        const purpose = isVideo
          ? "PROPERTY_VIDEO"
          : isPdf
            ? "BROCHURE"
            : "CMS_CONTENT_IMAGE";

        const form = new FormData();
        form.append("file", file);
        form.append("purpose", purpose);
        form.append("altText", file.name.replace(/\.[^.]+$/, ""));

        const res = await fetch("/api/media/assets", {
          method: "POST",
          body: form,
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json?.data) {
          failures.push(`${file.name}: ${json?.error?.message ?? json?.message ?? "Upload failed"}`);
        } else {
          uploadedCount += 1;
        }
      } catch {
        failures.push(`${file.name}: Network error`);
      }
    }

    setUploadingFiles([]);
    if (uploadedCount > 0) {
      setNotice(`Uploaded ${uploadedCount} file${uploadedCount === 1 ? "" : "s"} successfully!`);
      setFilter("ALL");
      setPage(1);
      await loadAssets();
    }
    if (failures.length > 0) {
      setError(failures.join(" · "));
    }
  }

  async function handleQuickDelete(asset: MediaAssetDto) {
    setBusyAssetId(asset.id);
    setError(null);
    setNotice(null);
    try {
      const canTryHardDelete =
        canPermanentDelete &&
        !asset.isDemoAsset &&
        asset.provider !== "SYSTEM_STATIC" &&
        asset.usageCount === 0;

      if (canTryHardDelete) {
        const delRes = await fetch(`/api/media/assets/${asset.id}`, { method: "DELETE" });
        if (delRes.ok) {
          setAssets((prev) => prev.filter((a) => a.id !== asset.id));
          setTotalCount((c) => Math.max(0, c - 1));
          setConfirmDeleteId(null);
          setNotice(`Deleted "${asset.displayName}".`);
          return;
        }
      }

      // If asset is system/in-use, archive it smoothly so it disappears from active gallery
      const archRes = await fetch(`/api/media/assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ARCHIVE" }),
      });
      const archJson = await archRes.json().catch(() => ({}));
      if (!archRes.ok) {
        throw new Error(archJson?.error?.message ?? archJson?.message ?? "Could not delete this file.");
      }
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
      setTotalCount((c) => Math.max(0, c - 1));
      setConfirmDeleteId(null);
      setNotice(`Removed "${asset.displayName}" from active media (moved to Trash).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete file.");
    } finally {
      setBusyAssetId(null);
    }
  }

  async function handleRestore(asset: MediaAssetDto) {
    setBusyAssetId(asset.id);
    setError(null);
    try {
      const res = await fetch(`/api/media/assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RESTORE" }),
      });
      if (res.ok) {
        setAssets((prev) => prev.filter((a) => a.id !== asset.id));
        setNotice(`Restored "${asset.displayName}" to active media.`);
      }
    } finally {
      setBusyAssetId(null);
    }
  }

  function handleCopyLink(asset: MediaAssetDto) {
    const fullUrl =
      asset.publicUrl.startsWith("http") || typeof window === "undefined"
        ? asset.publicUrl
        : `${window.location.origin}${asset.publicUrl}`;
    void navigator.clipboard?.writeText(fullUrl);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  async function openEditDrawer(asset: MediaAssetDto) {
    setEditingAsset(asset);
    try {
      const res = await fetch(`/api/media/assets/${asset.id}`, { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json?.data) setEditingAsset(json.data);
    } catch {
      // keep summary
    }
  }

  return (
    <div className="space-y-5">
      {/* 1-Click Direct Drag & Drop Upload Box */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            void uploadFiles(e.dataTransfer.files);
          }
        }}
        className={`flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-dashed p-6 text-center transition sm:flex-row sm:text-left ${
          dragActive
            ? "border-accent bg-accent-subtle/60"
            : "border-slate-300 bg-surface hover:border-accent/60"
        }`}
      >
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent">
            {uploadingFiles.length > 0 ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <UploadCloud className="h-6 w-6" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="font-display text-lg font-bold text-foreground">
                Upload Images, Videos or PDFs
              </h2>
              {storageLabel ? (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    cloudinaryReady
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-burgundy-50 text-burgundy-700"
                  }`}
                >
                  {cloudinaryReady ? "Cloudinary CDN Live" : "Local Storage Active"}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {uploadingFiles.length > 0
                ? `Uploading ${uploadingFiles.join(", ")}...`
                : "Drag & drop JPG, PNG, WebP, MP4, WebM, or PDF files here — or click Choose Files."}
            </p>
          </div>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf"
            onChange={(e) => {
              if (e.target.files?.length) void uploadFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingFiles.length > 0}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-burgundy-700 px-5 text-sm font-semibold text-white shadow-subtle transition hover:bg-burgundy-800 disabled:opacity-50"
          >
            <UploadCloud className="h-4 w-4" />
            <span>{uploadingFiles.length > 0 ? "Uploading..." : "Choose Files"}</span>
          </button>
        </div>
      </div>

      {notice ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </div>
      ) : null}

      {/* Filter Pills + Search + Sort + Grid/List Toggle */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-subtle lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: "ALL", label: "All Media" },
              { key: "IMAGES", label: "Images" },
              { key: "VIDEOS", label: "Videos" },
              { key: "DOCUMENTS", label: "PDFs" },
              { key: "ARCHIVED", label: "Trash / Hidden" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setFilter(item.key);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                filter === item.key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              aria-label="Search uploaded media"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by file name..."
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-8 text-xs outline-none focus:border-accent sm:h-9"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Clear media search"
                onClick={() => setSearchInput("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <select
            aria-label="Sort media assets"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as MediaSortBy);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-accent"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name (A–Z)</option>
            <option value="size">Largest File</option>
            <option value="usage">Most Used</option>
          </select>

          <div
            role="group"
            aria-label="Media layout view"
            className="inline-flex rounded-lg border border-border bg-section p-0.5"
          >
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={`rounded-md p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-surface text-primary shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className={`rounded-md p-1.5 transition ${
                viewMode === "list"
                  ? "bg-surface text-primary shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Media Gallery Grid or Enterprise List View */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-border bg-surface-muted"
            />
          ))}
        </div>
      ) : assets.length === 0 ? (
        <AdminEmptyState
          icon={ImageIcon}
          title={filter === "ARCHIVED" ? "Trash is empty" : "No files found"}
          description={
            filter === "ARCHIVED"
              ? "Deleted or hidden files appear here until permanently removed or restored."
              : "Click Choose Files above to upload images, videos, or brochures — or clear active search filters."
          }
          primaryAction={
            filter !== "ARCHIVED"
              ? { label: "Choose Files", onClick: () => fileInputRef.current?.click() }
              : undefined
          }
          secondaryAction={
            searchInput || filter !== "ALL"
              ? {
                  label: "Reset Filters",
                  onClick: () => {
                    setSearchInput("");
                    setFilter("ALL");
                    setPage(1);
                  },
                }
              : undefined
          }
        />
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
          <div className="overflow-x-auto">
            <table role="table" className="p25-card-table w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="border-b border-border bg-section/60 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Asset</th>
                  <th className="px-4 py-3">Format &amp; Size</th>
                  <th className="px-4 py-3">Accessibility &amp; Usage</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-border">
                {assets.map((asset) => {
                  const isImg =
                    asset.type === "IMAGE" || asset.type === "LOGO" || asset.type === "FAVICON";
                  const isBusy = busyAssetId === asset.id;
                  const isConfirming = confirmDeleteId === asset.id;

                  return (
                    <tr role="row" key={asset.id} className="transition-colors hover:bg-section/40">
                      <td role="cell" className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-slate-100">
                            {isImg ? (
                              <OptimizedMediaImage
                                src={asset.publicUrl}
                                alt={asset.altText || asset.displayName}
                                variant="tinyThumb"
                                sizes="64px"
                              />
                            ) : asset.type === "VIDEO" ? (
                              <div className="flex h-full w-full items-center justify-center bg-slate-900 text-blue-300">
                                <Film className="h-4 w-4" aria-hidden="true" />
                              </div>
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-rose-50 text-rose-700">
                                <FileText className="h-4 w-4" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-primary" title={asset.displayName}>
                              {asset.displayName}
                            </p>
                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                              {asset.publicUrl}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td role="cell" data-label="Format & Size" className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {asset.format?.toUpperCase() ?? asset.type}
                        </span>{" "}
                        · {formatBytesReadable(asset.sizeBytes)}
                      </td>
                      <td role="cell" data-label="Accessibility & Usage" className="px-4 py-3 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-section px-2 py-0.5 font-medium text-muted-foreground">
                            {asset.usageCount} {asset.usageCount === 1 ? "ref" : "refs"}
                          </span>
                          {isImg && !asset.altText?.trim() ? (
                            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              Missing alt text
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td role="cell" className="whitespace-nowrap px-4 py-3 text-right">
                        {filter === "ARCHIVED" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRestore(asset)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-muted"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Restore
                          </button>
                        ) : isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleQuickDelete(asset)}
                              className="rounded-lg bg-destructive px-2.5 py-1.5 text-xs font-bold text-white"
                            >
                              {isBusy ? "Deleting..." : "Confirm"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-border px-2 py-1.5 text-xs font-semibold text-muted-foreground"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyLink(asset)}
                              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-muted"
                            >
                              {copiedId === asset.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" /> Copy
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void openEditDrawer(asset)}
                              aria-label={`Edit ${asset.displayName}`}
                              className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(asset.id)}
                              aria-label={`Delete ${asset.displayName}`}
                              className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {assets.map((asset) => {
            const isImg =
              asset.type === "IMAGE" || asset.type === "LOGO" || asset.type === "FAVICON";
            const isBusy = busyAssetId === asset.id;
            const isConfirming = confirmDeleteId === asset.id;

            return (
              <div
                key={asset.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition hover:shadow-card"
              >
                <div className="relative aspect-[4/3] w-full bg-slate-100">
                  {isImg ? (
                    <OptimizedMediaImage
                      src={asset.publicUrl}
                      alt={asset.altText || asset.displayName}
                      variant="adminCard"
                      sizes="(max-width: 768px) 100vw, 280px"
                    />
                  ) : asset.type === "VIDEO" ? (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-slate-900 text-blue-300">
                      <Film className="h-8 w-8" />
                      <span className="mt-1.5 text-[11px] font-bold uppercase tracking-wider">
                        Video ({asset.format?.toUpperCase() || "MP4"})
                      </span>
                    </div>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-rose-50 text-rose-700">
                      <FileText className="h-8 w-8" />
                      <span className="mt-1.5 text-[11px] font-bold uppercase tracking-wider">
                        PDF Document
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div>
                    <p className="truncate text-sm font-semibold text-foreground" title={asset.displayName}>
                      {asset.displayName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {asset.format?.toUpperCase() ?? asset.type} · {formatBytesReadable(asset.sizeBytes)}
                    </p>
                  </div>

                  {filter === "ARCHIVED" ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRestore(asset)}
                      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs font-semibold text-foreground hover:bg-surface-muted"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Restore
                    </button>
                  ) : isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleQuickDelete(asset)}
                        className="flex-1 rounded-lg bg-destructive py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
                      >
                        {isBusy ? "Deleting..." : "Confirm Delete"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-muted-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(asset)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-background py-1.5 text-xs font-semibold text-foreground hover:bg-surface-muted"
                      >
                        {copiedId === asset.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void openEditDrawer(asset)}
                        aria-label={`Edit ${asset.displayName}`}
                        className="inline-flex items-center justify-center rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(asset.id)}
                        aria-label={`Delete ${asset.displayName}`}
                        className="inline-flex items-center justify-center rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Standardized Pagination */}
      {totalPages > 1 ? (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
          <AdminDataTablePagination
            page={page}
            totalPages={totalPages}
            totalCount={totalCount}
            disabled={loading}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </div>
      ) : null}

      {/* Accessible Slide-Over Asset Inspector Drawer */}
      <AdminSlideDrawer
        open={Boolean(editingAsset)}
        onClose={() => setEditingAsset(null)}
        title="Edit File Details"
        subtitle={editingAsset?.displayName}
        widthClassName="max-w-md"
        testId="media-inspector-drawer"
      >
        {editingAsset ? (
          <MediaDetailInspector
            asset={editingAsset}
            folders={folders}
            allTags={tags}
            canPermanentDelete={canPermanentDelete}
            onAssetUpdated={(updated) => {
              setEditingAsset(updated);
              setAssets((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            }}
            onAssetDeleted={(deletedId) => {
              setEditingAsset(null);
              setAssets((prev) => prev.filter((a) => a.id !== deletedId));
              setNotice("File permanently deleted.");
            }}
          />
        ) : null}
      </AdminSlideDrawer>
    </div>
  );
}
