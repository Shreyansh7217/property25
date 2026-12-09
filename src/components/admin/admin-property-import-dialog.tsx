"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatIndianPrice } from "@/lib/utils/format";
import type { PropertyImportExecutionSummary } from "@/modules/properties/inventory-import-service";

interface AdminPropertyImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: (createdCount: number) => void;
}

const MAX_CLIENT_BYTES = 2 * 1024 * 1024;

export function AdminPropertyImportDialog({
  open,
  onOpenChange,
  onImported,
}: AdminPropertyImportDialogProps) {
  const [csvText, setCsvText] = React.useState("");
  const [fileName, setFileName] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [preview, setPreview] = React.useState<PropertyImportExecutionSummary | null>(null);
  const [importResult, setImportResult] =
    React.useState<PropertyImportExecutionSummary | null>(null);

  const resetState = () => {
    setCsvText("");
    setFileName("");
    setError("");
    setPreview(null);
    setImportResult(null);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) resetState();
    onOpenChange(next);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    setPreview(null);
    setImportResult(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a valid .csv file matching the property25 CSV template.");
      return;
    }
    if (file.size > MAX_CLIENT_BYTES) {
      setError("CSV file exceeds the 2 MB maximum upload limit.");
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
  };

  const runPreview = async () => {
    if (!csvText.trim()) {
      setError("Upload a CSV file or paste CSV rows before running validation preview.");
      return;
    }
    setLoading(true);
    setError("");
    setImportResult(null);
    try {
      const res = await fetch("/api/admin/properties/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "PREVIEW", csvText }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error ?? body.message ?? "CSV validation preview failed.");
      }
      setPreview(body as PropertyImportExecutionSummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not validate CSV file.");
    } finally {
      setLoading(false);
    }
  };

  const runDraftImport = async () => {
    if (!preview || preview.validation.validRowsCount === 0) return;
    setImporting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/properties/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "IMPORT_DRAFTS", csvText }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error ?? body.message ?? "Draft import failed.");
      }
      const summary = body as PropertyImportExecutionSummary;
      setImportResult(summary);
      if (summary.createdDrafts.length > 0) {
        onImported(summary.createdDrafts.length);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create draft properties.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <FileSpreadsheet className="h-5 w-5 text-accent" aria-hidden="true" />
            <span>Import Verified Property Inventory (Drafts Only)</span>
          </DialogTitle>
          <DialogDescription>
            Validate partner or developer CSV inventory against property25&apos;s active
            taxonomy and India locations. Valid rows are created strictly as unpublished{" "}
            <span className="font-semibold text-primary">DRAFT</span> listings for Super Admin
            review — never auto-published.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-section/60 p-3">
            <div className="text-xs text-muted-foreground">
              <p className="font-semibold text-primary">Step 1 — Use the Official CSV Schema</p>
              <p>Max 200 rows · 2 MB limit · Requires provenance &amp; publication permission ref.</p>
            </div>
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
              <a href="/api/admin/properties/import/template" download>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download CSV Template</span>
              </a>
            </Button>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="admin-property-csv-file"
              className="block text-xs font-semibold text-primary"
            >
              Step 2 — Upload CSV File or Paste CSV Content
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="admin-property-csv-file"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleFileChange(e)}
                className="block w-full max-w-sm rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs file:mr-2 file:rounded-md file:border-0 file:bg-accent/10 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-accent"
              />
              {fileName ? (
                <Badge variant="outline" className="text-[11px]">
                  {fileName}
                </Badge>
              ) : null}
            </div>
            <textarea
              aria-label="CSV content for property draft import"
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setPreview(null);
                setImportResult(null);
              }}
              rows={5}
              placeholder="Paste CSV rows starting with the header row (externalSourceId,title,listingPurpose,category,propertyType,...)..."
              className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-primary focus:border-accent focus:outline-none"
            />
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {preview ? (
            <div className="space-y-3 rounded-xl border border-border bg-section/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Dry-Run Validation Preview (Zero Database Writes)
                </p>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {preview.importBatchId}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg border border-border bg-surface p-2.5">
                  <p className="text-[11px] text-muted-foreground">Total Rows</p>
                  <p className="text-lg font-bold text-primary">{preview.validation.totalRows}</p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5">
                  <p className="text-[11px] text-emerald-800">Valid Drafts</p>
                  <p className="text-lg font-bold text-emerald-900">
                    {preview.validation.validRowsCount}
                  </p>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50/70 p-2.5">
                  <p className="text-[11px] text-red-800">Invalid Rows</p>
                  <p className="text-lg font-bold text-red-900">
                    {preview.validation.invalidRowsCount}
                  </p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
                  <p className="text-[11px] text-amber-800">Duplicate Flags</p>
                  <p className="text-lg font-bold text-amber-900">
                    {preview.validation.duplicateFlags.length}
                  </p>
                </div>
              </div>

              {preview.validation.duplicateFlags.length > 0 ? (
                <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    Duplicate &amp; Similarity Review Notices
                  </p>
                  <ul className="list-disc space-y-1 pl-4">
                    {preview.validation.duplicateFlags.slice(0, 8).map((flag, i) => (
                      <li key={`${flag.rowNumber}-${i}`}>
                        Row {flag.rowNumber} ({flag.externalSourceId}): {flag.message}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {preview.validation.errors.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-red-800">
                    Row-Level Validation Errors ({preview.validation.errors.length})
                  </p>
                  <div className="max-h-44 overflow-auto rounded-lg border border-red-200 bg-surface">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-border bg-red-50/60 text-red-900">
                        <tr>
                          <th className="px-2.5 py-1.5">Row</th>
                          <th className="px-2.5 py-1.5">Field</th>
                          <th className="px-2.5 py-1.5">Error &amp; Suggested Correction</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {preview.validation.errors.slice(0, 25).map((err, idx) => (
                          <tr key={`${err.rowNumber}-${err.field}-${idx}`}>
                            <td className="px-2.5 py-1.5 font-mono">{err.rowNumber}</td>
                            <td className="px-2.5 py-1.5 font-mono text-red-800">{err.field}</td>
                            <td className="px-2.5 py-1.5">
                              <p className="font-medium text-primary">{err.error}</p>
                              <p className="text-muted-foreground">{err.suggestedCorrection}</p>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {preview.validation.validDrafts.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-emerald-900">
                    Ready to Import as Unpublished DRAFT ({preview.validation.validDrafts.length})
                  </p>
                  <div className="max-h-40 overflow-auto rounded-lg border border-border bg-surface">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-border bg-section/60 text-muted-foreground">
                        <tr>
                          <th className="px-2.5 py-1.5">Ext ID</th>
                          <th className="px-2.5 py-1.5">Title</th>
                          <th className="px-2.5 py-1.5">Location</th>
                          <th className="px-2.5 py-1.5">Price</th>
                          <th className="px-2.5 py-1.5">Target Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {preview.validation.validDrafts.slice(0, 15).map((row) => (
                          <tr key={`${row.rowNumber}-${row.externalSourceId}`}>
                            <td className="px-2.5 py-1.5 font-mono">{row.externalSourceId}</td>
                            <td className="px-2.5 py-1.5 font-medium text-primary">{row.title}</td>
                            <td className="px-2.5 py-1.5">
                              {row.localityName}, {row.cityName}
                            </td>
                            <td className="px-2.5 py-1.5 font-semibold">
                              {formatIndianPrice(row.price).compactFormatted}
                            </td>
                            <td className="px-2.5 py-1.5">
                              <Badge variant="outline" className="text-[10px]">
                                DRAFT
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {importResult ? (
            <div
              role="status"
              className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950"
            >
              <p className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Created {importResult.createdDrafts.length} unpublished DRAFT{" "}
                {importResult.createdDrafts.length === 1 ? "listing" : "listings"} (zero auto-published).
              </p>
              {importResult.createdDrafts.length > 0 ? (
                <ul className="space-y-1 pl-5">
                  {importResult.createdDrafts.slice(0, 10).map((d) => (
                    <li key={d.propertyId} className="list-disc">
                      <span className="font-mono">{d.referenceCode}</span> — {d.title}{" "}
                      <Link
                        href={`/admin/properties/${d.propertyId}/edit`}
                        className="font-semibold text-accent underline"
                      >
                        Review Draft
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Close
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={loading || importing || !csvText.trim()}
            onClick={() => void runPreview()}
            className="gap-1.5"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Validate &amp; Preview</span>
          </Button>
          <Button
            type="button"
            variant="accent"
            disabled={
              importing ||
              loading ||
              !preview ||
              preview.validation.validRowsCount === 0 ||
              Boolean(importResult)
            }
            onClick={() => void runDraftImport()}
            className="gap-1.5"
          >
            {importing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              Import {preview?.validation.validRowsCount ?? 0} as Drafts
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
