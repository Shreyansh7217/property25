"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Film,
  ImagePlus,
  Loader2,
  RefreshCw,
  UploadCloud,
  X,
} from "lucide-react";
import type { MediaAssetDto } from "@/components/media/media-types";
import { formatBytesReadable } from "@/components/media/media-types";
import type { MediaUploadPurposeValue } from "@/validations/media";

export type UploadTaskState =
  | "waiting"
  | "validating"
  | "uploading"
  | "processing"
  | "completed"
  | "failed";

interface QueuedFileTask {
  localId: string;
  file: File;
  previewUrl: string | null;
  progressPct: number;
  status: UploadTaskState;
  errorMessage?: string;
  uploadedAsset?: MediaAssetDto;
}

export interface MediaUploadManagerProps {
  defaultPurpose?: MediaUploadPurposeValue;
  allowedPurposes?: readonly MediaUploadPurposeValue[];
  folderId?: string | null;
  agencyId?: string | null;
  maxConcurrent?: number;
  maxImageSizeMb?: number;
  maxVideoSizeMb?: number;
  maxDocSizeMb?: number;
  accept?: string;
  onAssetUploaded?: (asset: MediaAssetDto) => void;
  onBatchComplete?: (assets: MediaAssetDto[]) => void;
}

const PURPOSE_LABELS: Record<string, string> = {
  CMS_CONTENT_IMAGE: "CMS Content Image",
  HOMEPAGE_BANNER: "Homepage Banner",
  BLOG_COVER: "Blog Article Cover",
  GUIDE_IMAGE: "Guide Illustration",
  CATEGORY_IMAGE: "Category Thumbnail",
  CITY_IMAGE: "City Photography",
  PROPERTY_PHOTO: "Property Photograph",
  FLOOR_PLAN: "Floor Plan (Image / PDF)",
  PROPERTY_VIDEO: "Property Video (MP4 / WebM)",
  BROCHURE: "Property Brochure (PDF)",
  BRAND_LOGO: "Brand / Website Logo",
  AGENCY_LOGO: "Agency Logo",
  FAVICON: "Favicon / Touch Icon",
  USER_AVATAR: "User Avatar",
  PRIVATE_VERIFICATION_DOC: "Private Verification Document",
};

export function MediaUploadManager({
  defaultPurpose = "CMS_CONTENT_IMAGE",
  allowedPurposes,
  folderId = null,
  agencyId = null,
  maxConcurrent = 3,
  maxImageSizeMb = 8,
  maxVideoSizeMb = 50,
  maxDocSizeMb = 10,
  accept = "image/jpeg,image/png,image/webp,application/pdf,video/mp4,video/webm",
  onAssetUploaded,
  onBatchComplete,
}: MediaUploadManagerProps) {
  const [purpose, setPurpose] = React.useState<MediaUploadPurposeValue>(defaultPurpose);
  const [tasks, setTasks] = React.useState<QueuedFileTask[]>([]);
  const [dragActive, setDragActive] = React.useState(false);
  const [globalError, setGlobalError] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const activeXhrsRef = React.useRef<Map<string, XMLHttpRequest>>(new Map());
  const previewUrlsRef = React.useRef<Set<string>>(new Set());
  const runningCountRef = React.useRef(0);
  const tasksRef = React.useRef<QueuedFileTask[]>([]);
  tasksRef.current = tasks;

  React.useEffect(() => {
    const activeXhrs = activeXhrsRef.current;
    const previewUrls = previewUrlsRef.current;
    return () => {
      activeXhrs.forEach((xhr) => xhr.abort());
      activeXhrs.clear();
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.clear();
    };
  }, []);

  const purposeList = allowedPurposes ?? [
    "CMS_CONTENT_IMAGE",
    "HOMEPAGE_BANNER",
    "BLOG_COVER",
    "GUIDE_IMAGE",
    "PROPERTY_PHOTO",
    "FLOOR_PLAN",
    "BROCHURE",
    "PROPERTY_VIDEO",
    "AGENCY_LOGO",
    "BRAND_LOGO",
    "PRIVATE_VERIFICATION_DOC",
  ];

  const validateSingleFileClient = React.useCallback(
    (file: File): string | null => {
      const lowerName = file.name.toLowerCase();
      const lowerMime = file.type.toLowerCase();
      if (
        lowerName.endsWith(".svg") ||
        lowerName.endsWith(".html") ||
        lowerMime.includes("svg") ||
        lowerMime.includes("html")
      ) {
        return "SVG and HTML files are blocked on upload endpoints for security.";
      }
      if (file.size === 0) {
        return "Empty files cannot be uploaded.";
      }
      const isVideo = lowerMime.startsWith("video/");
      const isPdf = lowerMime === "application/pdf" || lowerName.endsWith(".pdf");
      const maxMb = isVideo ? maxVideoSizeMb : isPdf ? maxDocSizeMb : maxImageSizeMb;
      if (file.size > maxMb * 1024 * 1024) {
        return `File exceeds ${maxMb} MB limit (${formatBytesReadable(file.size)}).`;
      }
      return null;
    },
    [maxDocSizeMb, maxImageSizeMb, maxVideoSizeMb]
  );

  const startUploadTask = React.useCallback(
    (task: QueuedFileTask) => {
      runningCountRef.current += 1;

      const updateTask = (patch: Partial<QueuedFileTask>) => {
        setTasks((prev) =>
          prev.map((item) => (item.localId === task.localId ? { ...item, ...patch } : item))
        );
      };

      const validationErr = validateSingleFileClient(task.file);
      if (validationErr) {
        updateTask({ status: "failed", errorMessage: validationErr, progressPct: 0 });
        runningCountRef.current = Math.max(0, runningCountRef.current - 1);
        return;
      }

      updateTask({ status: "uploading", progressPct: 5 });

      const form = new FormData();
      form.append("file", task.file);
      form.append("purpose", purpose);
      form.append("altText", task.file.name.replace(/\.[^.]+$/, ""));
      if (folderId) form.append("folderId", folderId);
      if (agencyId) form.append("agencyId", agencyId);

      const xhr = new XMLHttpRequest();
      activeXhrsRef.current.set(task.localId, xhr);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(95, Math.max(5, Math.round((event.loaded / event.total) * 95)));
          updateTask({ status: pct >= 95 ? "processing" : "uploading", progressPct: pct });
        }
      };

      xhr.onload = () => {
        activeXhrsRef.current.delete(task.localId);
        runningCountRef.current = Math.max(0, runningCountRef.current - 1);

        let parsedJson: { data?: MediaAssetDto; error?: { message?: string }; message?: string } = {};
        try {
          parsedJson = JSON.parse(xhr.responseText || "{}");
        } catch {
          parsedJson = {};
        }

        if (xhr.status >= 200 && xhr.status < 300 && parsedJson.data) {
          if (task.previewUrl) {
            URL.revokeObjectURL(task.previewUrl);
            previewUrlsRef.current.delete(task.previewUrl);
          }
          updateTask({
            status: "completed",
            progressPct: 100,
            previewUrl: null,
            uploadedAsset: parsedJson.data,
          });
          onAssetUploaded?.(parsedJson.data);

          const finished = tasksRef.current
            .filter((t) => t.status === "completed" && t.uploadedAsset)
            .map((t) => t.uploadedAsset!);
          if (
            tasksRef.current.every(
              (t) =>
                t.localId === task.localId || t.status === "completed" || t.status === "failed"
            ) &&
            onBatchComplete
          ) {
            onBatchComplete([...finished, parsedJson.data]);
          }
        } else {
          updateTask({
            status: "failed",
            progressPct: 0,
            errorMessage:
              parsedJson.error?.message || parsedJson.message || `Upload failed (HTTP ${xhr.status}).`,
          });
        }

        // Trigger next waiting task cleanly
        const nextWaiting = tasksRef.current.find((t) => t.status === "waiting");
        if (nextWaiting && runningCountRef.current < maxConcurrent) {
          startUploadTask(nextWaiting);
        }
      };

      xhr.onerror = () => {
        activeXhrsRef.current.delete(task.localId);
        runningCountRef.current = Math.max(0, runningCountRef.current - 1);
        updateTask({
          status: "failed",
          progressPct: 0,
          errorMessage: "Network interruption during upload. Click Retry to resume.",
        });
        const nextWaiting = tasksRef.current.find((t) => t.status === "waiting");
        if (nextWaiting && runningCountRef.current < maxConcurrent) {
          startUploadTask(nextWaiting);
        }
      };

      xhr.onabort = () => {
        activeXhrsRef.current.delete(task.localId);
        runningCountRef.current = Math.max(0, runningCountRef.current - 1);
        updateTask({
          status: "failed",
          progressPct: 0,
          errorMessage: "Upload cancelled.",
        });
      };

      xhr.open("POST", "/api/media/assets");
      xhr.send(form);
    },
    [
      agencyId,
      folderId,
      maxConcurrent,
      onAssetUploaded,
      onBatchComplete,
      purpose,
      validateSingleFileClient,
    ]
  );

  function enqueueFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setGlobalError(null);

    const newTasks: QueuedFileTask[] = Array.from(fileList).map((file, idx) => {
      let previewUrl: string | null = null;
      if (file.type.startsWith("image/") && file.size < 15 * 1024 * 1024) {
        previewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.add(previewUrl);
      }
      return {
        localId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        previewUrl,
        progressPct: 0,
        status: "waiting",
      };
    });

    setTasks((prev) => [...newTasks, ...prev]);

    // Launch up to maxConcurrent uploads
    let started = 0;
    for (const t of newTasks) {
      if (runningCountRef.current + started < maxConcurrent) {
        started += 1;
        setTimeout(() => startUploadTask(t), 0);
      }
    }
  }

  function handleRetryTask(task: QueuedFileTask) {
    setTasks((prev) =>
      prev.map((t) =>
        t.localId === task.localId
          ? { ...t, status: "waiting", progressPct: 0, errorMessage: undefined }
          : t
      )
    );
    startUploadTask({ ...task, status: "waiting", progressPct: 0 });
  }

  function handleCancelOrRemoveTask(task: QueuedFileTask) {
    const xhr = activeXhrsRef.current.get(task.localId);
    if (xhr) xhr.abort();
    if (task.previewUrl) {
      URL.revokeObjectURL(task.previewUrl);
      previewUrlsRef.current.delete(task.previewUrl);
    }
    setTasks((prev) => prev.filter((t) => t.localId !== task.localId));
  }

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const failedCount = tasks.filter((t) => t.status === "failed").length;

  return (
    <div className="space-y-4">
      {/* Purpose selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3">
        <div>
          <label
            htmlFor="media-upload-purpose"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600"
          >
            Upload Purpose & Access Policy
          </label>
          <p className="text-[11px] text-slate-500">
            {purpose === "PRIVATE_VERIFICATION_DOC"
              ? "Stored strictly as PRIVATE and excluded from public galleries."
              : "Validated via binary magic-byte inspection with automatic metadata indexing."}
          </p>
        </div>
        <select
          id="media-upload-purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value as MediaUploadPurposeValue)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
        >
          {purposeList.map((p) => (
            <option key={p} value={p}>
              {PURPOSE_LABELS[p] ?? p.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          enqueueFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
          dragActive
            ? "border-burgundy-700 bg-burgundy-50/70"
            : "border-p25-neutral-300 bg-white hover:border-burgundy-700/60"
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-burgundy-50 text-burgundy-700">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-3 font-heading text-sm font-bold text-slate-900">
          Drag & drop images, videos, or PDFs here
        </p>
        <p className="mt-1 text-xs text-slate-500">
          JPEG, PNG, WEBP (up to {maxImageSizeMb}MB) • PDF (up to {maxDocSizeMb}MB) • MP4/WebM (up to {maxVideoSizeMb}MB) • Max {maxConcurrent} concurrent uploads
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={accept}
          onChange={(e) => {
            enqueueFiles(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
          aria-label="Select media files to upload"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          <span>Choose Files to Upload</span>
        </button>
      </div>

      {globalError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
          {globalError}
        </div>
      ) : null}

      {/* Upload Queue */}
      {tasks.length > 0 ? (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-900">
              Upload Queue ({completedCount}/{tasks.length} completed
              {failedCount > 0 ? `, ${failedCount} failed` : ""})
            </span>
            <button
              type="button"
              onClick={() =>
                setTasks((prev) => prev.filter((t) => t.status !== "completed"))
              }
              className="font-semibold text-slate-500 hover:text-slate-800"
            >
              Clear Completed
            </button>
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {tasks.map((t) => {
              const isImage = t.file.type.startsWith("image/");
              const isVideo = t.file.type.startsWith("video/");
              return (
                <div
                  key={t.localId}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5 text-xs"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                    {t.uploadedAsset?.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={t.uploadedAsset.thumbnailUrl}
                        alt={t.file.name}
                        className="h-full w-full object-cover"
                      />
                    ) : t.previewUrl && isImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={t.previewUrl}
                        alt={t.file.name}
                        className="h-full w-full object-cover"
                      />
                    ) : isVideo ? (
                      <Film className="h-5 w-5 text-slate-500" aria-hidden="true" />
                    ) : (
                      <FileText className="h-5 w-5 text-rose-600" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-slate-900">
                        {t.file.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {formatBytesReadable(t.file.size)}
                      </span>
                    </div>

                    {t.status === "uploading" || t.status === "processing" || t.status === "waiting" ? (
                      <div className="space-y-1">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            style={{ width: `${t.progressPct}%` }}
                            className="h-full bg-burgundy-700 transition-all duration-150"
                          />
                        </div>
                        <p className="flex items-center gap-1.5 text-[11px] text-slate-600">
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          <span>
                            {t.status === "waiting"
                              ? "Waiting in queue..."
                              : t.status === "processing"
                                ? "Finalizing metadata in the database..."
                                : `Uploading ${t.progressPct}%`}
                          </span>
                        </p>
                      </div>
                    ) : t.status === "completed" ? (
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Completed & persisted</span>
                      </p>
                    ) : (
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.errorMessage ?? "Upload failed"}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {t.status === "failed" ? (
                      <button
                        type="button"
                        onClick={() => handleRetryTask(t)}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        title="Retry upload"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleCancelOrRemoveTask(t)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label={`Remove ${t.file.name}`}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
