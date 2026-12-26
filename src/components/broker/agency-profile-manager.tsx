"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  BrokerStatusBadge,
  DashboardPageHeader,
} from "@/components/broker/broker-dashboard-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { BrokerAgencyContextDto } from "@/modules/agency/service";

export function AgencyProfileManager({
  initialAgency,
  canCreateAgency,
}: {
  initialAgency: BrokerAgencyContextDto | null;
  canCreateAgency: boolean;
}) {
  const router = useRouter();
  const [agency, setAgency] = React.useState(initialAgency);
  const [name, setName] = React.useState(initialAgency?.name ?? "");
  const [legalName, setLegalName] = React.useState(initialAgency?.legalName ?? "");
  const [headquartersCity, setHeadquartersCity] = React.useState(
    initialAgency?.headquartersCity ?? ""
  );
  const [address, setAddress] = React.useState(initialAgency?.address ?? "");
  const [contactEmail, setContactEmail] = React.useState(
    initialAgency?.contactEmail ?? ""
  );
  const [contactPhone, setContactPhone] = React.useState(
    initialAgency?.contactPhone ?? ""
  );
  const [websiteUrl, setWebsiteUrl] = React.useState(initialAgency?.websiteUrl ?? "");
  const [reraRegistrationNo, setReraRegistrationNo] = React.useState(
    initialAgency?.reraRegistrationNo ?? ""
  );
  const [gstin, setGstin] = React.useState(initialAgency?.gstin ?? "");
  const [establishedYear, setEstablishedYear] = React.useState(
    initialAgency?.establishedYear ? String(initialAgency.establishedYear) : ""
  );
  const [publicIdentifier, setPublicIdentifier] = React.useState(
    initialAgency?.publicIdentifier ?? ""
  );
  const [description, setDescription] = React.useState(
    initialAgency?.description ?? ""
  );
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function submitForm(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      name,
      legalName: legalName || null,
      headquartersCity,
      address: address || null,
      contactEmail,
      contactPhone,
      websiteUrl: websiteUrl || null,
      reraRegistrationNo: reraRegistrationNo || null,
      gstin: gstin || null,
      establishedYear: establishedYear ? Number(establishedYear) : null,
      publicIdentifier: publicIdentifier || null,
      description: description || null,
      ...(agency ? { agencyId: agency.id, expectedVersion: agency.version } : {}),
    };

    try {
      const res = await fetch("/api/broker/agency", {
        method: agency ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Agency details could not be saved." });
        return;
      }

      const freshRes = await fetch("/api/broker/agency", { cache: "no-store" });
      if (freshRes.ok) {
        const freshJson = await freshRes.json();
        setAgency(freshJson.agency);
      }

      setFeedback({
        type: "success",
        text: agency
          ? body.complianceReReviewTriggered
            ? "Agency profile updated. Legal/RERA changes triggered re-verification review."
            : "Agency profile saved."
          : "Real estate agency established and submitted to platform verification queue.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const readOnly = agency ? !agency.callerMembership.canManageAgencyProfile : !canCreateAgency;

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow={agency ? "Agency Profile & Verification" : "Multi-Agent Brokerage Setup"}
        title={agency ? agency.name : "Create Your Real Estate Agency"}
        description={
          agency
            ? `Role: ${agency.callerMembership.roleLabel} · ${agency.memberCount} members · ${agency.propertyCount} properties`
            : "Operating as an agency allows you to invite licensed agents, share inventory safely, and assign properties."
        }
        badges={
          agency ? (
            <BrokerStatusBadge
              status={agency.status === "VERIFIED" ? "ACTIVE" : agency.status}
              customLabel={agency.status.replaceAll("_", " ")}
            />
          ) : undefined
        }
        actions={
          agency ? (
            <div className="flex flex-wrap items-center gap-2">
              {agency.callerMembership.canManageTeam ? (
                <Button asChild size="compact" variant="outline" className="h-10 gap-1.5 text-xs">
                  <Link href="/dashboard/broker/agency/team">
                    <Users className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    <span>Manage Team</span>
                  </Link>
                </Button>
              ) : null}
              {agency.callerMembership.canAssignProperties ? (
                <Button asChild size="compact" variant="outline" className="h-10 gap-1.5 text-xs">
                  <Link href="/dashboard/broker/agency/assignments">
                    <span>Assignments</span>
                  </Link>
                </Button>
              ) : null}
              {agency.status === "VERIFIED" && agency.publicIdentifier ? (
                <Button asChild size="compact" className="h-10 gap-1.5 text-xs">
                  <Link href={`/agency/${encodeURIComponent(agency.publicIdentifier)}`} target="_blank">
                    <span>Public Agency Page</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : undefined
        }
      />

      {agency && agency.status === "VERIFIED" ? (
        <div className="flex items-center gap-3 rounded-xl border border-success/40 bg-success/5 p-4 text-sm text-success">
          <ShieldCheck className="h-5 w-5 shrink-0" />
          <span>
            Verified Real Estate Agency on Property25. Your agency may post and manage shared inventory.
          </span>
        </div>
      ) : agency ? (
        <div className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs text-muted-foreground">
          <strong className="text-foreground">Verification Status: {agency.status.replaceAll("_", " ")}.</strong>{" "}
          {agency.verificationReason ||
            "Administrators verify business contact details and RERA credentials before agency-wide public publication unlocks."}
        </div>
      ) : null}

      <form onSubmit={(e) => void submitForm(e)}>
        <Card className="rounded-2xl border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              {agency ? <Building2 className="h-4 w-4 text-primary" /> : <Briefcase className="h-4 w-4 text-primary" />}
              <span>Business Identity &amp; Compliance Credentials</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 p-6 sm:grid-cols-2">
            <div>
              <label htmlFor="agency-profile-manager-agency-display-name" className="mb-1.5 block text-xs font-semibold text-foreground">
                Agency Display Name *
              </label>
              <Input id="agency-profile-manager-agency-display-name" required minLength={3} disabled={readOnly} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label htmlFor="agency-profile-manager-registered-legal-entity-name" className="mb-1.5 block text-xs font-semibold text-foreground">
                Registered Legal Entity Name
              </label>
              <Input id="agency-profile-manager-registered-legal-entity-name" disabled={readOnly} value={legalName} onChange={(e) => setLegalName(e.target.value)} />
            </div>
            <div>
              <label htmlFor="agency-profile-manager-headquarters-city" className="mb-1.5 block text-xs font-semibold text-foreground">
                Headquarters City *
              </label>
              <Input id="agency-profile-manager-headquarters-city" required minLength={2} disabled={readOnly} value={headquartersCity} onChange={(e) => setHeadquartersCity(e.target.value)} />
            </div>
            <div>
              <label htmlFor="agency-profile-manager-public-handle-agency-handle" className="mb-1.5 block text-xs font-semibold text-foreground">
                Public Handle (<span className="font-mono text-primary">/agency/handle</span>)
              </label>
              <Input id="agency-profile-manager-public-handle-agency-handle"
                disabled={readOnly}
                value={publicIdentifier}
                onChange={(e) => setPublicIdentifier(e.target.value.toLowerCase())}
                placeholder="e.g. zenith-estates-bengaluru"
              />
            </div>
            <div>
              <label htmlFor="agency-profile-manager-business-email" className="mb-1.5 block text-xs font-semibold text-foreground">
                Business Email *
              </label>
              <Input id="agency-profile-manager-business-email" type="email" required disabled={readOnly} value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="agency-profile-manager-business-phone" className="mb-1.5 block text-xs font-semibold text-foreground">
                Business Phone *
              </label>
              <Input id="agency-profile-manager-business-phone" required disabled={readOnly} value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+9198XXXXXXXX" />
            </div>
            <div>
              <label htmlFor="agency-profile-manager-agency-rera-registration-no" className="mb-1.5 block text-xs font-semibold text-foreground">
                Agency RERA Registration No.
              </label>
              <Input id="agency-profile-manager-agency-rera-registration-no" disabled={readOnly} value={reraRegistrationNo} onChange={(e) => setReraRegistrationNo(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                GSTIN / Established Year
              </label>
              <div className="grid grid-cols-2 gap-2">
                <Input disabled={readOnly} value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="GSTIN" />
                <Input type="number" min={1947} max={2030} disabled={readOnly} value={establishedYear} onChange={(e) => setEstablishedYear(e.target.value)} placeholder="Year" />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Business Address &amp; Website
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input disabled={readOnly} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Registered office street address" />
                <Input disabled={readOnly} value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://youragency.in" />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="agency-profile-manager-agency-description" className="mb-1.5 block text-xs font-semibold text-foreground">
                Agency Description
              </label>
              <textarea id="agency-profile-manager-agency-description"
                rows={3}
                disabled={readOnly}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground"
                placeholder="Describe operating micro-markets, property segments, and client services..."
              />
            </div>

            {feedback ? (
              <div
                role="status"
                className={
                  feedback.type === "success"
                    ? "sm:col-span-2 flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-success"
                    : "sm:col-span-2 flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
                }
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            ) : null}

            {!readOnly ? (
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" variant="accent" disabled={saving} className="gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>{agency ? "Save Agency Profile" : "Create Agency"}</span>
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
