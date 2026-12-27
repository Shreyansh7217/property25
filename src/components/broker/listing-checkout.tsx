"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  LockKeyhole,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import {
  DuplicatePaymentGuardBanner,
  formatInrExactPaise,
} from "@/components/broker/broker-commercial-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPurposeLabel } from "@/components/broker/broker-property-primitives";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { cn } from "@/lib/utils/cn";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

/**
 * Exact integer-paise Indian currency formatter (e.g. 2500 -> "₹25.00", 125000 -> "₹1,250.00").
 * Preserved export name `inr` for full backward compatibility across broker & owner workspaces.
 */
export const inr = (paise: number, currency = "INR") =>
  formatInrExactPaise(paise, currency).formatted;

export type ListingCheckoutQuote = {
  unitAmountPaise: number;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: string;
};

export type ListingCheckoutBatch = {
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
  quote: ListingCheckoutQuote | null;
  order: { _id: string; status: string } | null;
};

type CheckoutOrderPayload = {
  id: string;
  status: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  propertyCount: number;
};

type RazorpayCallback = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export type CheckoutFlowPhase =
  | "READY"
  | "SAVING_BATCH"
  | "CREATING_ORDER"
  | "OPENING_GATEWAY"
  | "VERIFYING_PAYMENT";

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
  method = "POST"
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }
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
      window.Razorpay
        ? resolve()
        : reject(new Error("Razorpay Checkout did not load."));
    script.onerror = () => {
      checkoutScript = undefined;
      script.remove();
      reject(
        new Error("Unable to load Razorpay. Check your connection and retry.")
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
  initialPhase = "READY",
  onRequest,
}: {
  workspace?: "broker" | "owner";
  availableEntitlement?: boolean;
  initialBatch: ListingCheckoutBatch | null;
  candidates: ManagedPropertyRowDto[];
  unitAmountPaise: number;
  maxProperties: number;
  broker: { name: string; email: string };
  resumeBatchId?: string;
  renewalPropertyId?: string;
  /** Used strictly by tests / dev showroom to inspect processing & verification states */
  initialPhase?: CheckoutFlowPhase;
  /** Optional request override for isolated tests & dev showroom */
  onRequest?: <T>(url: string, body?: unknown, method?: string) => Promise<T>;
}) {
  const dashboardBase = `/dashboard/${workspace}`;
  const batchStorageKey = `property25-listing-batch:${workspace}`;
  const covered = workspace === "owner" && availableEntitlement;
  const doRequest = onRequest ?? listingRequest;

  const router = useRouter();
  const [batch, setBatch] = React.useState<ListingCheckoutBatch | null>(
    initialBatch
  );
  const [selected, setSelected] = React.useState<string[]>(
    initialBatch?.propertyIds ?? (renewalPropertyId ? [renewalPropertyId] : [])
  );
  const [phase, setPhase] = React.useState<CheckoutFlowPhase>(initialPhase);
  const [error, setError] = React.useState("");
  const [available, setAvailable] = React.useState(candidates);
  const [candidatePage, setCandidatePage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(candidates.length === 20);
  const submittingRef = React.useRef(false);

  const busy = phase !== "READY";

  React.useEffect(() => {
    if (resumeBatchId || initialBatch || renewalPropertyId || onRequest) return;
    try {
      const saved = window.localStorage.getItem(batchStorageKey);
      if (saved) {
        void listingRequest<ListingCheckoutBatch>(
          `/api/listing-batches/${saved}`,
          undefined,
          "GET"
        )
          .then((value) => {
            setBatch(value);
            setSelected(value.propertyIds);
          })
          .catch(() => {
            try {
              window.localStorage.removeItem(batchStorageKey);
            } catch {
              // Ignore storage cleanup error
            }
          });
      }
    } catch {
      // Ignore storage access errors
    }
  }, [initialBatch, resumeBatchId, batchStorageKey, renewalPropertyId, onRequest]);

  function toggle(id: string) {
    if (batch?.order || busy) return;
    setError("");
    if (selected.includes(id)) {
      setSelected(selected.filter((value) => value !== id));
    } else if (selected.length < maxProperties) {
      setSelected([...selected, id]);
    } else {
      setError(
        `Each payment supports up to ${maxProperties} properties. Save another batch for the rest.`
      );
    }
  }

  async function saveBatch() {
    const saved = await doRequest<{ _id: string }>(
      batch ? `/api/listing-batches/${batch._id}` : "/api/listing-batches",
      { propertyIds: selected },
      batch ? "PATCH" : "POST"
    );
    const value = await doRequest<ListingCheckoutBatch>(
      `/api/listing-batches/${saved._id}`,
      undefined,
      "GET"
    );
    setBatch(value);
    try {
      window.localStorage.setItem(batchStorageKey, saved._id);
    } catch {
      // Ignore storage write errors
    }
    router.replace(`${dashboardBase}/listing-checkout?batch=${saved._id}`);
    return value;
  }

  async function review() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPhase("SAVING_BATCH");
    setError("");
    try {
      await saveBatch();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPhase("READY");
      submittingRef.current = false;
    }
  }

  async function pay() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPhase("CREATING_ORDER");
    setError("");

    try {
      const current = batch?.order ? batch : await saveBatch();
      if (!current.quote || !current.properties.every((p) => p.valid)) {
        throw new Error(
          "Complete the highlighted listing details before continuing to payment."
        );
      }

      if (workspace === "owner" && availableEntitlement) {
        await doRequest(`/api/listing-batches/${current._id}/submit-owner`, {});
        router.push(`${dashboardBase}/properties`);
        return;
      }

      const order = await doRequest<CheckoutOrderPayload>(
        "/api/payments/create-order",
        { batchId: current._id }
      );

      if (order.status === "CAPTURED") {
        router.push(`${dashboardBase}/payments/${order.id}`);
        return;
      }

      if (["REFUNDED", "PARTIALLY_REFUNDED"].includes(order.status)) {
        throw new Error(
          "This payment has a recorded refund. Review payment history or contact support before creating another submission."
        );
      }

      setPhase("OPENING_GATEWAY");
      await loadCheckout();
      const checkout = new window.Razorpay!({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "property25",
        description: `${order.propertyCount} property listing${order.propertyCount === 1 ? "" : "s"}`,
        prefill: broker,
        theme: { color: "#6B0F29" },
        modal: {
          ondismiss: () => {
            setPhase("READY");
            submittingRef.current = false;
            router.push(`${dashboardBase}/payments/${order.id}`);
          },
        },
        handler: async (response: RazorpayCallback) => {
          setPhase("VERIFYING_PAYMENT");
          try {
            await doRequest("/api/payments/verify", response);
            try {
              window.localStorage.removeItem(batchStorageKey);
            } catch {
              // Ignore
            }
            router.push(`${dashboardBase}/payment-success?order=${order.id}`);
          } catch (e) {
            setError((e as Error).message);
            router.push(`${dashboardBase}/payments/${order.id}`);
          } finally {
            setPhase("READY");
            submittingRef.current = false;
          }
        },
      });
      checkout.on("payment.failed", () => {
        setPhase("READY");
        submittingRef.current = false;
        router.push(`${dashboardBase}/payment-failed?order=${order.id}`);
      });
      checkout.open();
    } catch (e) {
      setError((e as Error).message);
      setPhase("READY");
      submittingRef.current = false;
    }
  }

  const unchanged = Boolean(
    batch && JSON.stringify(batch.propertyIds) === JSON.stringify(selected)
  );
  const quote = unchanged ? batch?.quote ?? null : null;
  const isRenewal = Boolean(
    renewalPropertyId || batch?.purchaseKind === "RENEWAL"
  );
  const minimumProperties =
    batch?.minimumProperties ??
    (workspace === "owner" || isRenewal ? 1 : 5);
  const effectiveUnitPaise =
    quote?.unitAmountPaise ??
    (isRenewal ? (workspace === "owner" ? 14900 : 4900) : unitAmountPaise);
  const allReviewedValid = Boolean(
    batch && unchanged && batch.properties.every((p) => p.valid)
  );
  const invalidCount =
    batch && unchanged
      ? batch.properties.filter((p) => !p.valid).length
      : 0;
  const progressPct = Math.min(
    100,
    Math.round((selected.length / Math.max(1, minimumProperties)) * 100)
  );
  const remainingNeeded = Math.max(0, minimumProperties - selected.length);
  const totalMoney = quote
    ? formatInrExactPaise(quote.totalPaise, quote.currency)
    : null;

  return (
    <div
      className="mx-auto max-w-[1160px] space-y-5"
      data-testid="broker-listing-checkout"
    >
      {/* 1. Focused Checkout Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3.5 shadow-subtle">
        <div className="flex items-center gap-3">
          <BrandLogo variant="header" />
          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-border sm:inline-block"
          />
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-blue-700">
            <LockKeyhole className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Razorpay Verified Checkout</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <Link
            href={`${dashboardBase}/payments`}
            className="inline-flex items-center gap-1.5 text-slate-blue-700 transition-colors hover:text-primary"
          >
            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Payment History</span>
          </Link>
          <Link
            href={`${dashboardBase}/properties`}
            className="inline-flex items-center gap-1.5 text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Properties</span>
          </Link>
        </div>
      </header>

      {/* 2. Architectural Checkout Intro & Commercial Mode Banner */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isRenewal
                    ? "30-Day Listing Visibility Renewal"
                    : workspace === "owner"
                      ? "Self Owner Listing Checkout"
                      : `Broker ${BROKER_OFFER.newPrice} Listing Pack Checkout`}
                </span>
              </span>
              <Badge
                variant="outline"
                className="border-primary/25 bg-warm/70 text-[11px] font-semibold tabular-nums text-primary"
              >
                {inr(effectiveUnitPaise)} / listing · 30 days
              </Badge>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-[30px]">
              {isRenewal
                ? "Renew Property Visibility"
                : "Complete Your Listing Payment"}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {workspace === "owner"
                ? "Self Owner listings cost ₹99.00 for 30 days (₹149.00 renewal). Saving drafts is free; publication remains subject to admin approval."
                : isRenewal
                  ? `Choose the listings you want to keep live. Each renewal adds ${BROKER_OFFER.days} days for ${BROKER_OFFER.renewalPriceExact}. New listings are paid for separately.`
                  : `Choose at least ${BROKER_OFFER.minListings} saved drafts at ${BROKER_OFFER.newPriceExact} each (from ${BROKER_OFFER.minBatchPriceExact}). Each listing is live for ${BROKER_OFFER.days} days after approval.`}
            </p>
          </div>

          {/* Selection Threshold Indicator */}
          {!batch?.order ? (
            <div className="w-full rounded-xl border border-border bg-warm/55 p-3 text-xs lg:w-auto lg:min-w-[210px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  Selected Listings
                </span>
                <span className="font-mono font-bold tabular-nums text-primary">
                  {selected.length} / {maxProperties}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-200",
                    selected.length >= minimumProperties
                      ? "bg-success"
                      : "bg-primary"
                  )}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                {remainingNeeded > 0
                  ? `Select ${remainingNeeded} more ${
                      remainingNeeded === 1 ? "property" : "properties"
                    } to reach the minimum of ${minimumProperties}.`
                  : unchanged && quote
                    ? "Final price ready. You can pay now."
                    : workspace === "owner"
                      ? "Property selected. Continue to lock your server-calculated total."
                      : "Ready. Save your selection to see the final price."}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      {/* 3. Active Payment Processing / Verification Banner */}
      {phase === "CREATING_ORDER" ||
      phase === "OPENING_GATEWAY" ||
      phase === "VERIFYING_PAYMENT" ? (
        <section
          role="status"
          aria-live="polite"
          data-testid="checkout-processing-banner"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-primary/30 bg-primary-subtle p-4 text-xs sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <Loader2
              className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-primary"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">
                {phase === "VERIFYING_PAYMENT"
                  ? "Verifying your payment with Razorpay…"
                  : phase === "OPENING_GATEWAY"
                    ? "Razorpay Checkout is open — awaiting payment completion"
                    : "Preparing your Razorpay payment…"}
              </p>
              <p className="text-muted-foreground">
                Please wait while we confirm the transaction server-side. Do not
                refresh or pay again.
              </p>
            </div>
          </div>
          {totalMoney ? (
            <span className="shrink-0 font-display text-lg font-bold tabular-nums text-primary">
              {totalMoney.formatted}
            </span>
          ) : null}
        </section>
      ) : null}

      {/* Existing Order Lock Warning (Duplicate Prevention) */}
      {batch?.order ? (
        <DuplicatePaymentGuardBanner referenceId={batch.order._id} />
      ) : null}

      {/* Error Alert Banner */}
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-destructive/35 bg-destructive/10 p-4 text-xs font-medium text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex-1">{error}</div>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss checkout error"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* 4. 60/40 Desktop Split Checkout Grid */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Left Column: Reviewed Batch Items + Eligible Draft/Renewal Picker */}
        <div className="min-w-0 space-y-5">
          {/* Reviewed Batch Properties */}
          {batch && unchanged && batch.properties.length > 0 ? (
            <section
              aria-label="Reviewed checkout batch properties"
              className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-subtle"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-foreground">
                    Batch Review ({batch.properties.length}{" "}
                    {batch.properties.length === 1 ? "property" : "properties"})
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {invalidCount > 0
                      ? `${invalidCount} listing${invalidCount === 1 ? "" : "s"} need required details completed before checkout.`
                      : "All selected listings pass pre-checkout validation."}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[11px] font-semibold",
                    invalidCount === 0
                      ? "border-success/35 bg-success/10 text-success"
                      : "border-warning/40 bg-warning/10 text-warning"
                  )}
                >
                  {invalidCount === 0
                    ? "All Ready"
                    : `${invalidCount} Need Attention`}
                </Badge>
              </div>

              <div className="space-y-3">
                {batch.properties.map((property) => (
                  <article
                    key={property.id}
                    className={cn(
                      "flex flex-col gap-3.5 rounded-xl border p-3.5 sm:flex-row sm:items-start",
                      property.valid
                        ? "border-border bg-warm/25"
                        : "border-warning/45 bg-warning/5"
                    )}
                  >
                    <div className="relative h-20 w-full shrink-0 overflow-hidden rounded-lg border border-border bg-warm sm:w-24">
                      {property.thumbnail ? (
                        <Image
                          src={property.thumbnail}
                          alt={property.title}
                          fill
                          unoptimized={needsOriginalPhoto(property.thumbnail)}
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-blue-700/50">
                          <Building2 className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-snug text-foreground">
                          {property.title}
                        </h3>
                        <span className="shrink-0 font-display text-sm font-bold tabular-nums text-primary">
                          {covered
                            ? "₹0.00 (Covered)"
                            : inr(
                                batch.quote?.unitAmountPaise ??
                                  effectiveUnitPaise
                              )}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground">
                        {property.location} · {property.propertyType} ·{" "}
                        {property.type === "BUY"
                          ? "Sale"
                          : property.type === "RENT"
                            ? "Rent"
                            : "Lease"}
                      </p>

                      {property.valid ? (
                        <p className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-success">
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Ready for checkout</span>
                        </p>
                      ) : (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-lg border border-warning/35 bg-surface p-2 text-[11px] text-foreground">
                          <AlertTriangle
                            className="h-3.5 w-3.5 shrink-0 text-warning"
                            aria-hidden="true"
                          />
                          <span className="flex-1">
                            {property.issues.slice(0, 4).join(" ")}
                          </span>
                          <Link
                            className="font-semibold text-primary underline underline-offset-2"
                            href={`${dashboardBase}/properties/${property.id}/edit`}
                          >
                            Complete listing
                          </Link>
                        </div>
                      )}
                    </div>

                    {!batch.order ? (
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Remove ${property.title}`}
                        onClick={() => toggle(property.id)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center self-end rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive sm:self-start"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {/* Eligible Properties Selector */}
          {!batch?.order ? (
            <section
              aria-label="Eligible properties selector"
              className="rounded-2xl border border-border bg-surface p-5 shadow-subtle"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-foreground">
                    {isRenewal
                      ? workspace === "owner"
                        ? "Choose Your Property to Renew (₹149.00 · 30 days)"
                        : `Choose Properties to Renew (${BROKER_OFFER.renewalPriceExact} each)`
                      : workspace === "owner"
                        ? "Choose Your Property Draft (₹99.00 · 30 days)"
                        : "Choose Saved Drafts for Batch"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {isRenewal
                      ? "The extra 30 days are added after the payment is confirmed."
                      : workspace === "owner"
                        ? "Select your saved property draft, then review and lock your authoritative server quote."
                        : `Choose ${minimumProperties} to ${maxProperties} drafts, then check the price.`}
                  </p>
                </div>
                <Button
                  asChild
                  size="compact"
                  variant="outline"
                  className="h-9 gap-1.5 text-xs"
                >
                  <Link href={`${dashboardBase}/properties/new`}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Property Draft</span>
                  </Link>
                </Button>
              </div>

              {available.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-warm/40 px-5 py-8 text-center text-xs text-muted-foreground">
                  <Building2
                    className="mx-auto h-7 w-7 text-slate-blue-700/50"
                    aria-hidden="true"
                  />
                  <p className="mt-2 font-semibold text-foreground">
                    No eligible property drafts available yet
                  </p>
                  <p className="mx-auto mt-1 max-w-md leading-relaxed">
                    Create and save your residential, commercial, or land
                    property drafts for free, then return here to complete
                    checkout.
                  </p>
                  <Button asChild size="compact" className="mt-4 h-10 gap-1.5">
                    <Link href={`${dashboardBase}/properties/new`}>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Create First Property Draft</span>
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {available.map((property) => {
                    const isChecked = selected.includes(property.id);
                    return (
                      <label
                        key={property.id}
                        className={cn(
                          "flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors",
                          isChecked
                            ? "border-primary/45 bg-primary-subtle/60"
                            : "border-border bg-surface hover:bg-warm/45"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={busy}
                          onChange={() => toggle(property.id)}
                          className="h-4 w-4 shrink-0 rounded border-border accent-primary"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
                            {property.title}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {property.locality}, {property.city} ·{" "}
                            {formatPurposeLabel(property.purposeCode)} ·{" "}
                            <span className="font-mono">
                              {property.referenceCode}
                            </span>
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className="shrink-0 text-[10px] font-semibold"
                        >
                          {property.status.replaceAll("_", " ")}
                        </Badge>
                      </label>
                    );
                  })}
                </div>
              )}

              {hasMore ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="compact"
                  disabled={busy}
                  className="mt-3 text-xs text-primary"
                  onClick={async () => {
                    try {
                      const result = await doRequest<{
                        items: ManagedPropertyRowDto[];
                        totalPages: number;
                      }>(
                        workspace === "owner"
                          ? `/api/account/properties?page=${candidatePage + 1}&pageSize=20&status=DRAFT`
                          : `/api/broker/properties?eligible=true&page=${candidatePage + 1}`,
                        undefined,
                        "GET"
                      );
                      setAvailable([...available, ...result.items]);
                      setCandidatePage(candidatePage + 1);
                      setHasMore(candidatePage + 1 < result.totalPages);
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  Load more eligible drafts
                </Button>
              ) : null}

              {available.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-[11px] text-muted-foreground">
                    We check the selected listings and show you the final price before you pay.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || selected.length === 0}
                    onClick={() => void review()}
                    className="h-11 w-full gap-2 text-xs font-semibold sm:w-auto"
                  >
                    {phase === "SAVING_BATCH" ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                    )}
                    <span>
                      {covered
                        ? "Save Property & Review Submission"
                        : workspace === "owner"
                          ? "Review & Lock Server Price"
                          : "Save and see final price"}
                    </span>
                  </Button>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>

        {/* Right Column (40% Sticky): Authoritative Server Order Summary */}
        <aside
          aria-label="Checkout order summary"
          className="min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6 xl:sticky xl:top-24"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                Order Summary
              </p>
              <h2 className="mt-0.5 font-display text-lg font-bold text-foreground">
                {isRenewal ? "30-Day Renewal Quote" : "Listing Pack Quote"}
              </h2>
            </div>
            <Badge variant="outline" className="bg-warm/60 font-mono text-[10px]">
              INR
            </Badge>
          </div>

          <dl className="my-5 space-y-3 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Purchase type</dt>
              <dd className="text-right font-semibold text-foreground">
                {isRenewal ? "Listing Renewal" : "New Listing Pack"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Properties selected</dt>
              <dd className="font-semibold tabular-nums text-foreground">
                {selected.length}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (min {minimumProperties})
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">
                {covered ? "Paid listing period" : "Unit fee (30 days)"}
              </dt>
              <dd className="font-semibold tabular-nums text-foreground">
                {covered ? "Already paid" : inr(effectiveUnitPaise)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="font-semibold tabular-nums text-foreground">
                {covered
                  ? inr(0)
                  : quote
                    ? inr(quote.subtotalPaise, quote.currency)
                    : workspace === "owner"
                      ? "Lock quote to continue"
                      : "Save batch to lock"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground">Taxes</dt>
              <dd className="text-right text-xs font-medium text-foreground">
                {covered
                  ? "No additional payment"
                  : quote
                    ? quote.taxPaise > 0
                      ? `${batch?.pricing.taxLabel}: ${inr(quote.taxPaise, quote.currency)}`
                      : batch?.pricing.taxLabel
                    : "Calculated server-side"}
              </dd>
            </div>

            <div className="flex items-baseline justify-between gap-3 border-t border-border pt-4">
              <dt className="font-display text-sm font-bold text-foreground">
                Total Payable
              </dt>
              <dd
                data-testid="checkout-total-payable"
                aria-label={
                  covered
                    ? "0 rupees INR"
                    : totalMoney
                      ? totalMoney.accessibleFull
                      : "Shown after you save your selection"
                }
                className="font-display text-2xl font-bold tabular-nums text-primary sm:text-[28px]"
              >
                {covered ? inr(0) : totalMoney ? totalMoney.formatted : "—"}
              </dd>
            </div>
          </dl>

          {/* Supported Provider Payment Methods Notice (Zero Custom Card Inputs) */}
          {!covered ? (
            <div className="mb-4 rounded-xl border border-border bg-warm/45 p-3 text-[11px] text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <CreditCard
                  className="h-3.5 w-3.5 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span>Payment Methods via Razorpay</span>
              </p>
              <p className="mt-1 leading-relaxed">
                UPI, Debit/Credit Cards, Net Banking, and supported wallets are
                handled inside Razorpay&apos;s hosted checkout modal. Property25
                never collects or stores card numbers, CVV, or UPI PINs.
              </p>
            </div>
          ) : null}

          <Button
            type="button"
            className="h-12 w-full gap-2 text-sm font-semibold"
            disabled={
              busy ||
              selected.length < minimumProperties ||
              !quote ||
              !allReviewedValid
            }
            onClick={() => void pay()}
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>
                  {phase === "VERIFYING_PAYMENT"
                    ? "Verifying Payment…"
                    : phase === "CREATING_ORDER"
                      ? "Creating Order…"
                      : phase === "OPENING_GATEWAY"
                        ? "Awaiting Razorpay…"
                        : "Saving Batch…"}
                </span>
              </>
            ) : covered ? (
              <span>Use Paid Entitlement &amp; Submit</span>
            ) : totalMoney ? (
              <span>Pay {totalMoney.formatted} via Razorpay</span>
            ) : (
              <span>
                {workspace === "owner"
                  ? "Lock Price to Enable Payment"
                  : "Save Batch to Enable Payment"}
              </span>
            )}
          </Button>

          {batch?.order ? (
            <Button
              asChild
              variant="outline"
              size="compact"
              className="mt-2.5 h-10 w-full gap-1.5 text-xs"
            >
              <Link href={`${dashboardBase}/payments/${batch.order._id}`}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Existing Payment Order</span>
              </Link>
            </Button>
          ) : null}

          <div className="mt-4 space-y-2.5 border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground">
            <p className="flex items-start gap-2">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                aria-hidden="true"
              />
              <span>
                {covered
                  ? "Your original payment covers this eligible replacement. Listing publication still requires admin approval."
                  : "Property25 confirms every payment with Razorpay. A listing goes live only after it is approved."}
              </span>
            </p>
            <p>
              By continuing you accept Property25&apos;s{" "}
              <Link
                href="/terms-and-conditions"
                className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
              >
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="/refund-policy"
                className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
              >
                Refund Policy
              </Link>
              . Need billing help?{" "}
              <Link
                href={workspace === "owner" ? "/dashboard/support" : "/dashboard/broker/support"}
                className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
              >
                Contact Support
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
