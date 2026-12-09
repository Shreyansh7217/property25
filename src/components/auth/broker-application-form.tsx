"use client";
import { useState } from "react";
import Link from "next/link";
export function BrokerApplicationForm({
  initialStatus,
}: {
  initialStatus: string;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (status === "VERIFIED")
    return (
      <p>
        Your broker access is approved automatically.{" "}
        <Link className="underline" href="/dashboard/broker">
          Open Broker Dashboard
        </Link>
      </p>
    );
  if (["REJECTED", "SUSPENDED"].includes(status))
    return (
      <p>
        Your broker access has an account restriction.{" "}
        <Link href="/support" className="underline">
          Contact support
        </Link>
      </p>
    );
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const form = new FormData(e.currentTarget);
        try {
          const res = await fetch("/api/account/broker-application", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(form)),
          });
          const data = await res.json();
          if (!res.ok)
            throw new Error(data.message ?? "Could not submit application.");
          setStatus(data.status);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {[
        ["agencyName", "Agency / business name"],
        ["city", "Operating city"],
        ["businessPhone", "Business phone"],
        ["reraRegistrationNo", "RERA registration number (if applicable)"],
      ].map(([name, label]) => (
        <label className="block text-sm" key={name}>
          {label}
          <input
            name={name}
            required={name !== "reraRegistrationNo"}
            className="mt-2 block w-full rounded-xl border p-3"
          />
        </label>
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        disabled={busy}
        className="w-full rounded-xl bg-[#6B1D2F] p-3 font-semibold text-white"
      >
        {busy ? "Submitting…" : "Activate broker access"}
      </button>
    </form>
  );
}
