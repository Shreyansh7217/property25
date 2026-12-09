"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock3, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inr, listingRequest } from "./listing-checkout";
export interface ListingPaymentDetailData {
  _id: string;
  batchId: string;
  purchaseKind?: "INITIAL" | "RENEWAL";
  periods?: {propertyId:string;status:string;expiresAt:string|null}[];
  status: string;
  razorpayOrderId?: string | null;
  paymentId?: string | null;
  totalPaise: number;
  currency: string;
  propertyIds: string[];
  createdAt: string;
  capturedAt?: string | null;
  failureReason?: string | null;
  items: {
    _id: string;
    propertyId: string;
    status: string;
    feePaise: number;
  }[];
  attempts: { paymentId: string; status: string; method?: string | null }[];
}
export function ListingPaymentDetail({
  workspace = "broker",
  initialOrder,
}: {
  workspace?: "broker" | "owner";
  initialOrder: ListingPaymentDetailData;
}) {
  const dashboardBase = `/dashboard/${workspace}`;

  const [order, setOrder] = React.useState(initialOrder);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const router = useRouter();
  async function refresh() {
    setBusy(true);
    try {
      setOrder(await listingRequest(`/api/payments/${order._id}`, {}, "POST"));
      setMessage("Payment status checked with Razorpay.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      const result = await listingRequest<{
        results: { submitted: boolean; message?: string }[];
      }>(`/api/payments/${order._id}/submit`, {});
      setMessage(
        result.results.every((r) => r.submitted)
          ? "Your listings are now pending admin approval."
          : result.results
              .filter((r) => !r.submitted)
              .map((r) => r.message)
              .join(" "),
      );
      setOrder(
        await listingRequest(`/api/payments/${order._id}`, undefined, "GET"),
      );
      router.refresh();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const paid = order.status === "CAPTURED";
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`${dashboardBase}/payments`}
        className="text-sm text-[#6B1D2F]"
      >
        ← Payment history
      </Link>
      <section className="rounded-3xl border bg-white p-6 sm:p-9">
        <div
          className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${paid ? "bg-green-50 text-green-700" : "bg-[#6B1D2F]/10 text-[#6B1D2F]"}`}
        >
          {paid ? <CheckCircle2 /> : <Clock3 />}
        </div>
        <h1 className="font-display text-3xl font-bold">
          {paid
            ? "Payment successful"
            : order.status === "FAILED"
              ? "Payment failed"
              : "Listing payment"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {paid && order.purchaseKind === "RENEWAL" ? "Your renewal is paid. Approved properties have another 30 days; properties awaiting approval start their period when published." : paid
            ? order.items.length > 0 &&
              order.items.every((item) => item.status === "SUBMITTED")
              ? "Your listing payment is confirmed and your properties have been submitted for admin approval."
              : "Your listing fee is confirmed. Submit your paid properties for admin approval below."
            : "Your drafts remain saved. Check the provider status before retrying a payment."}
        </p>
        {order.periods?.map(period => <p key={period.propertyId} className="mt-2 text-sm">{period.status === "REVOKED" ? "Period revoked" : period.expiresAt ? `Visible until ${new Date(period.expiresAt).toLocaleString("en-IN")}` : "30 days from publication"}</p>)}
        <p className="my-6 text-4xl font-bold text-[#6B1D2F]">
          {inr(order.totalPaise)}
        </p>
        <dl className="grid gap-5 text-sm sm:grid-cols-2">
          {[
            ["Status", order.status.replaceAll("_", " ")],
            ["Properties", String(order.propertyIds.length)],
            ["Transaction reference", order._id],
            [
              "Razorpay order ID",
              order.razorpayOrderId ?? "Awaiting reconciliation",
            ],
            ["Payment ID", order.paymentId ?? "Not confirmed"],
            ["Currency", order.currency],
            [
              "Date",
              new Date(order.capturedAt ?? order.createdAt).toLocaleString(
                "en-IN",
                { timeZone: "Asia/Kolkata" },
              ),
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 break-all font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {order.failureReason && (
          <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            {order.failureReason}
          </p>
        )}
        <div className="mt-7 flex flex-wrap gap-3">
          {paid && (
            <Button asChild variant="outline">
              <a href={`/api/payments/${order._id}/receipt`}>
                Download payment acknowledgement
              </a>
            </Button>
          )}
          {paid && order.items.some((item) => item.status === "PAID") && (
            <Button
              disabled={busy}
              onClick={submit}
              className="bg-[#6B1D2F] text-white hover:bg-[#541524]"
            >
              Submit paid listings for approval
            </Button>
          )}
          {order.razorpayOrderId && (
            <Button disabled={busy} onClick={refresh} variant="outline">
              Check payment status
            </Button>
          )}
          {["PENDING", "FAILED"].includes(order.status) && (
            <Button asChild variant="outline">
              <Link
                href={`${dashboardBase}/listing-checkout?batch=${order.batchId}`}
              >
                Continue same payment order
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href={`${dashboardBase}/properties`}>My Properties</Link>
          </Button>
        </div>
        {message && (
          <p role="status" className="mt-5 rounded-xl bg-stone-50 p-4 text-sm">
            {message}
          </p>
        )}
      </section>
      <section className="rounded-2xl border bg-white p-6">
        <h2 className="mb-4 font-semibold">Related listings</h2>
        <div className="divide-y">
          {order.items.map((item) => (
            <div
              key={item._id}
              className="flex flex-wrap justify-between gap-3 py-4 text-sm"
            >
              <Link
                className="text-[#6B1D2F] underline"
                href={`${dashboardBase}/properties/${item.propertyId}`}
              >
                Open property
              </Link>
              <span>
                {item.status === "SUBMITTED"
                  ? "Submitted for admin approval"
                  : item.status === "PAID"
                    ? "Payment completed · ready to submit"
                    : item.status.replaceAll("_", " ")}
              </span>
              <span>{inr(item.feePaise)}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 flex gap-2 text-xs text-muted-foreground">
          <CreditCard className="h-4 w-4" />
          This transaction record is a payment acknowledgement. A tax invoice is
          not issued by this screen.
        </p>
      </section>
    </div>
  );
}
