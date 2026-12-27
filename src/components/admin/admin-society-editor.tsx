"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  SOCIETY_COMMUNITY_TYPES,
  type SocietyCommunityType,
} from "@/lib/societies/constants";
import type { AdminSocietyDto } from "@/modules/societies/service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCodeWords } from "@/lib/property/listing-words";

export function AdminSocietyEditor({
  mode,
  initialSociety,
}: {
  mode: "create" | "edit";
  initialSociety?: AdminSocietyDto | null;
}) {
  const router = useRouter();
  const [name, setName] = React.useState(initialSociety?.name ?? "");
  const [slug, setSlug] = React.useState(initialSociety?.slug ?? "");
  const [communityType, setCommunityType] = React.useState<SocietyCommunityType>(
    initialSociety?.communityType ?? "RESIDENTIAL_APARTMENT_SOCIETY"
  );
  const [stateName, setStateName] = React.useState(initialSociety?.stateName ?? "Karnataka");
  const [cityName, setCityName] = React.useState(initialSociety?.cityName ?? "Bengaluru");
  const [localityName, setLocalityName] = React.useState(
    initialSociety?.localityName ?? "Whitefield"
  );
  const [pincode, setPincode] = React.useState(initialSociety?.pincode ?? "");
  const [publicAddressContext, setPublicAddressContext] = React.useState(
    initialSociety?.publicAddressContext ?? ""
  );
  const [description, setDescription] = React.useState(initialSociety?.description ?? "");
  const [alternateNamesRaw, setAlternateNamesRaw] = React.useState(
    (initialSociety?.alternateNames ?? []).join(", ")
  );
  const [projectId, setProjectId] = React.useState(initialSociety?.projectId ?? "");
  const [developerId, setDeveloperId] = React.useState(initialSociety?.developerId ?? "");
  const [sourceName, setSourceName] = React.useState(initialSociety?.sourceName ?? "");
  const [sourceReference, setSourceReference] = React.useState(
    initialSociety?.sourceReference ?? ""
  );
  const [coverImageUrl, setCoverImageUrl] = React.useState(
    initialSociety?.coverImageUrl ?? ""
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const alternateNames = alternateNamesRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Record<string, unknown> = {
        name,
        ...(slug.trim() ? { slug: slug.trim() } : {}),
        communityType,
        stateName,
        cityName,
        localityName,
        pincode: pincode.trim() || null,
        publicAddressContext: publicAddressContext.trim() || null,
        description,
        alternateNames,
        projectId: projectId.trim() || null,
        developerId: developerId.trim() || null,
        sourceName: sourceName.trim() || null,
        sourceReference: sourceReference.trim() || null,
        coverImageUrl: coverImageUrl.trim() || null,
      };

      const isEdit = mode === "edit" && initialSociety;
      if (isEdit) {
        payload.expectedVersion = initialSociety.version;
      }

      const res = await fetch(
        isEdit ? `/api/admin/societies/${initialSociety.id}` : "/api/admin/societies",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Unable to save society record.");
        return;
      }

      setSuccess(
        isEdit
          ? "Draft society updated."
          : "Draft society created. Review details and preview before publication."
      );
      if (!isEdit && body.society?.id) {
        router.push(`/admin/societies/${body.society.id}/edit`);
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error while saving housing society.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusAction = async (nextStatus: "ACTIVE" | "DRAFT" | "ARCHIVED") => {
    if (!initialSociety) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/societies/${initialSociety.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Unable to update publication status.");
        return;
      }
      setSuccess(`Society status updated to ${nextStatus}.`);
      router.refresh();
    } catch {
      setError("Network error while updating society status.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
      ) : null}

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-primary">
              Society details, location and source
            </h2>
            <p className="text-xs text-muted-foreground">
              Do not add residents&apos; contact details, unconfirmed resident counts or made-up ratings.
            </p>
          </div>
          {initialSociety ? (
            <div className="flex items-center gap-2">
              <Badge variant="outline">{initialSociety.status}</Badge>
              <Button asChild size="sm" variant="outline" className="h-8 gap-1 text-xs">
                <Link href={`/admin/societies/${initialSociety.id}/preview`}>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Private Preview</span>
                </Link>
              </Button>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="soc-name" className="block text-xs font-semibold text-primary">
              Public Society Name *
            </label>
            <input
              id="soc-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>
          <div>
            <label htmlFor="soc-slug" className="block text-xs font-semibold text-primary">
              Page address (slug) (auto-generated if blank)
            </label>
            <input
              id="soc-slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. elmwood-court-indiranagar-bengaluru"
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-primary"
            />
          </div>

          <div>
            <label htmlFor="soc-type" className="block text-xs font-semibold text-primary">
              Community Classification *
            </label>
            <select
              id="soc-type"
              value={communityType}
              onChange={(e) => setCommunityType(e.target.value as SocietyCommunityType)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            >
              {SOCIETY_COMMUNITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {formatCodeWords(t)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="soc-aliases" className="block text-xs font-semibold text-primary">
              Alternate / Known Names (comma separated)
            </label>
            <input
              id="soc-aliases"
              value={alternateNamesRaw}
              onChange={(e) => setAlternateNamesRaw(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>

          <div>
            <label htmlFor="soc-state" className="block text-xs font-semibold text-primary">
              State / UT *
            </label>
            <input
              id="soc-state"
              required
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>
          <div>
            <label htmlFor="soc-city" className="block text-xs font-semibold text-primary">
              Canonical City *
            </label>
            <input
              id="soc-city"
              required
              value={cityName}
              onChange={(e) => setCityName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>
          <div>
            <label htmlFor="soc-locality" className="block text-xs font-semibold text-primary">
              Canonical Locality *
            </label>
            <input
              id="soc-locality"
              required
              value={localityName}
              onChange={(e) => setLocalityName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>
          <div>
            <label htmlFor="soc-pin" className="block text-xs font-semibold text-primary">
              6-Digit PIN Code
            </label>
            <input
              id="soc-pin"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>

          <div>
            <label htmlFor="soc-proj" className="block text-xs font-semibold text-primary">
              Optional Linked Project ID
            </label>
            <input
              id="soc-proj"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-primary"
            />
          </div>
          <div>
            <label htmlFor="soc-dev" className="block text-xs font-semibold text-primary">
              Optional Originating Developer ID
            </label>
            <input
              id="soc-dev"
              value={developerId}
              onChange={(e) => setDeveloperId(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs text-primary"
            />
          </div>

          <div>
            <label htmlFor="soc-source" className="block text-xs font-semibold text-primary">
              Verification Source Name
            </label>
            <input
              id="soc-source"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>
          <div>
            <label htmlFor="soc-cover" className="block text-xs font-semibold text-primary">
              Approved Cover Media URL
            </label>
            <input
              id="soc-cover"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="/images/... or https://res.cloudinary.com/..."
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs text-primary"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="soc-addr" className="block text-xs font-semibold text-primary">
              Public Address Context (No Private Contacts)
            </label>
            <input
              id="soc-addr"
              value={publicAddressContext}
              onChange={(e) => setPublicAddressContext(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="soc-ref" className="block text-xs font-semibold text-primary">
              Source Reference / Documentation Note
            </label>
            <input
              id="soc-ref"
              value={sourceReference}
              onChange={(e) => setSourceReference(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="soc-desc" className="block text-xs font-semibold text-primary">
              Factual Community Overview (min 25 chars to publish) *
            </label>
            <textarea
              id="soc-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface p-3 text-sm text-primary"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {initialSociety && initialSociety.status !== "ACTIVE" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => handleStatusAction("ACTIVE")}
              className="gap-1.5 border-emerald-300 text-emerald-800 hover:bg-emerald-50"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Publish Society</span>
            </Button>
          ) : null}
          {initialSociety && initialSociety.status === "ACTIVE" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => handleStatusAction("DRAFT")}
            >
              Unpublish to Draft
            </Button>
          ) : null}
        </div>

        <Button type="submit" variant="accent" disabled={saving} className="gap-1.5">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{mode === "create" ? "Save Draft Society" : "Save Changes"}</span>
        </Button>
      </div>
    </form>
  );
}
