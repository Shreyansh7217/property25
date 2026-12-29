"use client";

import * as React from "react";
import { Eye, History, Lock, RotateCcw, Search } from "lucide-react";
import {
  AdminDataTablePagination,
  AdminEmptyState,
  AdminErrorState,
  AdminSlideDrawer,
  AdminTableSkeleton,
} from "@/components/admin/admin-primitives";
import {
  AdminGovernanceSubnav,
  redactSensitiveAuditFields,
} from "@/components/admin/security-governance-primitives";
import { Button } from "@/components/ui/button";
import { formatCodeWords } from "@/lib/property/listing-words";

type AuditRow = {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  previousState: unknown;
  nextState: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  actor: { id: string; fullName: string; email: string } | null;
};

export function AuditLogConsole() {
  const [rows, setRows] = React.useState<AuditRow[]>([]);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [action, setAction] = React.useState("");
  const [entityType, setEntityType] = React.useState("");
  const [actorId, setActorId] = React.useState("");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [selectedRow, setSelectedRow] = React.useState<AuditRow | null>(null);
  const pageSize = 25;

  const load = React.useCallback(
    async (
      requestedPage = page,
      overrides?: {
        action?: string;
        entityType?: string;
        actorId?: string;
        from?: string;
        to?: string;
      }
    ) => {
      setLoading(true);
      setError("");
      const nextAction = overrides?.action ?? action;
      const nextEntity = overrides?.entityType ?? entityType;
      const nextActor = overrides?.actorId ?? actorId;
      const nextFrom = overrides?.from ?? from;
      const nextTo = overrides?.to ?? to;

      const query = new URLSearchParams({
        page: String(requestedPage),
        pageSize: String(pageSize),
      });
      if (nextAction.trim()) query.set("action", nextAction.trim());
      if (nextEntity.trim()) query.set("entityType", nextEntity.trim());
      if (nextActor.trim()) query.set("actorId", nextActor.trim());
      if (nextFrom) query.set("from", nextFrom);
      if (nextTo) query.set("to", nextTo);

      try {
        const response = await fetch(`/api/admin/cms/audit-logs?${query}`, {
          cache: "no-store",
        });
        const body = await response.json();
        if (!response.ok) {
          throw new Error(body.message ?? body.error ?? "Could not load audit logs.");
        }
        setRows(body.items ?? []);
        setTotal(body.total ?? 0);
        setPage(body.page ?? requestedPage);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load audit logs.");
      } finally {
        setLoading(false);
      }
    },
    [action, actorId, entityType, from, page, to]
  );

  React.useEffect(() => {
    void load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const hasFilters = Boolean(
    action.trim() || entityType.trim() || actorId.trim() || from || to
  );

  const clearFilters = () => {
    setAction("");
    setEntityType("");
    setActorId("");
    setFrom("");
    setTo("");
    void load(1, { action: "", entityType: "", actorId: "", from: "", to: "" });
  };

  return (
    <div className="space-y-4">
      <AdminGovernanceSubnav active="audit-logs" />

      {/* Quick Scope Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { label: "All Events", entity: "" },
          { label: "Users & Roles", entity: "User" },
          { label: "Properties", entity: "Property" },
          { label: "CMS Pages", entity: "CmsPage" },
          { label: "Feature Flags", entity: "FeatureFlag" },
          { label: "Verification", entity: "BusinessVerification" },
        ].map((chip) => {
          const isCurrent = entityType.trim().toLowerCase() === chip.entity.toLowerCase();
          return (
            <button
              key={chip.label}
              type="button"
              onClick={() => {
                setEntityType(chip.entity);
                void load(1, { entityType: chip.entity });
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                isCurrent
                  ? "border-burgundy-700 bg-burgundy-700 text-white"
                  : "border-p25-neutral-200 bg-surface text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <section className="rounded-xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void load(1);
          }}
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_1fr_1fr_auto]"
        >
          <label className="text-xs font-semibold text-primary">
            Action
            <input
              value={action}
              onChange={(event) => setAction(event.target.value)}
              placeholder="e.g., property.status.update"
              className="mt-1.5 h-9 w-full rounded-lg border border-border bg-section/50 px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-accent focus:bg-surface"
            />
          </label>
          <label className="text-xs font-semibold text-primary">
            Entity Type
            <input
              value={entityType}
              onChange={(event) => setEntityType(event.target.value)}
              placeholder="e.g., Property, CmsPage"
              className="mt-1.5 h-9 w-full rounded-lg border border-border bg-section/50 px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-accent focus:bg-surface"
            />
          </label>
          <label className="text-xs font-semibold text-primary">
            Actor ID
            <input
              value={actorId}
              onChange={(event) => setActorId(event.target.value)}
              placeholder="Admin User ID"
              className="mt-1.5 h-9 w-full rounded-lg border border-border bg-section/50 px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-accent focus:bg-surface"
            />
          </label>
          <label className="text-xs font-semibold text-primary">
            From Date
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="mt-1.5 h-9 w-full rounded-lg border border-border bg-section/50 px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-accent focus:bg-surface"
            />
          </label>
          <label className="text-xs font-semibold text-primary">
            Through Date
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="mt-1.5 h-9 w-full rounded-lg border border-border bg-section/50 px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-accent focus:bg-surface"
            />
          </label>
          <div className="flex items-end gap-2">
            <Button
              type="submit"
              size="sm"
              className="h-9 gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filter</span>
            </Button>
            {hasFilters ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={clearFilters}
                className="h-9 gap-1 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      {error ? (
        <AdminErrorState
          title="Could not load audit logs"
          message={error}
          onRetry={() => void load(page)}
        />
      ) : null}

      {loading ? (
        <AdminTableSkeleton
          rows={8}
          columns={5}
          showThumbnail={false}
          label="Loading audit logs..."
        />
      ) : rows.length === 0 ? (
        <AdminEmptyState
          icon={History}
          title="No audit records match these filters"
          description="Try widening your date range or clearing the action and entity filters."
          primaryAction={
            hasFilters ? { label: "Clear Filters", onClick: clearFilters } : undefined
          }
        />
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
          <div className="overflow-x-auto">
            <table role="table" className="p25-card-table w-full min-w-[880px] border-collapse text-left text-xs">
              <thead className="border-b border-border bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Authorized Actor</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Entity</th>
                  <th className="px-4 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-border">
                {rows.map((row) => (
                  <tr role="row" key={row.id} className="align-middle transition-colors hover:bg-section/50">
                    <td role="cell" className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {new Date(row.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td role="cell" data-label="Authorized Actor" className="px-4 py-3">
                      <span className="font-semibold text-primary">
                        {row.actor?.fullName ?? "System"}
                      </span>
                      {row.actor?.email ? (
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">
                          {row.actor.email}
                        </span>
                      ) : null}
                    </td>
                    <td role="cell" className="px-4 py-3">
                      <div className="text-xs font-semibold text-p25-neutral-900">
                        <span className="block font-sans">{formatCodeWords(row.action)}</span>
<span className="block font-mono text-[10.5px] font-normal opacity-80">{row.action}</span>
                      </div>
                    </td>
                    <td role="cell" data-label="Entity" className="px-4 py-3">
                      <span className="font-semibold text-primary">{row.entityType}</span>
                      <span
                        className="mt-0.5 block max-w-52 truncate font-mono text-[11px] text-muted-foreground"
                        title={row.entityId}
                      >
                        {row.entityId}
                      </span>
                    </td>
                    <td role="cell" className="whitespace-nowrap px-4 py-3 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedRow(row)}
                        className="h-7 gap-1 px-2.5 text-[11px]"
                      >
                        <Eye className="h-3 w-3" aria-hidden="true" />
                        <span>Inspect Change</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminDataTablePagination
            page={page}
            totalPages={pageCount}
            totalCount={total}
            disabled={loading}
            onPageChange={(nextPage) => void load(nextPage)}
          />
        </section>
      )}

      <AdminSlideDrawer
        open={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        title={selectedRow ? selectedRow.action : "Audit Entry"}
        subtitle={
          selectedRow
            ? `${selectedRow.entityType} · ${new Date(selectedRow.createdAt).toLocaleString("en-IN")}`
            : undefined
        }
        testId="audit-detail-drawer"
      >
        {selectedRow ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-section/60 p-4 text-xs leading-6">
              <div>
                <strong className="text-primary">Actor:</strong>{" "}
                <span className="text-muted-foreground">
                  {selectedRow.actor?.fullName ?? "System"}
                  {selectedRow.actor?.email ? ` (${selectedRow.actor.email})` : ""}
                </span>
              </div>
              <div>
                <strong className="text-primary">Entity ID:</strong>{" "}
                <code className="font-mono text-muted-foreground">{selectedRow.entityId}</code>
              </div>
              <div>
                <strong className="text-primary">Log ID:</strong>{" "}
                <code className="font-mono text-muted-foreground">{selectedRow.id}</code>
              </div>
              <div>
                <strong className="text-primary">IP Address:</strong>{" "}
                <span className="text-muted-foreground">{selectedRow.ipAddress ?? "Not recorded"}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-[11px] font-semibold text-amber-950">
              <Lock className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
              <span>
                Immutable audit record (read-only). Sensitive keys (tokens, secrets, passwords, hashes) are automatically redacted.
              </span>
            </div>
            <AuditJson
              label="Previous State"
              value={redactSensitiveAuditFields(selectedRow.previousState)}
            />
            <AuditJson
              label="Next State"
              value={redactSensitiveAuditFields(selectedRow.nextState)}
            />
          </div>
        ) : null}
      </AdminSlideDrawer>
    </div>
  );
}

function AuditJson({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="border-b border-border bg-section px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <pre className="max-h-64 overflow-auto bg-primary p-3.5 text-[11px] leading-5 text-slate-100">
        {value === null || value === undefined ? "null" : JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
