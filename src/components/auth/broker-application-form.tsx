"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { AccountStatusNotice } from "@/components/auth/auth-layout";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function BrokerApplicationForm({
  initialStatus,
}: {
  initialStatus: string;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (status === "VERIFIED") {
    return (
      <AccountStatusNotice
        tone="success"
        badge="Broker Active"
        title="Broker access is ready"
        description="Your broker access is approved automatically. You can now manage client listings, agency members, and enquiries."
        primaryAction={{ label: "Open Broker Dashboard", href: "/dashboard/broker" }}
        secondaryAction={{ label: "Post a Listing", href: "/post-property" }}
      />
    );
  }

  if (["REJECTED", "SUSPENDED"].includes(status)) {
    return (
      <AccountStatusNotice
        tone="error"
        badge="Access Restricted"
        title="Broker access restriction"
        description="Your broker access currently has an account restriction. Your existing records remain preserved."
        primaryAction={{ label: "Contact Support", href: "/support" }}
        secondaryAction={{ label: "Return to Homepage", href: "/" }}
      />
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        const form = new FormData(e.currentTarget);
        try {
          const res = await fetch("/api/account/broker-application", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(form)),
          });
          const data = (await res.json()) as { status?: string; message?: string };
          if (!res.ok) {
            throw new Error(data.message ?? "Could not submit application.");
          }
          setStatus(data.status ?? "VERIFIED");
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {(
        [
          ["agencyName", "Agency / business name", "text", "e.g., Horizon Realty Advisory", true],
          ["city", "Operating city", "text", "e.g., Gurugram, Bengaluru", true],
          ["businessPhone", "Business phone", "tel", "+91 98765 43210", true],
          [
            "reraRegistrationNo",
            "RERA registration number (if applicable)",
            "text",
            "Optional — e.g., A51900012345",
            false,
          ],
        ] as const
      ).map(([name, label, type, placeholder, required]) => (
        <Field key={name}>
          <Label htmlFor={`broker-application-${name}`} className="text-foreground">
            {label}
            {required ? (
              <span aria-hidden="true" className="text-destructive">
                {" "}
                *
              </span>
            ) : null}
          </Label>
          <Input
            id={`broker-application-${name}`}
            name={name}
            type={type}
            placeholder={placeholder}
            required={required}
            className="h-12 text-[15px] text-foreground"
          />
        </Field>
      ))}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        isLoading={busy}
        loadingText="Activating broker access…"
        trailingIcon={!busy && <ArrowRight />}
        className="h-12 text-[15px]"
      >
        Activate broker access
      </Button>
    </form>
  );
}
