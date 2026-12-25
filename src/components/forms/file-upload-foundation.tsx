"use client";

import * as React from "react";
import { FileText, ImageIcon, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";

export interface SelectedUploadFile {
  id: string;
  file: File;
  previewUrl: string | null;
  progress?: number;
}

export interface FileUploadFoundationProps {
  accept?: string[];
  maxFiles?: number;
  maxSizeBytes?: number;
  files?: readonly SelectedUploadFile[];
  onFilesChange?: (files: SelectedUploadFile[]) => void;
  label?: string;
  helperText?: string;
  disabled?: boolean;
  className?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Reusable accessible file upload foundation (desktop drag-and-drop + mobile picker)
 * with MIME/size/quantity validation, safe local object-URL previews, progress display,
 * and automatic preview URL cleanup. Never uploads directly to production storage.
 */
export function FileUploadFoundation({
  accept = ["image/jpeg", "image/png", "image/webp"],
  maxFiles = 8,
  maxSizeBytes = 5 * 1024 * 1024,
  files: controlledFiles,
  onFilesChange,
  label = "Upload property photos",
  helperText = "JPG, PNG, or WebP up to 5 MB each.",
  disabled = false,
  className,
}: FileUploadFoundationProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const inputId = React.useId();
  const isControlled = controlledFiles !== undefined;
  const [internalFiles, setInternalFiles] = React.useState<SelectedUploadFile[]>([]);
  const [isDragging, setIsDragging] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const currentFiles = isControlled ? controlledFiles : internalFiles;

  // Revoke object URLs on unmount to avoid memory leaks
  const urlsRef = React.useRef<Set<string>>(new Set());
  React.useEffect(() => {
    const tracked = urlsRef.current;
    return () => {
      tracked.forEach((url) => URL.revokeObjectURL(url));
      tracked.clear();
    };
  }, []);

  const commitFiles = (next: SelectedUploadFile[]) => {
    if (!isControlled) {
      setInternalFiles(next);
    }
    onFilesChange?.(next);
  };

  const ingestFileList = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0 || disabled) return;
    setErrorMessage(null);

    const remainingSlots = maxFiles - currentFiles.length;
    if (remainingSlots <= 0) {
      setErrorMessage(`Maximum of ${maxFiles} files allowed.`);
      return;
    }

    const acceptedItems: SelectedUploadFile[] = [];
    const errors: string[] = [];

    Array.from(incoming).forEach((file) => {
      if (acceptedItems.length >= remainingSlots) {
        errors.push(`Limit of ${maxFiles} files reached.`);
        return;
      }
      if (accept.length > 0 && !accept.includes(file.type)) {
        errors.push(`${file.name}: unsupported file type.`);
        return;
      }
      if (file.size > maxSizeBytes) {
        errors.push(`${file.name}: exceeds ${formatBytes(maxSizeBytes)} limit.`);
        return;
      }

      const previewUrl =
        file.type.startsWith("image/") && typeof URL.createObjectURL === "function"
          ? URL.createObjectURL(file)
          : null;
      if (previewUrl) urlsRef.current.add(previewUrl);

      acceptedItems.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        previewUrl,
        progress: 100,
      });
    });

    if (errors.length > 0) {
      setErrorMessage(errors[0] ?? "Some files could not be added.");
    }
    if (acceptedItems.length > 0) {
      commitFiles([...currentFiles, ...acceptedItems]);
    }
  };

  const removeFile = (targetId: string) => {
    const target = currentFiles.find((item) => item.id === targetId);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
      urlsRef.current.delete(target.previewUrl);
    }
    commitFiles(currentFiles.filter((item) => item.id !== targetId));
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          ingestFileList(event.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border border-dashed px-5 py-7 text-center transition-colors",
          isDragging
            ? "border-primary bg-primary-subtle"
            : "border-border-strong bg-warm/60 hover:border-secondary",
          disabled && "cursor-not-allowed opacity-60"
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept.join(",")}
          multiple={maxFiles > 1}
          disabled={disabled}
          className="sr-only"
          onChange={(event) => {
            ingestFileList(event.target.files);
            event.target.value = "";
          }}
        />
        <div className="flex size-11 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 shadow-subtle">
          <UploadCloud className="size-5" aria-hidden="true" />
        </div>
        <p className="mt-3 text-sm font-semibold text-foreground">{label}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {helperText} ({currentFiles.length}/{maxFiles} selected)
        </p>
        <Button
          type="button"
          variant="outline"
          size="compact"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="mt-3.5"
        >
          Choose Files
        </Button>
      </div>

      {errorMessage ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errorMessage}
        </p>
      ) : null}

      {currentFiles.length > 0 ? (
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" aria-label="Selected files">
          {currentFiles.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-surface p-2.5"
            >
              {item.previewUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="size-12 shrink-0 rounded-md border border-border object-cover"
                />
              ) : (
                <div className="flex size-12 shrink-0 items-center justify-center rounded-md border border-border bg-surface-muted text-slate-blue-700">
                  {item.file.type.startsWith("image/") ? (
                    <ImageIcon className="size-5" aria-hidden="true" />
                  ) : (
                    <FileText className="size-5" aria-hidden="true" />
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">{item.file.name}</p>
                <p className="text-[11px] tabular-nums text-muted-foreground">
                  {formatBytes(item.file.size)}
                </p>
                {item.progress !== undefined && item.progress < 100 ? (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full bg-primary transition-[width] duration-fast"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                aria-label={`Remove ${item.file.name}`}
                disabled={disabled}
                onClick={() => removeFile(item.id)}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
