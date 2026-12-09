"use client";
import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { listingRequest } from "@/components/broker/listing-checkout";
type Pricing = {
  unitAmountPaise: number;
  maxProperties: number;
  taxBasisPoints: number;
  taxLabel: string;
};
export function ListingPricingEditor({ initial }: { initial: Pricing }) {
  const [value, setValue] = React.useState(initial);
  const [message, setMessage] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  return (
    <form
      className="max-w-2xl space-y-5 rounded-2xl border bg-white p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await listingRequest("/api/admin/listing-pricing", value, "PATCH");
          setMessage(
            "Pricing saved. Existing payment orders retain their original amounts.",
          );
        } catch (e) {
          setMessage((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h1 className="font-display text-2xl font-bold">
        Broker listing pricing
      </h1>
      <p className="text-sm text-muted-foreground">
        New broker listings: ₹25 each (minimum 5); renewals: ₹49. Owner: ₹99, renewal ₹149. All periods are 30 days. Amounts use paise. Taxes default to zero and must be
        explicitly configured and disclosed.
      </p>
      {(
        [
          ["unitAmountPaise", "Listing fee in paise"],
          ["maxProperties", "Maximum properties per payment (100)"],
          ["taxBasisPoints", "Tax in basis points (100 = 1%)"],
        ] as const
      ).map(([key, label]) => (
        <label className="block text-sm" key={key}>
          {label}
          <Input
            className="mt-2"
            type="number"
            step="1"
            disabled={key === "unitAmountPaise" || key === "maxProperties"}
            value={value[key]}
            onChange={(e) =>
              setValue({ ...value, [key]: Number(e.target.value) })
            }
          />
        </label>
      ))}
      <label className="block text-sm">
        Tax disclosure label
        <Input
          className="mt-2"
          value={value.taxLabel}
          onChange={(e) => setValue({ ...value, taxLabel: e.target.value })}
        />
      </label>
      <Button disabled={busy} type="submit">
        Save pricing
      </Button>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </form>
  );
}
