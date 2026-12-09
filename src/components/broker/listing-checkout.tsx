"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";

export const inr = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
type Quote = {
  unitAmountPaise: number;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: string;
};
type Batch = {
  _id: string;
  purchaseKind?: "INITIAL" | "RENEWAL";
  minimumProperties?: number;
  propertyIds: string[];
  properties: {
    id: string;
    title: string;
    location: string;
    type: string;
    propertyType: string;
    price: number;
    thumbnail: string | null;
    valid: boolean;
    issues: string[];
  }[];
  pricing: { taxLabel: string };
  quote: Quote | null;
  order: { _id: string; status: string } | null;
};
type Checkout = {
  id: string;
  status: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  propertyCount: number;
};
type Callback = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: () => void) => void;
    };
  }
}
export async function listingRequest<T>(
  url: string,
  body?: unknown,
  method = "POST",
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok)
    throw new Error(data.message || "The request could not be completed.");
  return data as T;
}
let checkoutScript: Promise<void> | undefined;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  checkoutScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () =>
      window.Razorpay ? resolve() : reject(new Error("Checkout did not load."));
    script.onerror = () => {
      checkoutScript = undefined;
      script.remove();
      reject(
        new Error("Unable to load Razorpay. Check your connection and retry."),
      );
    };
    document.body.appendChild(script);
  });
  return checkoutScript;
}
export function ListingCheckout({
  initialBatch,
  candidates,
  unitAmountPaise,
  maxProperties,
  broker,
  workspace = "broker",
  availableEntitlement = false,
  resumeBatchId,
  renewalPropertyId,
}: {
  workspace?: "broker" | "owner";
  availableEntitlement?: boolean;
  initialBatch: Batch | null;
  candidates: ManagedPropertyRowDto[];
  unitAmountPaise: number;
  maxProperties: number;
  broker: { name: string; email: string };
  resumeBatchId?: string;
  renewalPropertyId?: string;
}) {
  const dashboardBase = `/dashboard/${workspace}`;
  const batchStorageKey=`property25-listing-batch:${workspace}`;
  const covered = workspace === "owner" && availableEntitlement;

  const router = useRouter();
  const [batch, setBatch] = React.useState(initialBatch);
  const [selected, setSelected] = React.useState<string[]>(
    initialBatch?.propertyIds ?? (renewalPropertyId ? [renewalPropertyId] : []),
  );
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [available, setAvailable] = React.useState(candidates);
  const [candidatePage, setCandidatePage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(candidates.length === 20);
  React.useEffect(() => {
    if (resumeBatchId || initialBatch || renewalPropertyId) return;
    const saved = localStorage.getItem(batchStorageKey);
    if (saved)
      void listingRequest<Batch>(
        `/api/listing-batches/${saved}`,
        undefined,
        "GET",
      )
        .then((value) => {
          setBatch(value);
          setSelected(value.propertyIds);
        })
        .catch(() => localStorage.removeItem(batchStorageKey));
  }, [initialBatch, resumeBatchId, batchStorageKey, renewalPropertyId]);
  function toggle(id: string) {
    if (batch?.order) return;
    if (selected.includes(id))
      setSelected(selected.filter((value) => value !== id));
    else if (selected.length < maxProperties) setSelected([...selected, id]);
    else
      setError(
        `Each payment supports up to ${maxProperties} properties. Save another batch for the rest.`,
      );
  }
  async function saveBatch() {
    const saved = await listingRequest<{ _id: string }>(
      batch ? `/api/listing-batches/${batch._id}` : "/api/listing-batches",
      { propertyIds: selected },
      batch ? "PATCH" : "POST",
    );
    const value = await listingRequest<Batch>(
      `/api/listing-batches/${saved._id}`,
      undefined,
      "GET",
    );
    setBatch(value);
    localStorage.setItem(batchStorageKey, saved._id);
    router.replace(`${dashboardBase}/listing-checkout?batch=${saved._id}`);
    return value;
  }
  async function review() {
    setBusy(true);
    setError("");
    try {
      await saveBatch();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function pay() {
    setBusy(true);
    setError("");
    try {
      const current = batch?.order ? batch : await saveBatch();
      if (!current.quote || !current.properties.every((p) => p.valid))
        throw new Error(
          "Complete the highlighted listing details before payment.",
        );
      if (workspace === "owner" && availableEntitlement) {
        await listingRequest(
          `/api/listing-batches/${current._id}/submit-owner`,
          {},
        );
        router.push(`${dashboardBase}/properties`);
        return;
      }
      const order = await listingRequest<Checkout>(
        "/api/payments/create-order",
        { batchId: current._id },
      );
      if (order.status === "CAPTURED") {
        router.push(`${dashboardBase}/payments/${order.id}`);
        return;
      }
      if (["REFUNDED", "PARTIALLY_REFUNDED"].includes(order.status))
        throw new Error(
          "This payment has a refund. Contact support before another submission.",
        );
      await loadCheckout();
      const checkout = new window.Razorpay!({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "property25",
        description: `${order.propertyCount} property listing${order.propertyCount === 1 ? "" : "s"}`,
        prefill: broker,
        theme: { color: "#6B1D2F" },
        modal: {
          ondismiss: () => {
            setBusy(false);
            router.push(`${dashboardBase}/payments/${order.id}`);
          },
        },
        handler: async (response: Callback) => {
          try {
            await listingRequest("/api/payments/verify", response);
            localStorage.removeItem(batchStorageKey);
            router.push(`${dashboardBase}/payment-success?order=${order.id}`);
          } catch (e) {
            setError((e as Error).message);
            router.push(`${dashboardBase}/payments/${order.id}`);
          } finally {
            setBusy(false);
          }
        },
      });
      checkout.on("payment.failed", () => {
        setBusy(false);
        router.push(`${dashboardBase}/payment-failed?order=${order.id}`);
      });
      checkout.open();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  const unchanged =
    batch && JSON.stringify(batch.propertyIds) === JSON.stringify(selected);
  const quote = unchanged ? batch.quote : null;
  const minimumProperties = batch?.minimumProperties ?? (workspace === "owner" || renewalPropertyId ? 1 : 5);
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-5">
        <BrandLogo variant="header" />
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <LockKeyhole className="h-4 w-4" /> Secure checkout
        </span>
        <Link
          href={`${dashboardBase}/properties`}
          className="flex items-center gap-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" /> Back to properties
        </Link>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[.2em] text-[#6B1D2F]">
          Your next listing starts here
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Complete Your Property Listing
        </h1>
        <p className="mt-3 text-muted-foreground">
          Each listing is visible for 30 days from publication. Edits remain available.
          {workspace === "owner" ? " New listing ₹99; renewal ₹149." : " New listings ₹25 each, minimum 5 per payment; renewals ₹49 each."}
        </p>
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <div className="flex justify-between">
            <h2 className="font-semibold">Selected properties</h2>
            <span className="text-sm text-muted-foreground">
              {selected.length} / {maxProperties}
            </span>
          </div>
          {batch &&
            unchanged &&
            batch.properties.map((property) => (
              <article
                key={property.id}
                className="flex gap-4 rounded-2xl border bg-white p-4"
              >
                {property.thumbnail ? (
                  <Image
                    width={96}
                    height={80}
                    src={property.thumbnail}
                    alt=""
                    className="h-20 w-24 rounded-xl object-cover"
                  />
                ) : (
                  <div className="h-20 w-24 rounded-xl bg-[#FAF6F0]" />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{property.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {property.location} · {property.propertyType} ·{" "}
                    {property.type === "BUY"
                      ? "Sale"
                      : property.type === "RENT"
                        ? "Rent"
                        : "Lease"}
                  </p>
                  <p className="mt-2 text-sm font-medium text-[#6B1D2F]">
                    {covered
                      ? "Current listing period is already paid"
                      : `${inr(batch.quote?.unitAmountPaise ?? unitAmountPaise)} listing fee`}
                  </p>
                  {property.valid ? (
                    <p className="mt-1 text-xs text-green-700">
                      Ready for checkout
                    </p>
                  ) : (
                    <div className="mt-2 text-xs text-red-700">
                      {property.issues.slice(0, 4).join(" ")}{" "}
                      <Link
                        className="underline"
                        href={`${dashboardBase}/properties/${property.id}/edit`}
                      >
                        Complete listing
                      </Link>
                    </div>
                  )}
                </div>
                {!batch.order && (
                  <button
                    aria-label={`Remove ${property.title}`}
                    onClick={() => toggle(property.id)}
                    className="self-start rounded p-1 hover:bg-stone-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </article>
            ))}
          {!batch?.order && (
            <div className="rounded-2xl border bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold">{renewalPropertyId || batch?.purchaseKind === "RENEWAL" ? "Choose properties to renew" : "Choose saved drafts"}</h3>
                <Link
                  className="text-sm text-[#6B1D2F]"
                  href={`${dashboardBase}/properties/new`}
                >
                  + Create property
                </Link>
              </div>
              {!available.length && (
                <p className="text-sm text-muted-foreground">
                  Create and save a property draft to start a listing batch.
                </p>
              )}
              <div className="space-y-2">
                {available.map((property) => (
                  <label
                    key={property.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${selected.includes(property.id) ? "border-[#6B1D2F] bg-[#6B1D2F]/5" : "hover:bg-stone-50"}`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(property.id)}
                      onChange={() => toggle(property.id)}
                      className="accent-[#6B1D2F]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {property.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {property.locality}, {property.city} ·{" "}
                        {property.purposeCode}
                      </p>
                    </div>
                    <span className="text-xs">
                      {property.status.replaceAll("_", " ")}
                    </span>
                  </label>
                ))}
              </div>
              {hasMore && (
                <Button
                  variant="ghost"
                  className="mt-3"
                  onClick={async () => {
                    try {
                      const result = await listingRequest<{
                        items: ManagedPropertyRowDto[];
                        totalPages: number;
                      }>(
                        workspace === "owner"
                          ? `/api/account/properties?page=${candidatePage + 1}&pageSize=20&status=DRAFT`
                          : `/api/broker/properties?eligible=true&page=${candidatePage + 1}`,
                        undefined,
                        "GET",
                      );
                      setAvailable([...available, ...result.items]);
                      setCandidatePage(candidatePage + 1);
                      setHasMore(candidatePage + 1 < result.totalPages);
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  Load more drafts
                </Button>
              )}
              <Button
                variant="outline"
                disabled={busy}
                className="mt-4 w-full"
                onClick={review}
              >
                <Check className="mr-2 h-4 w-4" />
                {covered
                  ? "Save property & review submission"
                  : "Save batch & review price"}
              </Button>
            </div>
          )}
        </div>
        <aside className="rounded-2xl border bg-white p-6 shadow-sm xl:sticky xl:top-24">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6B1D2F]">
            Order summary
          </span>
          <h2 className="mt-3 text-2xl font-bold">Ready when you are.</h2>
          <p className="mt-3 text-sm">{batch?.purchaseKind === "RENEWAL" ? "Renew for another 30 days" : `Minimum ${minimumProperties} ${minimumProperties === 1 ? "property" : "properties"} per payment`}</p>
          <dl className="my-6 space-y-4 text-sm">
            <div className="flex justify-between">
              <dt>Properties</dt>
              <dd>{selected.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{covered ? "Paid listing period" : "Price per listing"}</dt>
              <dd>
                {covered
                  ? "Already paid"
                  : inr(quote?.unitAmountPaise ?? unitAmountPaise)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>
                {covered
                  ? inr(0)
                  : quote
                    ? inr(quote.subtotalPaise)
                    : "Review batch"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Taxes</dt>
              <dd className="text-right">
                {covered
                  ? "No additional payment"
                  : quote
                    ? quote.taxPaise
                      ? `${batch?.pricing.taxLabel}: ${inr(quote.taxPaise)}`
                      : batch?.pricing.taxLabel
                    : "Shown on review"}
              </dd>
            </div>
            <div className="flex justify-between border-t pt-4 text-lg font-bold">
              <dt>Total payable</dt>
              <dd>{covered ? inr(0) : quote ? inr(quote.totalPaise) : "—"}</dd>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <dt>Payment currency</dt>
              <dd>INR</dd>
            </div>
          </dl>
          <Button
            className="w-full bg-[#6B1D2F] py-6 text-white hover:bg-[#541524]"
            disabled={
              busy ||
              selected.length < minimumProperties ||
              !quote ||
              !batch?.properties.every((p) => p.valid)
            }
            onClick={pay}
          >
            {busy
              ? "Please wait…"
              : availableEntitlement
                ? "Use paid entitlement & submit"
                : `Pay ${quote ? inr(quote.totalPaise) : ""} & Submit Listings`}
          </Button>
          <p className="mt-4 flex gap-2 text-xs leading-5 text-muted-foreground">
            <ShieldCheck className="mt-1 h-4 w-4 shrink-0" />
            {covered
              ? "Your original payment covers this eligible replacement. Your listing still requires property approval."
              : "Payments are processed by Razorpay. Listings remain subject to admin approval after payment."}
          </p>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            By continuing you accept our{" "}
            <Link href="/terms-and-conditions" className="underline">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/refund-policy" className="underline">
              refund policy
            </Link>
            . Need help?{" "}
            <Link href="/dashboard/support" className="underline">
              Contact support
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
