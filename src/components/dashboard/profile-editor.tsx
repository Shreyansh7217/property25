"use client";

import * as React from "react";

type Account = {
  fullName: string; email: string; phone: string | null; status: string;
  profile: { accountType: string; preferredCity: string | null } | null;
  ownerProfile: { ownershipType: string | null } | null;
  brokerProfile: { agencyName: string | null; businessEmail: string | null; businessPhone: string | null; city: string | null; reraRegistrationNo: string | null } | null;
  builderProfile: { companyName: string | null; authorizedRepresentative: string | null; companyEmail: string | null; contactPhone: string | null; registeredBusinessName: string | null; operatingCities: unknown; reraRegistrationNo: string | null } | null;
  businessVerification: Array<{ type: string; status: string }>;
};

function Input({ label, name, value, setValue, type = "text" }: { label: string; name: string; value: string; setValue: (value: string) => void; type?: string }) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-foreground">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="h-11 w-full rounded-lg border border-input bg-surface px-3.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15"
      />
    </label>
  );
}

export function ProfileEditor({ account }: { account: Account }) {
  const initial = {
    fullName: account.fullName, preferredCity: account.profile?.preferredCity ?? "", ownershipType: account.ownerProfile?.ownershipType ?? "",
    agencyName: account.brokerProfile?.agencyName ?? "", businessEmail: account.brokerProfile?.businessEmail ?? account.builderProfile?.companyEmail ?? "",
    businessPhone: account.brokerProfile?.businessPhone ?? account.builderProfile?.contactPhone ?? "", brokerCity: account.brokerProfile?.city ?? "",
    reraRegistrationNo: account.brokerProfile?.reraRegistrationNo ?? account.builderProfile?.reraRegistrationNo ?? "",
    companyName: account.builderProfile?.companyName ?? "", authorizedRepresentative: account.builderProfile?.authorizedRepresentative ?? "",
    registeredBusinessName: account.builderProfile?.registeredBusinessName ?? "",
    operatingCities: Array.isArray(account.builderProfile?.operatingCities) ? (account.builderProfile?.operatingCities as string[]).join(", ") : "",
  };
  const [values, setValues] = React.useState(initial);
  const [status, setStatus] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const update = (key: keyof typeof initial, value: string) => setValues((current) => ({ ...current, [key]: value }));
  const accountType = account.profile?.accountType ?? "BUYER";
  const verification = account.businessVerification.find((item) => item.type === accountType);

  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setStatus("");
    const body = { ...values, operatingCities: values.operatingCities.split(",").map((city) => city.trim()).filter(Boolean) };
    try {
      const response = await fetch("/api/account/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Profile could not be saved.");
      setStatus("Profile saved.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Profile could not be saved."); }
    finally { setBusy(false); }
  }

  async function submitReview() {
    setBusy(true); setError(""); setStatus("");
    try {
      const response = await fetch("/api/account/business-verification", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Could not submit the review request.");
      setStatus("Your business profile has been submitted for review. Refresh to see the updated status.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not submit the review request."); }
    finally { setBusy(false); }
  }

  return <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Account profile</p><h2 className="mt-1.5 font-display text-2xl font-bold text-foreground">Your details</h2><p className="mt-1 text-sm text-muted-foreground">Keep the information attached to your account current.</p></div><span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-semibold text-foreground">{accountType}</span></div>
    <form onSubmit={save} className="mt-6 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Full name" name="fullName" value={values.fullName} setValue={(value) => update("fullName", value)} /><label className="block space-y-1.5 text-sm font-medium text-foreground"><span>Verified account email</span><input value={account.email} disabled className="h-11 w-full rounded-lg border border-border bg-surface-muted/60 px-3.5 text-sm text-muted-foreground" /><span className="block text-xs font-normal text-muted-foreground">Change email under Preferences & security.</span></label><label className="block space-y-1.5 text-sm font-medium text-foreground"><span>Account phone</span><input value={account.phone ?? "Not added"} disabled className="h-11 w-full rounded-lg border border-border bg-surface-muted/60 px-3.5 text-sm text-muted-foreground" /><span className="block text-xs font-normal text-muted-foreground">Phone changes require a verified contact flow.</span></label><Input label="Preferred city" name="preferredCity" value={values.preferredCity} setValue={(value) => update("preferredCity", value)} /></div>
      {accountType === "OWNER" && <Input label="Ownership type (optional)" name="ownershipType" value={values.ownershipType} setValue={(value) => update("ownershipType", value)} />}
      {accountType === "BROKER" && <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/40 p-4 sm:grid-cols-2"><Input label="Agency name" name="agencyName" value={values.agencyName} setValue={(value) => update("agencyName", value)} /><Input label="Work city" name="brokerCity" value={values.brokerCity} setValue={(value) => update("brokerCity", value)} /><Input label="Business email" name="businessEmail" type="email" value={values.businessEmail} setValue={(value) => update("businessEmail", value)} /><Input label="Business phone" name="businessPhone" type="tel" value={values.businessPhone} setValue={(value) => update("businessPhone", value)} /><Input label="RERA registration number" name="reraRegistrationNo" value={values.reraRegistrationNo} setValue={(value) => update("reraRegistrationNo", value)} /></div>}
      {accountType === "BUILDER" && <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/40 p-4 sm:grid-cols-2"><Input label="Company name" name="companyName" value={values.companyName} setValue={(value) => update("companyName", value)} /><Input label="Authorized representative" name="authorizedRepresentative" value={values.authorizedRepresentative} setValue={(value) => update("authorizedRepresentative", value)} /><Input label="Company email" name="businessEmail" type="email" value={values.businessEmail} setValue={(value) => update("businessEmail", value)} /><Input label="Business phone" name="businessPhone" type="tel" value={values.businessPhone} setValue={(value) => update("businessPhone", value)} /><Input label="Registered business name" name="registeredBusinessName" value={values.registeredBusinessName} setValue={(value) => update("registeredBusinessName", value)} /><Input label="Operating cities, comma separated" name="operatingCities" value={values.operatingCities} setValue={(value) => update("operatingCities", value)} /><Input label="RERA registration number" name="reraRegistrationNo" value={values.reraRegistrationNo} setValue={(value) => update("reraRegistrationNo", value)} /></div>}
      {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">{error}</p>}{status && <p role="status" className="rounded-xl border border-success/30 bg-success/10 p-3.5 text-sm text-success">{status}</p>}
      <div className="flex flex-wrap gap-3 pt-1"><button disabled={busy} className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-[#1D4ED8] disabled:opacity-50">{busy ? "Saving…" : "Save changes"}</button>{(accountType === "BROKER" || accountType === "BUILDER") && <button type="button" onClick={submitReview} disabled={busy || verification?.status === "PENDING_REVIEW" || verification?.status === "VERIFIED"} className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-5 text-sm font-semibold text-foreground transition hover:bg-surface-muted disabled:opacity-50">{verification?.status === "PENDING_REVIEW" ? "Under review" : verification?.status === "VERIFIED" ? "Business verified" : "Submit for business review"}</button>}</div>
    </form>
  </section>;
}
