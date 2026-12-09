"use client";
import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { inr, listingRequest } from "./listing-checkout";
type Order = {
  _id: string;
  status: string;
  razorpayOrderId?: string | null;
  paymentId?: string | null;
  propertyIds: string[];
  totalPaise: number;
  currency: string;
  createdAt: string;
};
export function ListingPaymentHistory({
  workspace = "broker",
  initial,
}: {
  workspace?: "broker" | "owner";
  initial: { items: Order[]; total: number; page: number };
}) {
  const dashboardBase = `/dashboard/${workspace}`;

  const [data, setData] = React.useState(initial);
  const [status, setStatus] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  async function load(filter: string, page = 1) {
    setBusy(true);
    setError("");
    try {
      setData(
        await listingRequest(
          `/api/payments/history?status=${filter}&page=${page}`,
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
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#6B1D2F]">
            Account
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold">
            Payment history
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your listing charges, payment attempts, and submission status.
          </p>
        </div>
        <Button asChild className="bg-[#6B1D2F] text-white">
          <Link href={`${dashboardBase}/listing-checkout`}>
            New listing batch
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          ["", "All"],
          ["CAPTURED", "Successful"],
          ["FAILED", "Failed"],
          ["PENDING", "Pending"],
          ["CREATING", "Reconciling"],
          ["REFUNDED", "Refunded"],
          ["PARTIALLY_REFUNDED", "Partially refunded"],
        ].map(([value, label]) => (
          <button
            disabled={busy}
            key={value}
            onClick={() => load(value ?? "")}
            className={`rounded-full border px-4 py-2 text-xs font-medium ${status === value ? "border-[#6B1D2F] bg-[#6B1D2F] text-white" : "bg-white"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs text-muted-foreground">
            <tr>
              {[
                "Transaction / Order",
                "Payment ID",
                "Properties",
                "Amount",
                "Date",
                "Status",
              ].map((t) => (
                <th key={t} className="p-4 font-medium">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {data.items.map((order) => (
              <tr key={order._id}>
                <td className="p-4">
                  <Link
                    href={`${dashboardBase}/payments/${order._id}`}
                    className="font-medium text-[#6B1D2F] underline"
                  >
                    {order._id.slice(0, 8)}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {order.razorpayOrderId ?? "Reconciling gateway order"}
                  </p>
                </td>
                <td className="p-4 text-xs">{order.paymentId ?? "—"}</td>
                <td className="p-4">{order.propertyIds.length}</td>
                <td className="p-4 font-medium">
                  {inr(order.totalPaise)}
                  <span className="ml-1 text-xs text-muted-foreground">
                    {order.currency}
                  </span>
                </td>
                <td className="p-4 text-xs">
                  {new Date(order.createdAt).toLocaleDateString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </td>
                <td className="p-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs ${order.status === "CAPTURED" ? "bg-green-50 text-green-800" : "bg-stone-100"}`}
                  >
                    {order.status.replaceAll("_", " ")}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.items.length && (
          <p className="p-12 text-center text-sm text-muted-foreground">
            No listing payments yet.
          </p>
        )}
      </div>
      <div className="flex items-center justify-between text-sm">
        <span>{data.total} transactions</span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={busy || data.page === 1}
            onClick={() => load(status, data.page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={busy || data.page * 20 >= data.total}
            onClick={() => load(status, data.page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
