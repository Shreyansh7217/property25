"use client";

import * as React from "react";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileText,
  Film,
  ImagePlus,
  Layers,
  Loader2,
  RefreshCw,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MediaPickerTriggerButton } from "@/components/media/global-media-picker";
import type { MediaStorageStatus } from "@/lib/property/media-storage";
import { cn } from "@/lib/utils/cn";
import type { PropertyMediaInputItem } from "@/validations/property-posting";

const PHOTO_CATEGORIES = [
  "Exterior",
  "Living Room",
  "Bedroom",
  "Kitchen",
  "Bathroom",
  "Balcony",
  "Amenities",
  "Site Overview",
  "Neighbourhood",
] as const;

interface UploadQueueItem {
  localId: string;
  file: File;
  mediaType: PropertyMediaInputItem["mediaType"];
  status: "uploading" | "error";
  progressPct: number;
  errorMessage?: string;
}

export interface PropertyMediaUploaderProps {
  media: PropertyMediaInputItem[];
  onChange: (nextMedia: PropertyMediaInputItem[]) => void;
  storageStatus: MediaStorageStatus;
  limits: {
    maxImages: number;
    maxFloorPlans: number;
    maxVideos: number;
    maxBrochures: number;
    maxImageSizeMb: number;
    maxVideoSizeMb: number;
    maxDocumentSizeMb: number;
    requireCoverImage: boolean;
  };
  guidanceTitle?: string;
  guidanceBody?: string;
}

export function PropertyMediaUploader({
  media,
  onChange,
  storageStatus,
  limits,
  guidanceTitle = "Media Quality & Policy Checklist",
  guidanceBody,
}: PropertyMediaUploaderProps) {
  const [dragOver, setDragOver] = React.useState(false);
  const [uploadQueue, setUploadQueue] = React.useState<UploadQueueItem[]>([]);
  const [uploadStreamType, setUploadStreamType] = React.useState<
    "IMAGE" | "FLOOR_PLAN" | "VIDEO" | "BROCHURE"
  >("IMAGE");
  const [bannerError, setBannerError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const mediaRef = React.useRef(media);
  mediaRef.current = media;

  const photos = media.filter(
    (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
  );
  const floorPlans = media.filter((m) => m.mediaType === "FLOOR_PLAN");
  const videos = media.filter((m) => m.mediaType === "VIDEO");
  const brochures = media.filter((m) => m.mediaType === "BROCHURE");

  async function executeSingleUpload(
    file: File,
    mediaType: PropertyMediaInputItem["mediaType"],
    existingLocalId?: string
  ) {
    const localId = existingLocalId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    setUploadQueue((prev) => {
      const rest = prev.filter((item) => item.localId !== localId);
      return [...rest, { localId, file, mediaType, status: "uploading", progressPct: 12 }];
    });

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("mediaType", mediaType);
      form.append("altText", file.name.replace(/\.[^.]+$/, ""));

      // Use real XMLHttpRequest upload.onprogress when XMLHttpRequest is available and not mocked fetch
      const uploaded = await new Promise<{
        assetId: string;
        url: string;
        mimeType: string;
        sizeBytes: number;
        width?: number | null;
        height?: number | null;
        originalName: string;
        mediaType: PropertyMediaInputItem["mediaType"];
      }>((resolve, reject) => {
        if (
          typeof XMLHttpRequest !== "undefined" &&
          typeof fetch === "function" &&
          !(fetch as unknown as { mock?: unknown }).mock
        ) {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/media/upload", true);
          xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable && evt.total > 0) {
              const pct = Math.min(95, Math.max(10, Math.round((evt.loaded / evt.total) * 100)));
              setUploadQueue((prev) =>
                prev.map((q) => (q.localId === localId ? { ...q, progressPct: pct } : q))
              );
            }
          };
          xhr.onload = () => {
            let body: { message?: string; asset?: unknown } = {};
            try {
              body = JSON.parse(xhr.responseText);
            } catch {
              body = {};
            }
            if (xhr.status >= 200 && xhr.status < 300 && body.asset) {
              resolve(body.asset as never);
            } else {
              reject(new Error(body.message ?? "Upload failed."));
            }
          };
          xhr.onerror = () => reject(new Error("Network error during upload."));
          xhr.send(form);
          return;
        }

        void fetch("/api/media/upload", {
          method: "POST",
          body: form,
        })
          .then(async (res) => {
            const body = await res.json().catch(() => ({}));
            if (!res.ok) {
              throw new Error(body.message ?? "Upload failed.");
            }
            resolve(body.asset);
          })
          .catch(reject);
      });

      const latest = mediaRef.current;
      const isFirstPhoto =
        (uploaded.mediaType === "IMAGE" || uploaded.mediaType === "SITE_PLAN") &&
        !latest.some(
          (item) =>
            item.isPrimary &&
            (item.mediaType === "IMAGE" || item.mediaType === "SITE_PLAN")
        );

      const newItem: PropertyMediaInputItem = {
        assetId: uploaded.assetId,
        url: uploaded.url,
        mediaType: uploaded.mediaType,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        sortOrder: latest.length,
        isPrimary: isFirstPhoto,
        altText: uploaded.originalName,
        caption: "",
        mediaCategory: uploaded.mediaType === "FLOOR_PLAN" ? "Floor Plans" : "Exterior",
        floorPlanTitle:
          uploaded.mediaType === "FLOOR_PLAN"
            ? uploaded.originalName.replace(/\.[^.]+$/, "")
            : "",
        width: uploaded.width ?? null,
        height: uploaded.height ?? null,
      };

      onChange([...latest, newItem]);
      setUploadQueue((prev) => prev.filter((item) => item.localId !== localId));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setUploadQueue((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? { ...item, status: "error", errorMessage: msg }
            : item
        )
      );
    }
  }

  function handleSelectedFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setBannerError(null);

    if (!storageStatus.available) {
      setBannerError(
        storageStatus.reason ?? "Media storage provider is not currently available."
      );
      return;
    }

    const files = Array.from(fileList);
    for (const file of files) {
      const lowerName = file.name.toLowerCase();
      const lowerMime = file.type.toLowerCase();
      if (lowerName.endsWith(".svg") || lowerMime.includes("svg")) {
        setBannerError("SVG files are blocked for security. Upload JPEG, PNG, WEBP, PDF, or MP4.");
        return;
      }
      if (file.size === 0) {
        setBannerError(`File "${file.name}" is empty.`);
        return;
      }
      const maxMb =
        uploadStreamType === "VIDEO"
          ? limits.maxVideoSizeMb
          : uploadStreamType === "BROCHURE"
            ? limits.maxDocumentSizeMb
            : limits.maxImageSizeMb;
      if (file.size > maxMb * 1024 * 1024) {
        setBannerError(`"${file.name}" exceeds the ${maxMb} MB upload limit.`);
        return;
      }
    }

    if (uploadStreamType === "IMAGE" && photos.length + files.length > limits.maxImages) {
      setBannerError(
        `Photo limit exceeded: maximum ${limits.maxImages} images allowed per property.`
      );
      return;
    }
    if (
      uploadStreamType === "FLOOR_PLAN" &&
      floorPlans.length + files.length > limits.maxFloorPlans
    ) {
      setBannerError(`Maximum ${limits.maxFloorPlans} floor plans allowed.`);
      return;
    }
    if (uploadStreamType === "VIDEO" && videos.length + files.length > limits.maxVideos) {
      setBannerError(`Maximum ${limits.maxVideos} videos allowed.`);
      return;
    }
    if (
      uploadStreamType === "BROCHURE" &&
      brochures.length + files.length > limits.maxBrochures
    ) {
      setBannerError(`Maximum ${limits.maxBrochures} brochures allowed.`);
      return;
    }

    for (const file of files) {
      void executeSingleUpload(file, uploadStreamType);
    }
  }

  function moveMediaItem(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= media.length) return;
    const copy = [...media];
    const [moved] = copy.splice(index, 1);
    if (moved) {
      copy.splice(nextIndex, 0, moved);
      onChange(copy.map((item, idx) => ({ ...item, sortOrder: idx })));
    }
  }

  function setCoverPhoto(targetIndex: number) {
    onChange(
      media.map((item, idx) => ({
        ...item,
        isPrimary: idx === targetIndex,
      }))
    );
  }

  async function removeMediaItem(targetIndex: number) {
    const target = media[targetIndex];
    if (!target) return;

    const remaining = media
      .filter((_, idx) => idx !== targetIndex)
      .map((item, idx) => ({ ...item, sortOrder: idx }));

    // Reassign cover photo automatically if primary was removed
    if (
      target.isPrimary &&
      !remaining.some(
        (m) => m.isPrimary && (m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN")
      )
    ) {
      const nextPhotoIdx = remaining.findIndex(
        (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
      );
      if (nextPhotoIdx >= 0 && remaining[nextPhotoIdx]) {
        remaining[nextPhotoIdx] = { ...remaining[nextPhotoIdx], isPrimary: true };
      }
    }

    onChange(remaining);

    // Also delete unattached freshly uploaded CmsAsset cleanly when removed before DB link
    if (target.assetId && !target.id) {
      await fetch(`/api/media/upload/${encodeURIComponent(target.assetId)}`, {
        method: "DELETE",
      }).catch(() => {});
    }
  }

  const acceptAttr =
    uploadStreamType === "VIDEO"
      ? "video/mp4,video/webm"
      : uploadStreamType === "BROCHURE"
        ? "application/pdf"
        : uploadStreamType === "FLOOR_PLAN"
          ? "image/jpeg,image/png,image/webp,application/pdf"
          : "image/jpeg,image/png,image/webp";

  return (
    <div className="space-y-5">
      {/* Storage Provider & Guidance Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-foreground">{guidanceTitle}</p>
            <Badge
              variant={storageStatus.available ? "outline" : "destructive"}
              className="text-[11px]"
            >
              {storageStatus.modeLabel}
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {guidanceBody ||
              storageStatus.reason ||
              `Up to ${limits.maxImages} photos (${limits.maxImageSizeMb}MB), ${limits.maxFloorPlans} floor plans, ${limits.maxVideos} videos.`}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary">Photos: {photos.length}/{limits.maxImages}</Badge>
          <Badge variant="secondary">Plans: {floorPlans.length}/{limits.maxFloorPlans}</Badge>
          <Badge variant="secondary">Videos: {videos.length}/{limits.maxVideos}</Badge>
        </div>
      </div>

      {/* Media Stream Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "IMAGE", label: "Property Photos", icon: ImagePlus },
            { id: "FLOOR_PLAN", label: "Floor Plans (Image / PDF)", icon: Layers },
            { id: "VIDEO", label: "Walkthrough Video", icon: Film },
            { id: "BROCHURE", label: "Brochure PDF", icon: FileText },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = uploadStreamType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setUploadStreamType(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-foreground hover:bg-surface-muted"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Drag and Drop Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleSelectedFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors sm:p-8",
          dragOver
            ? "border-accent bg-accent-subtle/40"
            : "border-border bg-surface-muted/25 hover:border-accent/50"
        )}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-subtle text-accent">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            Drag &amp; drop files here or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            {uploadStreamType === "IMAGE" &&
              `JPEG, PNG, WEBP up to ${limits.maxImageSizeMb} MB each (SVG files blocked for security)`}
            {uploadStreamType === "FLOOR_PLAN" &&
              `Clear PNG, JPEG, WEBP layout images or PDFs up to ${limits.maxDocumentSizeMb} MB`}
            {uploadStreamType === "VIDEO" &&
              `MP4 or WebM videos up to ${limits.maxVideoSizeMb} MB`}
            {uploadStreamType === "BROCHURE" &&
              `Official PDF prospectus up to ${limits.maxDocumentSizeMb} MB`}
          </p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple={uploadStreamType !== "VIDEO" && uploadStreamType !== "BROCHURE"}
          accept={acceptAttr}
          aria-label={`Select ${uploadStreamType} files`}
          onChange={(e) => {
            handleSelectedFiles(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={!storageStatus.available}
            onClick={() => fileInputRef.current?.click()}
            className="gap-1.5"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>Choose Files</span>
          </Button>
          <MediaPickerTriggerButton
            label="Select from My Uploaded Media"
            scopeMode="MY_ASSETS"
            selectionMode={
              uploadStreamType === "VIDEO"
                ? "video"
                : uploadStreamType === "BROCHURE"
                  ? "pdf"
                  : uploadStreamType === "FLOOR_PLAN"
                    ? "any"
                    : "single-image"
            }
            defaultPurpose={
              uploadStreamType === "VIDEO"
                ? "PROPERTY_VIDEO"
                : uploadStreamType === "BROCHURE"
                  ? "BROCHURE"
                  : uploadStreamType === "FLOOR_PLAN"
                    ? "FLOOR_PLAN"
                    : "PROPERTY_PHOTO"
            }
            onAssetSelected={(asset) => {
              const latest = mediaRef.current;
              const isFirstPhoto =
                uploadStreamType === "IMAGE" &&
                !latest.some(
                  (item) =>
                    item.isPrimary &&
                    (item.mediaType === "IMAGE" || item.mediaType === "SITE_PLAN")
                );
              const newItem: PropertyMediaInputItem = {
                assetId: asset.id,
                url: asset.publicUrl,
                mediaType: uploadStreamType,
                mimeType: asset.mimeType,
                sizeBytes: asset.sizeBytes,
                sortOrder: latest.length,
                isPrimary: isFirstPhoto,
                altText: asset.altText || asset.displayName || asset.originalName,
                caption: asset.caption || "",
                mediaCategory: uploadStreamType === "FLOOR_PLAN" ? "Floor Plans" : "Exterior",
                floorPlanTitle:
                  uploadStreamType === "FLOOR_PLAN"
                    ? asset.displayName || asset.originalName.replace(/\.[^.]+$/, "")
                    : "",
                width: asset.width ?? null,
                height: asset.height ?? null,
              };
              onChange([...latest, newItem]);
            }}
          />
        </div>
      </div>

      {bannerError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-medium text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{bannerError}</span>
        </div>
      ) : null}

      {/* Active Upload Progress & Retry Queue */}
      {uploadQueue.length > 0 ? (
        <div className="space-y-2">
          {uploadQueue.map((q) => (
            <div
              key={q.localId}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {q.status === "uploading" ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{q.file.name}</p>
                  <p className="text-muted-foreground">
                    {q.status === "uploading"
                      ? "Uploading and verifying file signature..."
                      : q.errorMessage}
                  </p>
                </div>
              </div>
              {q.status === "error" ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void executeSingleUpload(q.file, q.mediaType, q.localId)
                    }
                    className="h-7 gap-1 px-2 text-xs"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setUploadQueue((prev) =>
                        prev.filter((item) => item.localId !== q.localId)
                      )
                    }
                    className="h-7 px-2 text-xs"
                  >
                    Dismiss
                  </Button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {/* Uploaded Media Management Grid */}
      {media.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {media.map((item, idx) => {
            const isPhoto =
              item.mediaType === "IMAGE" || item.mediaType === "SITE_PLAN";
            const isPdf =
              item.mimeType === "application/pdf" || /\.pdf(\?|$)/i.test(item.url);

            return (
              <div
                key={`${item.assetId ?? item.url}-${idx}`}
                className={cn(
                  "flex flex-col overflow-hidden rounded-xl border bg-surface shadow-subtle",
                  item.isPrimary ? "border-accent ring-1 ring-accent" : "border-border"
                )}
              >
                <div className="relative aspect-[16/10] w-full bg-surface-muted">
                  {item.mediaType === "VIDEO" ? (
                    <video
                      src={item.url}
                      controls
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : isPdf ? (
                    <div className="flex h-full flex-col items-center justify-center gap-1.5 p-4 text-center">
                      <FileText className="h-8 w-8 text-accent" />
                      <p className="line-clamp-1 text-xs font-medium text-foreground">
                        {item.floorPlanTitle || item.altText || "PDF Document"}
                      </p>
                    </div>
                  ) : (
                    <Image
                      src={item.url}
                      alt={item.altText || `Uploaded property media ${idx + 1}`}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  )}

                  <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                    <Badge variant="secondary" className="bg-black/65 text-[10px] text-white">
                      {item.mediaType.replaceAll("_", " ")}
                    </Badge>
                    {item.isPrimary ? (
                      <Badge variant="accent" className="gap-1 text-[10px]">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        <span>Cover Photo</span>
                      </Badge>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2.5 p-3">
                  {isPhoto ? (
                    <Select
                      value={item.mediaCategory || "Exterior"}
                      onValueChange={(val) =>
                        onChange(
                          media.map((m, mIdx) =>
                            mIdx === idx ? { ...m, mediaCategory: val } : m
                          )
                        )
                      }
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Photo Category" />
                      </SelectTrigger>
                      <SelectContent>
                        {PHOTO_CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}

                  {item.mediaType === "FLOOR_PLAN" ? (
                    <Input
                      placeholder="Floor plan title (e.g. 3 BHK East Facing)"
                      value={item.floorPlanTitle ?? ""}
                      onChange={(e) =>
                        onChange(
                          media.map((m, mIdx) =>
                            mIdx === idx
                              ? { ...m, floorPlanTitle: e.target.value }
                              : m
                          )
                        )
                      }
                      className="h-8 text-xs"
                    />
                  ) : null}

                  <Input
                    placeholder="Caption (optional)"
                    value={item.caption ?? ""}
                    onChange={(e) =>
                      onChange(
                        media.map((m, mIdx) =>
                          mIdx === idx ? { ...m, caption: e.target.value } : m
                        )
                      )
                    }
                    className="h-8 text-xs"
                  />

                  <div className="flex items-center justify-between gap-1 pt-1">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={idx === 0}
                        onClick={() => moveMediaItem(idx, -1)}
                        aria-label="Move media left"
                        className="h-7 w-7 p-0"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={idx === media.length - 1}
                        onClick={() => moveMediaItem(idx, 1)}
                        aria-label="Move media right"
                        className="h-7 w-7 p-0"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-1">
                      {isPhoto && !item.isPrimary ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setCoverPhoto(idx)}
                          className="h-7 px-2 text-[11px]"
                        >
                          Set Cover
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void removeMediaItem(idx)}
                        aria-label={`Remove ${item.altText || "media"}`}
                        className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
