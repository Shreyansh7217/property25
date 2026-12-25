"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  Check,
  Copy,
  Download,
  Expand,
  ExternalLink,
  FolderInput,
  Lock,
  RotateCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  OptimizedMediaImage,
  OptimizedVideoPlayer,
  SafePdfPreview,
} from "@/components/media/optimized-media";
import {
  formatBytesReadable,
  type MediaAssetDto,
  type MediaFolderDto,
  type MediaTagDto,
} from "@/components/media/media-types";
import {
  MEDIA_ASPECT_RATIOS,
  type MediaAspectRatioValue,
  type MediaTransformationInput,
} from "@/validations/media";

export interface MediaDetailInspectorProps {
  asset: MediaAssetDto;
  folders: MediaFolderDto[];
  allTags: MediaTagDto[];
  canPermanentDelete?: boolean;
  onAssetUpdated: (updated: MediaAssetDto) => void;
  onAssetDeleted?: (assetId: string) => void;
  onOpenReplacePicker?: (asset: MediaAssetDto) => void;
}

export function MediaDetailInspector({
  asset,
  folders,
  allTags,
  canPermanentDelete = false,
  onAssetUpdated,
  onAssetDeleted,
  onOpenReplacePicker,
}: MediaDetailInspectorProps) {
  const [displayName, setDisplayName] = React.useState(asset.displayName);
  const [altText, setAltText] = React.useState(asset.altText ?? "");
  const [caption, setCaption] = React.useState(asset.caption ?? "");
  const [description, setDescription] = React.useState(asset.description ?? "");
  const [folderId, setFolderId] = React.useState<string>(asset.folderId ?? "");
  const [selectedTagIds, setSelectedTagIds] = React.useState<string[]>(
    asset.tags.map((t) => t.id)
  );
  const [newTagInput, setNewTagInput] = React.useState("");

  const [transformations, setTransformations] = React.useState<MediaTransformationInput>({
    aspectRatio: asset.transformations?.aspectRatio ?? "original",
    focalX: asset.transformations?.focalX ?? 50,
    focalY: asset.transformations?.focalY ?? 50,
    rotateDeg: asset.transformations?.rotateDeg ?? 0,
    crop: asset.transformations?.crop ?? null,
  });

  const [fullscreenOpen, setFullscreenOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [privateSignedUrl, setPrivateSignedUrl] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setDisplayName(asset.displayName);
    setAltText(asset.altText ?? "");
    setCaption(asset.caption ?? "");
    setDescription(asset.description ?? "");
    setFolderId(asset.folderId ?? "");
    setSelectedTagIds(asset.tags.map((t) => t.id));
    setTransformations({
      aspectRatio: asset.transformations?.aspectRatio ?? "original",
      focalX: asset.transformations?.focalX ?? 50,
      focalY: asset.transformations?.focalY ?? 50,
      rotateDeg: asset.transformations?.rotateDeg ?? 0,
      crop: asset.transformations?.crop ?? null,
    });
    setPrivateSignedUrl(null);
    setNotice(null);
    setError(null);
  }, [asset]);

  React.useEffect(() => {
    if (!fullscreenOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreenOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [fullscreenOpen]);

  const isPrivate = asset.visibility === "PRIVATE";
  const isImage = asset.type === "IMAGE" || asset.type === "LOGO" || asset.type === "FAVICON";

  async function handleSaveMetadata(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const extraTagNames = newTagInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`/api/media/assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          altText: altText.trim() || null,
          caption: caption.trim() || null,
          description: description.trim() || null,
          folderId: folderId || null,
          tagIds: selectedTagIds,
          ...(extraTagNames.length > 0 ? { tagNames: extraTagNames } : {}),
          transformations: isImage ? transformations : undefined,
          action: "UPDATE",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? json?.message ?? "Failed to update media metadata.");
        return;
      }
      setNewTagInput("");
      setNotice("Saved media metadata & presentation settings.");
      onAssetUpdated({ ...asset, ...json.data });
    } catch {
      setError("Network error while saving metadata.");
    } finally {
      setBusy(false);
    }
  }

  async function handleArchiveToggle() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const action = asset.status === "ARCHIVED" ? "RESTORE" : "ARCHIVE";
      const res = await fetch(`/api/media/assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? json?.message ?? `Could not ${action.toLowerCase()} asset.`);
        return;
      }
      setNotice(action === "ARCHIVE" ? "Asset archived." : "Asset restored to Available.");
      onAssetUpdated({ ...asset, ...json.data });
    } finally {
      setBusy(false);
    }
  }

  async function handlePermanentDelete() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/media/assets/${asset.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? json?.message ?? "Permanent deletion was blocked.");
        return;
      }
      onAssetDeleted?.(asset.id);
    } finally {
      setBusy(false);
    }
  }

  async function handleGeneratePrivateToken(disposition: "inline" | "attachment" = "inline") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/media/private-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId: asset.id, disposition }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Could not authorize private document view.");
        return;
      }
      setPrivateSignedUrl(json.data.url);
    } finally {
      setBusy(false);
    }
  }

  function handleFocalPointClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!isImage) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setTransformations((prev) => ({
      ...prev,
      focalX: Math.min(100, Math.max(0, x)),
      focalY: Math.min(100, Math.max(0, y)),
    }));
  }

  function handleCopyPublicUrl() {
    if (isPrivate) return;
    const fullUrl =
      asset.publicUrl.startsWith("http") || typeof window === "undefined"
        ? asset.publicUrl
        : `${window.location.origin}${asset.publicUrl}`;
    void navigator.clipboard?.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-5">
      {/* Preview Surface */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
        {isPrivate ? (
          <div className="flex flex-col items-center justify-center space-y-3 p-6 text-center text-white">
            <Lock className="h-8 w-8 text-amber-300" aria-hidden="true" />
            <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Protected Private Document ({asset.purpose.replaceAll("_", " ")})
            </p>
            <p className="text-[11px] text-slate-300">
              Private assets never expose permanent public CDN URLs. Generate a short-lived 5-minute access token to preview safely.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGeneratePrivateToken("inline")}
                className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Authorize 5-Min Preview
              </button>
              {privateSignedUrl ? (
                <a
                  href={privateSignedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-white/25 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Signed View</span>
                </a>
              ) : null}
            </div>
          </div>
        ) : isImage ? (
          <div className="relative">
            <div
              onClick={handleFocalPointClick}
              title="Click image to set non-destructive focal point"
              className="relative aspect-[16/10] w-full cursor-crosshair overflow-hidden"
            >
              <OptimizedMediaImage
                src={asset.publicUrl}
                alt={altText || asset.displayName}
                variant="editorialMedium"
                transformations={transformations}
                sizes="400px"
              />
              {/* Focal point reticle */}
              <span
                style={{
                  left: `${transformations.focalX}%`,
                  top: `${transformations.focalY}%`,
                }}
                className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-burgundy-700/85 shadow"
              />
            </div>
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              aria-label="Open full-screen preview"
              className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black"
            >
              <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Full Screen</span>
            </button>
          </div>
        ) : asset.type === "VIDEO" ? (
          <OptimizedVideoPlayer
            src={asset.publicUrl}
            posterUrl={asset.thumbnailUrl}
            title={asset.displayName}
          />
        ) : (
          <div className="bg-white p-3">
            <SafePdfPreview
              url={asset.publicUrl}
              title={asset.displayName}
              sizeLabel={formatBytesReadable(asset.sizeBytes)}
              isDemoDocument={asset.isDemoAsset}
            />
          </div>
        )}
      </div>

      {/* Non-destructive Transformation Controls for Images */}
      {isImage && !isPrivate ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Non-Destructive Presentation Controls
            </span>
            <button
              type="button"
              onClick={() =>
                setTransformations((p) => ({
                  ...p,
                  rotateDeg: ((p.rotateDeg + 90) % 360) as 0 | 90 | 180 | 270,
                }))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCw className="h-3 w-3" aria-hidden="true" />
              <span>Rotate ({transformations.rotateDeg}°)</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MEDIA_ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() =>
                  setTransformations((p) => ({
                    ...p,
                    aspectRatio: ratio as MediaAspectRatioValue,
                  }))
                }
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  transformations.aspectRatio === ratio
                    ? "bg-burgundy-700 text-white"
                    : "border border-p25-neutral-200 bg-white text-p25-neutral-700"
                }`}
              >
                {ratio === "original" ? "Original" : ratio}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">
            Focal Point: ({transformations.focalX}%, {transformations.focalY}%). Original source binary remains untouched.
          </p>
        </div>
      ) : null}

      {/* Technical File Facts */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-[11px]">
        <div>
          <span className="text-slate-500">Provider:</span>{" "}
          <strong className="text-slate-900">{asset.provider}</strong>
        </div>
        <div>
          <span className="text-slate-500">Size:</span>{" "}
          <strong className="text-slate-900">{formatBytesReadable(asset.sizeBytes)}</strong>
        </div>
        <div>
          <span className="text-slate-500">Format:</span>{" "}
          <strong className="text-slate-900">{asset.mimeType}</strong>
        </div>
        <div>
          <span className="text-slate-500">Dimensions:</span>{" "}
          <strong className="text-slate-900">
            {asset.width && asset.height ? `${asset.width} × ${asset.height}px` : "Document / Auto"}
          </strong>
        </div>
        <div>
          <span className="text-slate-500">Visibility:</span>{" "}
          <strong className="text-slate-900">{asset.visibility}</strong>
        </div>
        <div>
          <span className="text-slate-500">Status:</span>{" "}
          <strong className="text-slate-900">{asset.status}</strong>
        </div>
        {asset.licenseSource ? (
          <div className="col-span-2 text-slate-500">
            Source: <span className="text-slate-700">{asset.licenseSource}</span>
          </div>
        ) : null}
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
        >
          {error}
        </div>
      ) : null}

      {/* Metadata Editor Form */}
      <form onSubmit={handleSaveMetadata} className="space-y-3">
        <div>
          <label htmlFor="inspector-display-name" className="block text-xs font-bold text-slate-700">
            Display Name
          </label>
          <input
            id="inspector-display-name"
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="inspector-alt-text" className="block text-xs font-bold text-slate-700">
            Accessibility Alt Text
          </label>
          <input
            id="inspector-alt-text"
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Describe what appears in this image..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="inspector-caption" className="block text-xs font-bold text-slate-700">
            Caption
          </label>
          <input
            id="inspector-caption"
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="inspector-folder" className="block text-xs font-bold text-slate-700">
            Folder
          </label>
          <select
            id="inspector-folder"
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          >
            <option value="">Unfiled (Root)</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.scope})
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-bold text-slate-700">Tags</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {allTags.map((tag) => {
              const active = selectedTagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() =>
                    setSelectedTagIds((prev) =>
                      active ? prev.filter((id) => id !== tag.id) : [...prev, tag.id]
                    )
                  }
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    active
                      ? "bg-burgundy-700 text-white"
                      : "bg-p25-neutral-100 text-p25-neutral-700 hover:bg-p25-neutral-200"
                  }`}
                >
                  #{tag.name}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={newTagInput}
            onChange={(e) => setNewTagInput(e.target.value)}
            placeholder="Add new tags comma-separated (e.g. Penthouse, Sea View)"
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800 disabled:opacity-60"
        >
          {busy ? "Saving..." : "Save Metadata & Transformations"}
        </button>
      </form>

      {/* Usage Reference Tracking */}
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
        <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-600">
          Usage References ({asset.references?.length ?? asset.usageCount})
        </h3>
        {asset.references && asset.references.length > 0 ? (
          <ul className="space-y-1.5 text-xs">
            {asset.references.map((ref) => (
              <li
                key={ref.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <span className="block truncate font-semibold text-slate-800">
                    {ref.label}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {ref.entityType} • {ref.isPublished ? "Published" : "Draft"}
                  </span>
                </div>
                {ref.href ? (
                  <Link
                    href={ref.href}
                    target="_blank"
                    className="shrink-0 font-semibold text-burgundy-700 hover:underline"
                  >
                    Open ↗
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">
            No active published or draft consumers are currently linked to this asset.
          </p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
        {!isPrivate ? (
          <>
            <button
              type="button"
              onClick={handleCopyPublicUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied URL" : "Copy Public URL"}</span>
            </button>
            <a
              href={
                asset.publicUrl.includes("/api/media/file/")
                  ? `${asset.publicUrl}?download=1`
                  : asset.publicUrl
              }
              download={asset.originalName}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download</span>
            </a>
          </>
        ) : null}

        {onOpenReplacePicker && !isPrivate ? (
          <button
            type="button"
            onClick={() => onOpenReplacePicker(asset)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <FolderInput className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Safe Replace</span>
          </button>
        ) : null}

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleArchiveToggle()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
        >
          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{asset.status === "ARCHIVED" ? "Restore Asset" : "Archive"}</span>
        </button>

        {canPermanentDelete && !asset.isDemoAsset && asset.provider !== "SYSTEM_STATIC" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePermanentDelete()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete Permanently</span>
          </button>
        ) : null}
      </div>

      {fullscreenOpen && isImage && !isPrivate ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
          onClick={() => setFullscreenOpen(false)}
        >
          <div className="relative h-[85vh] w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <OptimizedMediaImage
              src={asset.publicUrl}
              alt={altText || asset.displayName}
              variant="fullscreen"
              transformations={transformations}
              sizes="100vw"
              imgClassName="object-contain"
            />
            <button
              type="button"
              onClick={() => setFullscreenOpen(false)}
              className="absolute right-3 top-3 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-lg"
            >
              Close Fullscreen
            </button>
          </div>
        </div>
      ) : null}

      {asset.hasRetainedRevisionDependency ? (
        <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] text-blue-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
          <span>
            Retained CMS published snapshots reference this asset. Deletion is automatically locked until snapshots no longer depend on it.
          </span>
        </div>
      ) : null}
    </div>
  );
}
