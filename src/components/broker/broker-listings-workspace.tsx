"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Eye, MessageSquare, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listingRequest } from "./listing-checkout";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
export type Inventory = {
  items: (ManagedPropertyRowDto & {
    paymentStatus: string | null;
    paymentOrderId: string | null;
    createdAt: string | null;
  })[];
  totalCount: number;
  page: number;
  totalPages: number;
};
const filters = [
  "ALL",
  "DRAFT",
  "PENDING_PAYMENT",
  "PAYMENT_FAILED",
  "PAYMENT_COMPLETED",
  "PENDING_APPROVAL",
  "APPROVED",
  "PUBLISHED",
  "REJECTED",
  "PAUSED",
  "EXPIRED",
  "SOLD",
  "RENTED",
  "ARCHIVED",
];
export function BrokerListingsWorkspace({ initial }: { initial: Inventory }) {
  const params = useSearchParams();
  const initialStatus = params.get("status") ?? "ALL";
  const [data, setData] = React.useState(initial);
  const [status, setStatus] = React.useState(initialStatus);
  const [q, setQ] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  async function load(filter = status, page = 1) {
    setBusy(true);
    setError("");
    try {
      setData(
        await listingRequest(
          `/api/broker/properties?status=${filter}&q=${encodeURIComponent(q)}&page=${page}`,
          undefined,
          "GET",
        ),
      );
      setStatus(filter);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function action(property: ManagedPropertyRowDto, command: string) {
    setBusy(true);
    setError("");
    try {
      await listingRequest(
        `/api/account/properties/${property.id}/status`,
        { action: command, expectedVersion: property.version },
        "PATCH",
      );
      await load(status, data.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#6B1D2F]">
            Workspace
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold">
            My Properties
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your portfolio, from first draft to published listing.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard/broker/listing-checkout">
              Listing checkout
            </Link>
          </Button>
          <Button asChild className="bg-[#6B1D2F] text-white">
            <Link href="/dashboard/broker/properties/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Property
            </Link>
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {filters.map((value) => (
          <button
            key={value}
            disabled={busy}
            onClick={() => load(value)}
            className={`rounded-full border px-3 py-2 text-xs ${status === value ? "border-[#6B1D2F] bg-[#6B1D2F] text-white" : "bg-white"}`}
          >
            {value
              .replaceAll("_", " ")
              .toLowerCase()
              .replace(/^./, (v) => v.toUpperCase())}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <Input
          placeholder="Search your properties"
          aria-label="Search properties"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Button variant="outline" disabled={busy} type="submit">
          <Search className="h-4 w-4" />
        </Button>
      </form>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        {data.items.map((property) => (
          <article
            key={property.id}
            className="overflow-hidden rounded-2xl border bg-white"
          >
            <div className="relative h-44 bg-[#F3EADA]">
              {property.coverImageUrl && (
                <Image
                  width={640}
                  height={300}
                  src={property.coverImageUrl}
                  alt={property.title}
                  className="h-full w-full object-cover"
                />
              )}
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium">
                {property.status === "ACTIVE"
                  ? "Published"
                  : property.status === "PENDING_MODERATION"
                    ? "Pending approval"
                    : (property.paymentStatus?.replaceAll("_", " ") ??
                      property.status.replaceAll("_", " "))}
              </span>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <p className="text-xs text-[#6B1D2F]">
                  {property.categoryName} · {property.propertyTypeName} ·{" "}
                  {property.purposeCode}
                </p>
                <h2 className="mt-2 text-lg font-semibold">{property.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {property.locality}, {property.city}
                </p>
                <p className="mt-3 text-xl font-bold">
                  {formatIndianPrice(property.price).compactFormatted}
                </p>
              </div>
              <div className="flex gap-5 border-y py-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  {property.viewsTotal} views
                </span>
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {property.enquiryCount} enquiries
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>
                  Created{" "}
                  {property.createdAt
                    ? new Date(property.createdAt).toLocaleDateString("en-IN")
                    : "—"}
                </span>
                <span>
                  Updated{" "}
                  {new Date(property.updatedAt).toLocaleDateString("en-IN")}
                </span>
              </div>
              {property.expiresAt && <p className="text-xs">Visibility ends {new Date(property.expiresAt).toLocaleString("en-IN")} · <Link className="underline" href={`/dashboard/broker/listing-checkout?renew=${property.id}`}>Renew for ₹49</Link></p>}
              {property.moderationReason && (
                <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  {property.moderationReason}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/dashboard/broker/properties/${property.id}`}>
                    View
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={`/dashboard/broker/properties/${property.id}/edit`}
                  >
                    Edit
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={`/dashboard/broker/properties/${property.id}/preview`}
                  >
                    Preview
                  </Link>
                </Button>
                {property.paymentOrderId && (
                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={`/dashboard/broker/payments/${property.paymentOrderId}`}
                    >
                      Payment
                    </Link>
                  </Button>
                )}
                {["REJECTED", "CHANGES_REQUESTED"].includes(
                  property.status,
                ) && (
                  <Button
                    disabled={busy}
                    size="sm"
                    onClick={() => action(property, "RESUBMIT")}
                  >
                    Resubmit
                  </Button>
                )}
                {property.status === "ACTIVE" && (
                  <Button
                    disabled={busy}
                    variant="outline"
                    size="sm"
                    onClick={() => action(property, "PAUSE")}
                  >
                    Pause
                  </Button>
                )}
                {property.status === "PAUSED" && (
                  <Button
                    disabled={busy}
                    variant="outline"
                    size="sm"
                    onClick={() => action(property, "RESUME")}
                  >
                    Resume
                  </Button>
                )}
                {property.status !== "ARCHIVED" && (
                  <Button
                    disabled={busy}
                    variant="ghost"
                    size="sm"
                    onClick={() => action(property, "ARCHIVE")}
                  >
                    Archive
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {!data.items.length && (
        <div className="rounded-2xl border border-dashed bg-white p-12 text-center">
          <h2 className="font-semibold">No properties in this view</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Save your first draft or choose another filter.
          </p>
        </div>
      )}
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          {data.totalCount} properties
        </span>
        <div className="flex gap-2">
          <Button
            disabled={busy || data.page <= 1}
            variant="outline"
            onClick={() => load(status, data.page - 1)}
          >
            Previous
          </Button>
          <Button
            disabled={busy || data.page >= data.totalPages}
            variant="outline"
            onClick={() => load(status, data.page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
