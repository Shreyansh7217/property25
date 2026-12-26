"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { getBuilderProfileAndOrganization } from "@/modules/builder/service";

export type BuilderProfileData = Awaited<ReturnType<typeof getBuilderProfileAndOrganization>>;

export function BuilderProfileConsole({
  initialData,
}: {
  initialData: BuilderProfileData;
}) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [companyName, setCompanyName] = React.useState(data.builderProfile.companyName);
  const [authorizedRep, setAuthorizedRep] = React.useState(
    data.builderProfile.authorizedRepresentative
  );
  const [legalName, setLegalName] = React.useState(
    data.builderProfile.registeredBusinessName ?? ""
  );
  const [companyEmail, setCompanyEmail] = React.useState(data.builderProfile.companyEmail);
  const [contactPhone, setContactPhone] = React.useState(data.builderProfile.contactPhone);
  const [hqCity, setHqCity] = React.useState(data.organization?.headquartersCity ?? "");
  const [address, setAddress] = React.useState(data.organization?.address ?? "");
  const [websiteUrl, setWebsiteUrl] = React.useState(data.organization?.websiteUrl ?? "");
  const [reraNo, setReraNo] = React.useState(data.builderProfile.reraRegistrationNo ?? "");
  const [description, setDescription] = React.useState(data.organization?.description ?? "");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const canEdit = Boolean(data.organization?.callerMembership.canManageProfile);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/builder/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: companyName.trim(),
          authorizedRepresentative: authorizedRep.trim(),
          registeredBusinessName: legalName.trim() || null,
          companyEmail: companyEmail.trim(),
          contactPhone: contactPhone.trim(),
          headquartersCity: hqCity.trim() || null,
          address: address.trim() || null,
          websiteUrl: websiteUrl.trim() || null,
          reraRegistrationNo: reraNo.trim() || null,
          description: description.trim() || null,
          expectedVersion: data.organization?.version,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Update failed." });
        return;
      }
      const fresh = await fetch("/api/builder/profile", { cache: "no-store" });
      if (fresh.ok) setData(await fresh.json());
      setFeedback({
        type: "success",
        text: json.complianceReReviewTriggered
          ? "Profile saved. Because legal or RERA credentials changed, platform verification re-review has been triggered."
          : "Developer profile updated.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Developer Organization Profile
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            {data.organization?.name ?? data.builderProfile.companyName}
          </h1>
        </div>
        <Badge
          variant={data.organization?.status === "VERIFIED" ? "success" : "warning"}
          className="gap-1"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          {data.organization?.status ?? "UNLINKED"}
        </Badge>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
              : "rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="font-display text-base">
            Approved Developer Information
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Editing legal business name or RERA registration triggers administrative re-verification.
          </p>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={saveProfile} className="grid gap-4 text-xs sm:grid-cols-2">
            <div>
              <label htmlFor="builder-profile-console-developer-display-name" className="mb-1 block font-semibold">Developer Display Name</label>
              <input id="builder-profile-console-developer-display-name"
                required
                disabled={!canEdit}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="builder-profile-console-legal-registered-entity" className="mb-1 block font-semibold">Legal Registered Entity</label>
              <input id="builder-profile-console-legal-registered-entity"
                disabled={!canEdit}
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="builder-profile-console-authorized-representative" className="mb-1 block font-semibold">Authorized Representative</label>
              <input id="builder-profile-console-authorized-representative"
                required
                disabled={!canEdit}
                value={authorizedRep}
                onChange={(e) => setAuthorizedRep(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="builder-profile-console-corporate-rera-number" className="mb-1 block font-semibold">Corporate RERA Number</label>
              <input id="builder-profile-console-corporate-rera-number"
                disabled={!canEdit}
                value={reraNo}
                onChange={(e) => setReraNo(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="builder-profile-console-official-contact-email" className="mb-1 block font-semibold">Official Contact Email</label>
              <input id="builder-profile-console-official-contact-email"
                type="email"
                required
                disabled={!canEdit}
                value={companyEmail}
                onChange={(e) => setCompanyEmail(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="builder-profile-console-official-contact-phone" className="mb-1 block font-semibold">Official Contact Phone</label>
              <input id="builder-profile-console-official-contact-phone"
                required
                disabled={!canEdit}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="builder-profile-console-headquarters-city" className="mb-1 block font-semibold">Headquarters City</label>
              <input id="builder-profile-console-headquarters-city"
                disabled={!canEdit}
                value={hqCity}
                onChange={(e) => setHqCity(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="builder-profile-console-official-website-https" className="mb-1 block font-semibold">Official Website (HTTPS)</label>
              <input id="builder-profile-console-official-website-https"
                disabled={!canEdit}
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="builder-profile-console-registered-office-address" className="mb-1 block font-semibold">Registered Office Address</label>
              <input id="builder-profile-console-registered-office-address"
                disabled={!canEdit}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="builder-profile-console-developer-profile-overview" className="mb-1 block font-semibold">Developer Profile Overview</label>
              <textarea id="builder-profile-console-developer-profile-overview"
                rows={3}
                disabled={!canEdit}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-border bg-background p-3 text-sm"
              />
            </div>
            {canEdit ? (
              <div className="sm:col-span-2">
                <Button type="submit" variant="accent" disabled={busy}>
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save Developer Profile
                </Button>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
