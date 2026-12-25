"use client";

import * as React from "react";
import {
  Check,
  FileText,
  Film,
  Folder,
  ImagePlus,
  Search,
  UploadCloud,
  X,
} from "lucide-react";
import { OptimizedMediaImage } from "@/components/media/optimized-media";
import { MediaUploadManager } from "@/components/media/media-upload-manager";
import {
  formatBytesReadable,
  type MediaAssetDto,
  type MediaFolderDto,
} from "@/components/media/media-types";
import type { MediaUploadPurposeValue } from "@/validations/media";

export type MediaPickerSelectionMode =
  | "single-image"
  | "multi-image"
  | "video"
  | "pdf"
  | "logo"
  | "favicon"
  | "any";

export interface GlobalMediaPickerProps {
  open: boolean;
  onClose: () => void;
  selectionMode?: MediaPickerSelectionMode;
  scopeMode?: "CMS_PICKER" | "MY_ASSETS" | "ADMIN_LIBRARY";
  defaultPurpose?: MediaUploadPurposeValue;
  title?: string;
  onSelect: (selectedAssets: MediaAssetDto[]) => void;
}

export function GlobalMediaPicker({
  open,
  onClose,
  selectionMode = "single-image",
  scopeMode = "CMS_PICKER",
  defaultPurpose = "CMS_CONTENT_IMAGE",
  title = "Select or Upload Media Asset",
  onSelect,
}: GlobalMediaPickerProps) {
  const [tab, setTab] = React.useState<"LIBRARY" | "UPLOAD">("LIBRARY");
  const [assets, setAssets] = React.useState<MediaAssetDto[]>([]);
  const [folders, setFolders] = React.useState<MediaFolderDto[]>([]);
  const [folderId, setFolderId] = React.useState("");
  const [searchInput, setSearchInput] = React.useState("");
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(false);

  const isMulti = selectionMode === "multi-image";

  const typeFilter = React.useMemo(() => {
    if (selectionMode === "single-image" || selectionMode === "multi-image") return "IMAGE";
    if (selectionMode === "video") return "VIDEO";
    if (selectionMode === "pdf") return "DOCUMENT";
    if (selectionMode === "logo") return "LOGO";
    if (selectionMode === "favicon") return "FAVICON";
    return "ALL";
  }, [selectionMode]);

  const abortRef = React.useRef<AbortController | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const loadPickerData = React.useCallback(async () => {
    if (!open) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        scopeMode,
        type: typeFilter,
        status: "AVAILABLE",
        pageSize: "36",
      });
      if (searchInput.trim()) params.set("q", searchInput.trim());
      if (folderId) params.set("folderId", folderId);

      const [aRes, fRes] = await Promise.all([
        fetch(`/api/media/assets?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        }),
        fetch(`/api/media/folders?scopeMode=${scopeMode}`, {
          cache: "no-store",
          signal: controller.signal,
        }),
      ]);
      const [aJson, fJson] = await Promise.all([
        aRes.json().catch(() => ({})),
        fRes.json().catch(() => ({})),
      ]);
      if (aRes.ok && aJson?.data?.items) {
        setAssets(aJson.data.items);
      } else if (!aRes.ok) {
        setLoadError(aJson?.error?.message ?? "Unable to load media assets.");
      }
      if (fRes.ok && fJson?.data?.items) setFolders(fJson.data.items);
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      setLoadError("Network error while loading media library.");
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [folderId, open, scopeMode, searchInput, typeFilter]);

  React.useEffect(() => {
    if (!open) return;
    setSelectedIds([]);
    const t = setTimeout(() => void loadPickerData(), 180);
    return () => {
      clearTimeout(t);
      abortRef.current?.abort();
    };
  }, [open, loadPickerData]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function toggleSelection(assetId: string) {
    if (isMulti) {
      setSelectedIds((prev) =>
        prev.includes(assetId) ? prev.filter((x) => x !== assetId) : [...prev, assetId]
      );
    } else {
      setSelectedIds([assetId]);
    }
  }

  function confirmSelection() {
    const picked = assets.filter((a) => selectedIds.includes(a.id));
    if (picked.length > 0) {
      onSelect(picked);
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500">
              Select an existing canonical MediaAsset to reuse across pages, or upload a new file.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("LIBRARY")}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                tab === "LIBRARY"
                  ? "bg-burgundy-700 text-white"
                  : "border border-p25-neutral-200 text-p25-neutral-700"
              }`}
            >
              Existing Library
            </button>
            <button
              type="button"
              onClick={() => setTab("UPLOAD")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
                tab === "UPLOAD"
                  ? "bg-burgundy-700 text-white"
                  : "border border-p25-neutral-200 text-p25-neutral-700"
              }`}
            >
              <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload New Media</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Media Picker"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "UPLOAD" ? (
            <MediaUploadManager
              defaultPurpose={defaultPurpose}
              folderId={folderId || null}
              onAssetUploaded={(uploaded) => {
                setAssets((prev) => [uploaded, ...prev]);
                setSelectedIds((prev) => (isMulti ? [...prev, uploaded.id] : [uploaded.id]));
                setTab("LIBRARY");
              }}
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Folder Filter Column */}
              <div className="space-y-1.5 lg:col-span-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Folders
                </p>
                <button
                  type="button"
                  onClick={() => setFolderId("")}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold ${
                    folderId === ""
                      ? "bg-burgundy-50 text-burgundy-700"
                      : "text-p25-neutral-700 hover:bg-ivory-50"
                  }`}
                >
                  <span>All Permitted Assets</span>
                </button>
                {folders.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFolderId(f.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs ${
                      folderId === f.id
                        ? "bg-burgundy-50 font-bold text-burgundy-700"
                        : "text-p25-neutral-700 hover:bg-ivory-50"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Folder className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{f.name}</span>
                    </span>
                    <span className="text-[10px] text-slate-500">{f.assetCount}</span>
                  </button>
                ))}
              </div>

              {/* Search & Thumbnail Grid */}
              <div className="space-y-4 lg:col-span-9">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search existing images, city scenes, categories, brochures..."
                    className="w-full rounded-xl border border-p25-neutral-300 py-2 pl-9 pr-3 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>

                {loadError ? (
                  <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
                    <span>{loadError}</span>
                    <button
                      type="button"
                      onClick={() => void loadPickerData()}
                      className="rounded-lg border border-destructive/30 bg-white px-2.5 py-1 text-xs font-semibold text-destructive"
                    >
                      Retry
                    </button>
                  </div>
                ) : null}

                {loading ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-36 animate-pulse rounded-xl bg-slate-100"
                      />
                    ))}
                  </div>
                ) : assets.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                    No matching assets found in this folder. Switch to Upload New Media to add one.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {assets.map((asset) => {
                      const chosen = selectedIds.includes(asset.id);
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => toggleSelection(asset.id)}
                          className={`group relative overflow-hidden rounded-xl border text-left transition ${
                            chosen
                              ? "border-burgundy-700 ring-2 ring-burgundy-700"
                              : "border-p25-neutral-200 hover:border-p25-neutral-300"
                          }`}
                        >
                          <div className="relative aspect-[4/3] w-full bg-slate-100">
                            {asset.type === "IMAGE" ||
                            asset.type === "LOGO" ||
                            asset.type === "FAVICON" ? (
                              <OptimizedMediaImage
                                src={asset.publicUrl}
                                alt={asset.altText || asset.displayName}
                                variant="adminCard"
                                sizes="220px"
                              />
                            ) : asset.type === "VIDEO" ? (
                              <div className="flex h-full w-full items-center justify-center bg-slate-900 text-blue-300">
                                <Film className="h-6 w-6" />
                              </div>
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-rose-50 text-rose-700">
                                <FileText className="h-6 w-6" />
                              </div>
                            )}

                            {chosen ? (
                              <span className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-burgundy-700 text-white shadow">
                                <Check className="h-3.5 w-3.5" />
                              </span>
                            ) : null}
                          </div>
                          <div className="p-2">
                            <p className="truncate text-[11px] font-bold text-slate-900">
                              {asset.displayName}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {asset.width && asset.height
                                ? `${asset.width}×${asset.height}`
                                : asset.format?.toUpperCase()}{" "}
                              • {formatBytesReadable(asset.sizeBytes)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <span className="text-xs text-slate-600">
            {selectedIds.length} asset(s) selected
          </span>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={confirmSelection}
              className="rounded-xl bg-burgundy-700 px-5 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800 disabled:opacity-50"
            >
              Confirm Selection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MediaPickerTriggerButton({
  label = "Choose from Media Library",
  onAssetSelected,
  selectionMode = "single-image",
  scopeMode = "CMS_PICKER",
  defaultPurpose = "CMS_CONTENT_IMAGE",
}: {
  label?: string;
  onAssetSelected: (asset: MediaAssetDto) => void;
  selectionMode?: MediaPickerSelectionMode;
  scopeMode?: "CMS_PICKER" | "MY_ASSETS" | "ADMIN_LIBRARY";
  defaultPurpose?: MediaUploadPurposeValue;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-p25-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-p25-neutral-800 hover:border-burgundy-700 hover:text-burgundy-700"
      >
        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{label}</span>
      </button>
      <GlobalMediaPicker
        open={open}
        onClose={() => setOpen(false)}
        selectionMode={selectionMode}
        scopeMode={scopeMode}
        defaultPurpose={defaultPurpose}
        onSelect={(picked) => {
          if (picked[0]) onAssetSelected(picked[0]);
        }}
      />
    </>
  );
}
