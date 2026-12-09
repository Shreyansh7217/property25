"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  KeyRound,
  ShieldAlert,
  UserCheck,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface OwnedPropertyOption {
  id: string;
  title: string;
  city: string;
  state: string;
}

interface TenancySummary {
  tenancyId: string;
  propertyId: string;
  propertyTitleSnapshot: string;
  jurisdictionCity: string;
  jurisdictionState: string;
  leaseStartDate: string;
  leaseEndDate: string;
  monthlyRentInr: number;
  securityDepositInr: number;
  status: string;
  isNriOwnerManaged: boolean;
}

interface TenancyDetailPayload {
  relationship: string;
  tenancy: TenancySummary & {
    parties: Array<{
      partyId: string;
      partyRole: string;
      fullName: string;
      email: string;
      contactSource: string;
      verificationState: string;
      consentState: string;
    }>;
  };
  jurisdictionGuidance: {
    stateNormalized: string;
    registrationCompulsory: boolean;
    stampDutyStatus: string;
    statutoryCitation: string;
    advisoryNote: string;
  };
  nriComplianceGuidance: { disclosures: string[] } | null;
  agreement: {
    agreementId: string;
    status: string;
    currentVersionNumber: number;
    versions: Array<{
      versionNumber: number;
      clauses: Array<{ sectionKey: string; heading: string; body: string }>;
      amendmentReason: string | null;
    }>;
  } | null;
  schedule: Array<{
    scheduleItemId: string;
    periodKey: string;
    dueDate: string;
    expectedAmountInr: number;
    status: string;
  }>;
  ledger: Array<{
    entryId: string;
    entryType: string;
    amountInr: number;
    verificationSource: string;
    paymentDate: string;
    receiptNumber: string | null;
    notes: string | null;
  }>;
  reconciliation: {
    summary: {
      rent: {
        totalScheduledChargesInr: number;
        confirmedGatewayPaidInr: number;
        confirmedManualPaidInr: number;
        verifiedOutstandingRentInr: number;
      };
      securityDeposit: {
        expectedDepositInr: number;
        actualReceivedDepositInr: number;
        currentHeldBalanceInr: number;
      };
    };
  };
  maintenanceTickets: Array<{
    ticketId: string;
    category: string;
    priority: string;
    title: string;
    description: string;
    status: string;
    activities: Array<{ activityId: string; action: string; toStatus: string | null; note: string }>;
  }>;
  managerAssignments: Array<{
    assignmentId: string;
    managerUserId: string;
    assignmentType: string;
    permissions: string[];
    status: string;
  }>;
}

function fmtInr(v: number): string {
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
}

export function RentalManagementWorkspace({
  roleMode,
  ownedProperties = [],
  initialTenancies = [],
}: {
  roleMode: "owner" | "tenant";
  ownedProperties?: OwnedPropertyOption[];
  initialTenancies?: TenancySummary[];
}) {
  const [tenancies, setTenancies] = useState<TenancySummary[]>(initialTenancies);
  const [selectedDetail, setSelectedDetail] = useState<TenancyDetailPayload | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create Tenancy Draft form (Owner)
  const [propertyId, setPropertyId] = useState(ownedProperties[0]?.id ?? "");
  const [jurisdictionState, setJurisdictionState] = useState(
    ownedProperties[0]?.state || "Maharashtra"
  );
  const [jurisdictionCity, setJurisdictionCity] = useState(
    ownedProperties[0]?.city || "Mumbai"
  );
  const [leaseStartDate, setLeaseStartDate] = useState("2026-12-01");
  const [leaseEndDate, setLeaseEndDate] = useState("2027-10-31");
  const [monthlyRentInr, setMonthlyRentInr] = useState("45000");
  const [securityDepositInr, setSecurityDepositInr] = useState("150000");
  const [tenantName, setTenantName] = useState("Test Tenant A");
  const [tenantEmail, setTenantEmail] = useState("be12.tenant.a@example.test");
  const [isNriOwnerManaged, setIsNriOwnerManaged] = useState(false);

  // Tenant invitation acceptance (Tenant)
  const [inviteTokenInput, setInviteTokenInput] = useState("");
  const [inviteConsent, setInviteConsent] = useState(false);

  // Maintenance ticket form
  const [ticketCategory, setTicketCategory] = useState("PLUMBING");
  const [ticketPriority, setTicketPriority] = useState("HIGH");
  const [ticketTitle, setTicketTitle] = useState("");
  const [ticketDesc, setTicketDesc] = useState("");

  // Manager delegation form (Owner / NRI)
  const [managerUserId, setManagerUserId] = useState("");

  async function refreshTenanciesAndDetail(tenancyId?: string) {
    const rList = await fetch("/api/rentals/tenancies", { cache: "no-store" });
    if (rList.ok) {
      const jl = await rList.json();
      setTenancies(jl.tenancies || []);
    }
    const targetId = tenancyId ?? selectedDetail?.tenancy.tenancyId;
    if (targetId) {
      const rDet = await fetch(`/api/rentals/tenancies/${targetId}`, {
        cache: "no-store",
      });
      if (rDet.ok) {
        setSelectedDetail(await rDet.json());
      }
    }
  }

  async function handleCreateDraft(e: React.FormEvent) {
    e.preventDefault();
    setBusy("create");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/rentals/tenancies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertyId,
          jurisdictionState,
          jurisdictionCity,
          leaseStartDate,
          leaseEndDate,
          monthlyRentInr: Number(monthlyRentInr),
          rentDueDay: 5,
          securityDepositInr: Number(securityDepositInr),
          isNriOwnerManaged,
          ...(tenantEmail.trim()
            ? {
                tenantParty: {
                  fullName: tenantName.trim(),
                  email: tenantEmail.trim(),
                },
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to create tenancy draft.");
      setNotice(`Tenancy draft ${json.tenancy.tenancyId} saved.`);
      await refreshTenanciesAndDetail(json.tenancy.tenancyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create tenancy draft.");
    } finally {
      setBusy(null);
    }
  }

  async function handleGenerateAgreement() {
    if (!selectedDetail) return;
    setBusy("agreement");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/rentals/tenancies/${selectedDetail.tenancy.tenancyId}/agreements`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            templateCode:
              selectedDetail.tenancy.jurisdictionState.toLowerCase().includes("maharashtra")
                ? "TEMPLATE_IN_LEAVE_LICENSE_V1"
                : "TEMPLATE_IN_RES_V1",
            noticePeriodDays: 30,
            lockInMonths: 3,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to create agreement draft.");
      setNotice(
        `Agreement draft ${json.agreement.agreementId} (v1) created — DRAFT status (not legally executed).`
      );
      await refreshTenanciesAndDetail(selectedDetail.tenancy.tenancyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Agreement draft creation failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleReviseAgreementClause() {
    if (!selectedDetail?.agreement) return;
    setBusy("revise");
    setError(null);
    setNotice(null);
    try {
      const latest =
        selectedDetail.agreement.versions[selectedDetail.agreement.versions.length - 1];
      if (!latest) return;
      const updatedClauses = latest.clauses.map((c) =>
        c.sectionKey === "MAINTENANCE"
          ? {
              ...c,
              body: `${c.body} (Revised clause: periodic AC servicing scheduled semi-annually.)`,
            }
          : c
      );
      const res = await fetch(
        `/api/rentals/tenancies/${selectedDetail.tenancy.tenancyId}/agreements`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "REVISE_CLAUSES",
            amendmentReason: "Updated maintenance clause during draft review.",
            clauses: updatedClauses,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to revise agreement.");
      setNotice(
        `Created revised agreement draft v${json.agreement.currentVersionNumber} (prior versions retained immutably).`
      );
      await refreshTenanciesAndDetail(selectedDetail.tenancy.tenancyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Clause revision failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleGenerateRentSchedule() {
    if (!selectedDetail) return;
    setBusy("schedule");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/rentals/tenancies/${selectedDetail.tenancy.tenancyId}/ledger`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "GENERATE_SCHEDULE" }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to generate rent schedule.");
      setNotice(`Generated ${json.createdCount} scheduled monthly rent periods.`);
      await refreshTenanciesAndDetail(selectedDetail.tenancy.tenancyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Schedule generation failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleAcceptInvitation(e: React.FormEvent) {
    e.preventDefault();
    setBusy("acceptInvite");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/rentals/invitations/accept", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          token: inviteTokenInput.trim(),
          consentAccepted: inviteConsent,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Could not accept invitation.");
      setNotice(json.message);
      setInviteTokenInput("");
      await refreshTenanciesAndDetail(json.tenancyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invitation acceptance failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleSubmitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDetail) return;
    setBusy("ticket");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/rentals/tenancies/${selectedDetail.tenancy.tenancyId}/maintenance`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            category: ticketCategory,
            priority: ticketPriority,
            title: ticketTitle,
            description: ticketDesc,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Could not create ticket.");
      setNotice(`Maintenance ticket ${json.ticket.ticketId} created.`);
      setTicketTitle("");
      setTicketDesc("");
      await refreshTenanciesAndDetail(selectedDetail.tenancy.tenancyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ticket creation failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleAssignManager(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDetail || !managerUserId.trim()) return;
    setBusy("assignMgr");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/rentals/managers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertyId: selectedDetail.tenancy.propertyId,
          managerUserId: managerUserId.trim(),
          assignmentType: selectedDetail.tenancy.isNriOwnerManaged
            ? "NRI_AUTHORIZED_REPRESENTATIVE"
            : "PROPERTY_MANAGER",
          permissions: ["VIEW_TENANCY", "MANAGE_MAINTENANCE", "VIEW_RENT_LEDGER"],
          isNriRemoteDelegation: selectedDetail.tenancy.isNriOwnerManaged,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Could not assign manager.");
      setNotice(`Assigned manager (${json.assignment.assignmentId}).`);
      setManagerUserId("");
      await refreshTenanciesAndDetail(selectedDetail.tenancy.tenancyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Manager assignment failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleRevokeManager(assignmentId: string) {
    setBusy("revokeMgr");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/rentals/managers", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          assignmentId,
          revocationReason: "Revoked by property owner.",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Could not revoke manager.");
      setNotice(`Revoked manager assignment ${assignmentId} immediately.`);
      await refreshTenanciesAndDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Manager revocation failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
      data-testid={`rental-workspace-${roleMode}`}
    >
      <div className="space-y-2">
        <Badge variant="secondary">
          {roleMode === "owner"
            ? "Owner & NRI Rental Management Foundation"
            : "Tenant Tenancy, Ledger & Maintenance Portal"}
        </Badge>
        <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
          {roleMode === "owner"
            ? "Rental Tenancies, Agreements & Property Operations"
            : "My Authorized Tenancy, Rent Ledger & Maintenance"}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Gated foundation for digital tenancy management. Draft agreements require jurisdiction
          verification and authorized stamping/registration; private KYC uploads and live rent
          collection remain disabled pending compliance approval.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p className="break-words">{notice}</p>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p className="break-words">{error}</p>
        </div>
      )}

      {/* Owner: Create Tenancy Draft */}
      {roleMode === "owner" && (
        <form
          onSubmit={handleCreateDraft}
          className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
        >
          <h2 className="font-display text-lg font-bold text-foreground">
            Create Rental Tenancy Draft
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="rt-prop" className="block text-xs font-semibold">
                Owned Property
              </label>
              <select
                id="rt-prop"
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                required
              >
                {ownedProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rt-state" className="block text-xs font-semibold">
                Jurisdiction State
              </label>
              <input
                id="rt-state"
                value={jurisdictionState}
                onChange={(e) => setJurisdictionState(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label htmlFor="rt-city" className="block text-xs font-semibold">
                City
              </label>
              <input
                id="rt-city"
                value={jurisdictionCity}
                onChange={(e) => setJurisdictionCity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label htmlFor="rt-rent" className="block text-xs font-semibold">
                Monthly Rent (INR)
              </label>
              <input
                id="rt-rent"
                type="number"
                min={1000}
                value={monthlyRentInr}
                onChange={(e) => setMonthlyRentInr(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label htmlFor="rt-start" className="block text-xs font-semibold">
                Lease Start (YYYY-MM-DD)
              </label>
              <input
                id="rt-start"
                type="date"
                value={leaseStartDate}
                onChange={(e) => setLeaseStartDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label htmlFor="rt-end" className="block text-xs font-semibold">
                Lease End (YYYY-MM-DD)
              </label>
              <input
                id="rt-end"
                type="date"
                value={leaseEndDate}
                onChange={(e) => setLeaseEndDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label htmlFor="rt-dep" className="block text-xs font-semibold">
                Security Deposit (INR)
              </label>
              <input
                id="rt-dep"
                type="number"
                min={0}
                value={securityDepositInr}
                onChange={(e) => setSecurityDepositInr(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label htmlFor="rt-temail" className="block text-xs font-semibold">
                Tenant Email (Owner-Provided)
              </label>
              <input
                id="rt-temail"
                type="email"
                value={tenantEmail}
                onChange={(e) => setTenantEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rt-tname" className="block text-xs font-semibold">
                Tenant Full Name
              </label>
              <input
                id="rt-tname"
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end pb-2 sm:col-span-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <input
                  id="rt-nri"
                  type="checkbox"
                  checked={isNriOwnerManaged}
                  onChange={(e) => setIsNriOwnerManaged(e.target.checked)}
                />
                NRI Remote Owner Management Mode (Show FEMA / Sec 195 Disclosures)
              </label>
            </div>
          </div>
          <div className="mt-5">
            <Button type="submit" disabled={busy !== null || !propertyId}>
              <KeyRound className="mr-1.5 h-4 w-4" />
              {busy === "create" ? "Saving Tenancy Draft..." : "Save Tenancy Draft"}
            </Button>
          </div>
        </form>
      )}

      {/* Tenant: Accept Single-Use Invitation */}
      {roleMode === "tenant" && (
        <form
          onSubmit={handleAcceptInvitation}
          className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
        >
          <h2 className="font-display text-lg font-bold text-foreground">
            Accept Owner Tenancy Invitation
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inv-token" className="block text-xs font-semibold">
                Single-Use Onboarding Token
              </label>
              <input
                id="inv-token"
                value={inviteTokenInput}
                onChange={(e) => setInviteTokenInput(e.target.value)}
                placeholder="Paste invitation token"
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-start gap-2 text-xs text-foreground">
                <input
                  id="inv-consent"
                  type="checkbox"
                  checked={inviteConsent}
                  onChange={(e) => setInviteConsent(e.target.checked)}
                  required
                />
                <span>
                  I consent to onboarding onto this tenancy draft (does NOT execute a legal lease).
                </span>
              </label>
            </div>
          </div>
          <div className="mt-4">
            <Button type="submit" disabled={busy !== null}>
              Accept Tenancy Invitation
            </Button>
          </div>
        </form>
      )}

      {/* Authorized Tenancies Selector */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
        <h2 className="font-display text-lg font-bold text-foreground">
          Authorized Tenancies ({tenancies.length})
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {tenancies.length === 0 ? (
            <p className="text-xs text-muted-foreground">No authorized tenancies found yet.</p>
          ) : (
            tenancies.map((t) => (
              <button
                key={t.tenancyId}
                type="button"
                onClick={() => refreshTenanciesAndDetail(t.tenancyId)}
                className={`rounded-xl border p-4 text-left text-xs transition ${
                  selectedDetail?.tenancy.tenancyId === t.tenancyId
                    ? "border-slate-900 bg-slate-50"
                    : "border-border hover:bg-surface-muted/40"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-foreground">{t.propertyTitleSnapshot}</span>
                  <Badge variant="outline">{t.status}</Badge>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {t.jurisdictionCity}, {t.jurisdictionState} · {fmtInr(t.monthlyRentInr)}/mo ·{" "}
                  {t.leaseStartDate} → {t.leaseEndDate}
                </p>
              </button>
            ))
          )}
        </div>
      </section>

      {/* Selected Tenancy Detail Panel */}
      {selectedDetail && (
        <div className="space-y-6" data-testid="selected-tenancy-detail">
          {/* Jurisdiction & NRI Legal Advisory */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs leading-5 text-amber-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">
                Jurisdiction Advisory ({selectedDetail.jurisdictionGuidance.stateNormalized})
              </span>
              <Badge variant="outline">
                Stamp Duty: {selectedDetail.jurisdictionGuidance.stampDutyStatus}
              </Badge>
            </div>
            <p className="mt-1.5 font-semibold">
              {selectedDetail.jurisdictionGuidance.statutoryCitation}
            </p>
            <p className="mt-1">{selectedDetail.jurisdictionGuidance.advisoryNote}</p>
            {selectedDetail.nriComplianceGuidance && (
              <ul className="mt-3 list-disc space-y-1 border-t border-amber-200 pt-2 pl-4">
                {selectedDetail.nriComplianceGuidance.disclosures.map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Agreement Draft & Versioning */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent" />
                <h3 className="font-display text-base font-bold text-foreground">
                  Rent Agreement Draft &amp; Version History
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {roleMode === "owner" && !selectedDetail.agreement && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleGenerateAgreement}
                    disabled={busy !== null}
                  >
                    Create Agreement Draft
                  </Button>
                )}
                {roleMode === "owner" && selectedDetail.agreement && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleReviseAgreementClause}
                    disabled={busy !== null}
                  >
                    Revise Clause (New Version)
                  </Button>
                )}
                {selectedDetail.agreement && (
                  <a
                    href={`/api/rentals/tenancies/${selectedDetail.tenancy.tenancyId}/agreements/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white"
                  >
                    Download Draft PDF (v{selectedDetail.agreement.currentVersionNumber})
                  </a>
                )}
              </div>
            </div>
            {selectedDetail.agreement ? (
              <div className="mt-3 space-y-2 text-xs">
                <p>
                  Status: <Badge variant="secondary">{selectedDetail.agreement.status}</Badge> ·
                  Versions retained: <strong>{selectedDetail.agreement.versions.length}</strong>
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                No agreement draft generated yet.
              </p>
            )}
          </section>

          {/* Rent Schedule, Ledger & Security Deposit */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-foreground">
                Rent Schedule, Immutable Ledger &amp; Security Deposit
              </h3>
              {roleMode === "owner" && selectedDetail.schedule.length === 0 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleGenerateRentSchedule}
                  disabled={busy !== null}
                >
                  Generate Rent Schedule
                </Button>
              )}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-border/70 p-3">
                <p className="text-muted-foreground">Scheduled Rent Charges</p>
                <p className="mt-1 text-base font-bold text-foreground">
                  {fmtInr(selectedDetail.reconciliation.summary.rent.totalScheduledChargesInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 p-3">
                <p className="text-muted-foreground">Verified Outstanding Rent</p>
                <p className="mt-1 text-base font-bold text-foreground">
                  {fmtInr(selectedDetail.reconciliation.summary.rent.verifiedOutstandingRentInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 p-3">
                <p className="text-muted-foreground">Deposit Held / Expected</p>
                <p className="mt-1 text-base font-bold text-foreground">
                  {fmtInr(
                    selectedDetail.reconciliation.summary.securityDeposit.currentHeldBalanceInr
                  )}{" "}
                  /{" "}
                  {fmtInr(
                    selectedDetail.reconciliation.summary.securityDeposit.expectedDepositInr
                  )}
                </p>
              </div>
            </div>
            {selectedDetail.schedule.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2 pr-3 font-semibold">Period</th>
                      <th className="py-2 pr-3 font-semibold">Due Date (IST)</th>
                      <th className="py-2 pr-3 font-semibold">Expected Amount</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {selectedDetail.schedule.slice(0, 6).map((s) => (
                      <tr key={s.scheduleItemId}>
                        <td className="py-2 pr-3 font-medium">{s.periodKey}</td>
                        <td className="py-2 pr-3">{s.dueDate}</td>
                        <td className="py-2 pr-3">{fmtInr(s.expectedAmountInr)}</td>
                        <td className="py-2">
                          <Badge variant="outline">{s.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Maintenance Requests */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-accent" />
              <h3 className="font-display text-base font-bold text-foreground">
                Maintenance Requests ({selectedDetail.maintenanceTickets.length})
              </h3>
            </div>
            <form onSubmit={handleSubmitTicket} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="mt-title" className="block text-xs font-semibold">
                  Issue Title
                </label>
                <input
                  id="mt-title"
                  value={ticketTitle}
                  onChange={(e) => setTicketTitle(e.target.value)}
                  placeholder="e.g., Kitchen sink pipe leakage"
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="mt-cat" className="block text-xs font-semibold">
                    Category
                  </label>
                  <select
                    id="mt-cat"
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="PLUMBING">Plumbing</option>
                    <option value="ELECTRICAL">Electrical</option>
                    <option value="APPLIANCE">Appliance</option>
                    <option value="GENERAL">General</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="mt-pri" className="block text-xs font-semibold">
                    Priority
                  </label>
                  <select
                    id="mt-pri"
                    value={ticketPriority}
                    onChange={(e) => setTicketPriority(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="mt-desc" className="block text-xs font-semibold">
                  Description
                </label>
                <textarea
                  id="mt-desc"
                  rows={2}
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Describe the repair required..."
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <Button type="submit" size="sm" disabled={busy !== null}>
                  Submit Maintenance Ticket
                </Button>
              </div>
            </form>

            <div className="mt-4 space-y-2 text-xs">
              {selectedDetail.maintenanceTickets.map((t) => (
                <div
                  key={t.ticketId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 p-3"
                >
                  <div>
                    <p className="font-semibold text-foreground">{t.title}</p>
                    <p className="text-muted-foreground">
                      {t.category} · {t.priority} · {t.description}
                    </p>
                  </div>
                  <Badge variant="outline">{t.status}</Badge>
                </div>
              ))}
            </div>
          </section>

          {/* Owner / NRI Property Manager Delegation */}
          {roleMode === "owner" && (
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-accent" />
                <h3 className="font-display text-base font-bold text-foreground">
                  Property Manager &amp; NRI Representative Delegation
                </h3>
              </div>
              <form onSubmit={handleAssignManager} className="mt-3 flex flex-wrap gap-2">
                <input
                  id="mgr-user-id"
                  value={managerUserId}
                  onChange={(e) => setManagerUserId(e.target.value)}
                  placeholder="Authorized Manager User ID"
                  className="min-w-[220px] flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
                <Button type="submit" size="sm" disabled={busy !== null}>
                  Assign Manager
                </Button>
              </form>
              <div className="mt-3 space-y-2 text-xs">
                {selectedDetail.managerAssignments.map((m) => (
                  <div
                    key={m.assignmentId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 p-3"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {m.managerUserId} ({m.assignmentType})
                      </p>
                      <p className="text-muted-foreground">
                        Permissions: {m.permissions.join(", ")} · Status: {m.status}
                      </p>
                    </div>
                    {m.status === "ACTIVE" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleRevokeManager(m.assignmentId)}
                        disabled={busy !== null}
                      >
                        Revoke Access
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-muted/40 p-4 text-xs text-muted-foreground">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p>
              Private KYC document uploads remain disabled until encrypted private object storage
              and legal review are complete. Do not upload Aadhaar or banking credentials to public
              image fields.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
