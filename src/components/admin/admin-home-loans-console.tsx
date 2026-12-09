"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, CheckCircle2, FileCheck2, Landmark, Plus, Send, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  BankLoanProductDoc,
  LendingPartnerDoc,
  LenderPartnershipStatus,
  LenderType,
  LoanApplicationDoc,
  LoanInterestType,
  LoanProductCategory,
} from "@/models/HomeLoan";

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function AdminHomeLoansOverview({
  report,
}: {
  report: {
    generatedAt: string;
    metrics: {
      applicationsSubmitted: number;
      applicationsPendingReview: number;
      partnerReferralsSent: number;
      partnerAcknowledgmentsConfirmed: number;
      additionalInfoRequiredCount: number;
      closedApplicationsCount: number;
      registeredPartnersCount: number;
      contractedOrActivePartnersCount: number;
      publishedProductsCount: number;
      staleOrUnavailableRateProductsCount: number;
    };
    disclaimer: string;
  };
}) {
  const m = report.metrics;
  return (
    <AdminShell
      title="Home Loans & Banking Operations"
      eyebrow="Home Loans Desk"
      description="Factual operational metrics for verified lending partners, source-audited loan products, and consent-governed applications."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/home-loans/partners"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold hover:bg-surface-muted"
          >
            Partners
          </Link>
          <Link
            href="/admin/home-loans/products"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold hover:bg-surface-muted"
          >
            Loan Products
          </Link>
          <Link
            href="/admin/home-loans/applications"
            className="inline-flex h-9 items-center rounded-lg bg-accent px-3 text-xs font-semibold text-accent-foreground hover:bg-brand-primary-hover"
          >
            Applications Queue
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          {report.disclaimer}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-xs font-medium text-muted-foreground">Applications Submitted</p>
            <p className="mt-1 font-display text-2xl font-bold">{m.applicationsSubmitted}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {m.applicationsPendingReview} pending internal review
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-xs font-medium text-muted-foreground">Partner Referrals Sent</p>
            <p className="mt-1 font-display text-2xl font-bold">{m.partnerReferralsSent}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {m.partnerAcknowledgmentsConfirmed} partner acknowledged
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-xs font-medium text-muted-foreground">Registered Lenders</p>
            <p className="mt-1 font-display text-2xl font-bold">{m.registeredPartnersCount}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {m.contractedOrActivePartnersCount} contracted / referral-eligible
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-xs font-medium text-muted-foreground">Published Loan Products</p>
            <p className="mt-1 font-display text-2xl font-bold">{m.publishedProductsCount}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {m.staleOrUnavailableRateProductsCount} stale or unavailable rate
            </p>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminHomeLoansPartnersConsole({
  initialPartners,
}: {
  initialPartners: LendingPartnerDoc[];
}) {
  const [partners, setPartners] = React.useState(initialPartners);
  const [partnerCode, setPartnerCode] = React.useState("");
  const [legalName, setLegalName] = React.useState("");
  const [publicName, setPublicName] = React.useState("");
  const [lenderType, setLenderType] = React.useState<LenderType>("PRIVATE_SECTOR_BANK");
  const [partnershipStatus, setPartnershipStatus] =
    React.useState<LenderPartnershipStatus>("INFORMATIONAL_LISTING");
  const [websiteUrl, setWebsiteUrl] = React.useState("https://example-lender.test");
  const [cities, setCities] = React.useState("Bengaluru, Mumbai");
  const [adapterKey, setAdapterKey] = React.useState<"NONE" | "TEST_MOCK_ADAPTER">("NONE");
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = async () => {
    const r = await fetch("/api/admin/home-loans/partners", { cache: "no-store" });
    if (r.ok) {
      const j = await r.json();
      setPartners(j.partners ?? []);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/home-loans/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partnerCode: partnerCode.trim().toUpperCase(),
          legalName: legalName.trim(),
          publicName: publicName.trim(),
          lenderType,
          officialWebsiteUrl: websiteUrl.trim(),
          sourceUrl: websiteUrl.trim(),
          partnershipStatus,
          approvedIntegrationCapabilities:
            adapterKey === "TEST_MOCK_ADAPTER"
              ? ["CATALOG_ONLY", "SIGNED_API_REFERRAL", "CALLBACK_WEBHOOK"]
              : ["CATALOG_ONLY"],
          supportedCities: cities
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          supportedPropertyCategories: ["residential"],
          adapterKey,
          isTestFixture: adapterKey === "TEST_MOCK_ADAPTER",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to add lending partner.");
      setNotice(`Registered lending partner "${data.partner.publicName}" (${data.partner.partnershipStatus}).`);
      setPartnerCode("");
      setLegalName("");
      setPublicName("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register partner.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Lending Partners (Banks & NBFCs)"
      eyebrow="Partner Registry"
      description="Maintain explicit partnership status, verified sources, and neutral presentation until trademark rights and partner agreements are executed."
      actions={
        <Link
          href="/admin/home-loans/products"
          className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold hover:bg-surface-muted"
        >
          Manage Loan Products
        </Link>
      }
    >
      <div className="space-y-6">
        {notice ? (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleCreate} className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-foreground">
            Register Bank / NBFC Record
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="lp-code" className="block text-xs font-semibold">Partner Code</label>
              <input id="lp-code" required value={partnerCode} onChange={(e) => setPartnerCode(e.target.value)} placeholder="e.g. FIXTURE_BANK_A" className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div>
              <label htmlFor="lp-legal" className="block text-xs font-semibold">Legal Entity Name</label>
              <input id="lp-legal" required value={legalName} onChange={(e) => setLegalName(e.target.value)} placeholder="Fixture Housing Finance Ltd" className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div>
              <label htmlFor="lp-public" className="block text-xs font-semibold">Public Display Name</label>
              <input id="lp-public" required value={publicName} onChange={(e) => setPublicName(e.target.value)} placeholder="Fixture Home Bank" className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div>
              <label htmlFor="lp-type" className="block text-xs font-semibold">Lender Classification</label>
              <select id="lp-type" value={lenderType} onChange={(e) => setLenderType(e.target.value as LenderType)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm">
                <option value="PUBLIC_SECTOR_BANK">Public Sector Bank</option>
                <option value="PRIVATE_SECTOR_BANK">Private Sector Bank</option>
                <option value="HOUSING_FINANCE_COMPANY">Housing Finance Company</option>
                <option value="NBFC">NBFC</option>
                <option value="COOPERATIVE_BANK">Cooperative Bank</option>
              </select>
            </div>
            <div>
              <label htmlFor="lp-status" className="block text-xs font-semibold">Partnership Status</label>
              <select id="lp-status" value={partnershipStatus} onChange={(e) => setPartnershipStatus(e.target.value as LenderPartnershipStatus)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm">
                <option value="INFORMATIONAL_LISTING">Informational Listing</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="CONTRACTED_PARTNER">Contracted Partner</option>
                <option value="INTEGRATION_CONFIGURED">Integration Configured</option>
                <option value="ACTIVE_FOR_AUTHORIZED_REFERRALS">Active for Authorized Referrals</option>
              </select>
            </div>
            <div>
              <label htmlFor="lp-adapter" className="block text-xs font-semibold">Adapter Binding</label>
              <select id="lp-adapter" value={adapterKey} onChange={(e) => setAdapterKey(e.target.value as "NONE" | "TEST_MOCK_ADAPTER")} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm">
                <option value="NONE">None (Waiting for Bank API)</option>
                <option value="TEST_MOCK_ADAPTER">Isolated Test Mock Adapter (Non-Prod Only)</option>
              </select>
            </div>
            <div>
              <label htmlFor="lp-url" className="block text-xs font-semibold">Official Source HTTPS URL</label>
              <input id="lp-url" required type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="lp-cities" className="block text-xs font-semibold">Supported Cities (comma-separated)</label>
              <input id="lp-cities" value={cities} onChange={(e) => setCities(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
          </div>
          <Button type="submit" size="sm" disabled={busy}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Save Partner Record
          </Button>
        </form>

        <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-display text-base font-bold">Registered Partners ({partners.length})</h2>
          {partners.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No lending partners registered. property25 does not invent bank partnerships.
            </p>
          ) : (
            partners.map((p) => (
              <div key={p.id} className="rounded-xl border border-border bg-background p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Landmark className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span className="font-semibold text-foreground">{p.publicName}</span>
                    <Badge variant="outline">{p.partnerCode}</Badge>
                    <Badge variant="secondary">{p.partnershipStatus}</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">Adapter: {p.adapterKey}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Legal: {p.legalName} · Type: {p.lenderType} · Cities: {p.supportedCities.join(", ") || "Unspecified"}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminHomeLoansProductsConsole({
  initialProducts,
  partners,
}: {
  initialProducts: BankLoanProductDoc[];
  partners: LendingPartnerDoc[];
}) {
  const [products, setProducts] = React.useState(initialProducts);
  const [partnerId, setPartnerId] = React.useState(partners[0]?.id ?? "");
  const [productCode, setProductCode] = React.useState("");
  const [productName, setProductName] = React.useState("");
  const [category, setCategory] = React.useState<LoanProductCategory>("HOME_PURCHASE");
  const [interestType, setInterestType] = React.useState<LoanInterestType>("FLOATING");
  const [minRate, setMinRate] = React.useState("");
  const [maxRate, setMaxRate] = React.useState("");
  const [feeSummary, setFeeSummary] = React.useState("Per lender schedule (verify on KFS)");
  const [sourceUrl, setSourceUrl] = React.useState("https://example-lender.test/home-loans");
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = async () => {
    const r = await fetch("/api/admin/home-loans/products", { cache: "no-store" });
    if (r.ok) {
      const j = await r.json();
      setProducts(j.products ?? []);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const parsedMin = minRate.trim() !== "" ? Number(minRate) : null;
      const parsedMax = maxRate.trim() !== "" ? Number(maxRate) : null;
      const res = await fetch("/api/admin/home-loans/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productCode: productCode.trim().toUpperCase(),
          partnerId,
          productName: productName.trim(),
          productCategory: category,
          interestType,
          advertisedRateMinPct: parsedMin,
          advertisedRateMaxPct: parsedMax,
          minTenureYears: 1,
          maxTenureYears: 30,
          processingFeeSummary: feeSummary.trim(),
          eligibilitySummary: "Subject to lender KYC, income verification, credit check, and property valuation.",
          officialSourceUrl: sourceUrl.trim(),
          lastVerifiedAt: parsedMin !== null ? new Date().toISOString() : null,
          staleAfterDays: 30,
          changeReason: "Admin draft loan product creation",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create loan product.");
      setNotice(`Draft product "${data.product.productName}" saved (starts as DRAFT).`);
      setProductCode("");
      setProductName("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create product.");
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async (id: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/home-loans/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicationStatus: "VERIFIED_PUBLISHED",
          changeReason: "Super Admin verified official source URL and approved publication",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Publication failed.");
      setNotice(`Published product "${data.product.productName}" (v${data.product.versionNumber}).`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publication failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Home Loan Product Catalog & Rate Review"
      eyebrow="Verified Rate Governance"
      description="Maintain source-referenced home loan products. Leave rates blank when unavailable; stale rates are transparently flagged."
    >
      <div className="space-y-6">
        {notice ? (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleCreate} className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <h2 className="font-display text-base font-bold">Add Draft Loan Product</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="hlp-partner" className="block text-xs font-semibold">Lending Partner</label>
              <select id="hlp-partner" required value={partnerId} onChange={(e) => setPartnerId(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm">
                <option value="">Select partner...</option>
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>{p.publicName} ({p.partnerCode})</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="hlp-code" className="block text-xs font-semibold">Product Code</label>
              <input id="hlp-code" required value={productCode} onChange={(e) => setProductCode(e.target.value)} placeholder="e.g. FIXTURE_HL_PRIME" className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div>
              <label htmlFor="hlp-name" className="block text-xs font-semibold">Product Name</label>
              <input id="hlp-name" required value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Regular Home Loan (Test Fixture)" className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div>
              <label htmlFor="hlp-cat" className="block text-xs font-semibold">Category</label>
              <select id="hlp-cat" value={category} onChange={(e) => setCategory(e.target.value as LoanProductCategory)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm">
                <option value="HOME_PURCHASE">Home Purchase</option>
                <option value="HOME_CONSTRUCTION">Home Construction</option>
                <option value="PLOT_AND_CONSTRUCTION">Plot & Construction</option>
                <option value="BALANCE_TRANSFER">Balance Transfer</option>
                <option value="HOME_EXTENSION">Home Extension</option>
                <option value="NRI_HOME_LOAN">NRI Home Loan</option>
              </select>
            </div>
            <div>
              <label htmlFor="hlp-int" className="block text-xs font-semibold">Interest Type</label>
              <select id="hlp-int" value={interestType} onChange={(e) => setInterestType(e.target.value as LoanInterestType)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm">
                <option value="FLOATING">Floating</option>
                <option value="FIXED">Fixed</option>
                <option value="HYBRID">Hybrid</option>
              </select>
            </div>
            <div>
              <label htmlFor="hlp-minr" className="block text-xs font-semibold">Verified Min Rate % (optional)</label>
              <input id="hlp-minr" type="number" step="0.05" min="0" max="30" value={minRate} onChange={(e) => setMinRate(e.target.value)} placeholder="Blank = Rate Unavailable" className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div>
              <label htmlFor="hlp-maxr" className="block text-xs font-semibold">Verified Max Rate % (optional)</label>
              <input id="hlp-maxr" type="number" step="0.05" min="0" max="30" value={maxRate} onChange={(e) => setMaxRate(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div>
              <label htmlFor="hlp-fee" className="block text-xs font-semibold">Processing Fee Summary</label>
              <input id="hlp-fee" required value={feeSummary} onChange={(e) => setFeeSummary(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
            <div>
              <label htmlFor="hlp-src" className="block text-xs font-semibold">Official Source URL (HTTPS)</label>
              <input id="hlp-src" required type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm" />
            </div>
          </div>
          <Button type="submit" size="sm" disabled={busy || !partnerId}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Save Draft Product
          </Button>
        </form>

        <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-display text-base font-bold">Loan Products ({products.length})</h2>
          {products.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No loan products configured.</p>
          ) : (
            products.map((prod) => (
              <div key={prod.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">{prod.productName}</span>
                    <Badge variant="outline">{prod.partnerPublicName}</Badge>
                    <Badge variant={prod.publicationStatus === "VERIFIED_PUBLISHED" ? "default" : "secondary"}>
                      {prod.publicationStatus}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Rate:{" "}
                    {prod.advertisedRateMinPct !== null
                      ? `${prod.advertisedRateMinPct}%${prod.advertisedRateMaxPct ? `–${prod.advertisedRateMaxPct}%` : ""} (${prod.interestType})`
                      : "Unavailable — verify on lender website"}{" "}
                    · v{prod.versionNumber}
                  </p>
                </div>
                {prod.publicationStatus !== "VERIFIED_PUBLISHED" ? (
                  <Button type="button" size="sm" disabled={busy} onClick={() => handlePublish(prod.id)}>
                    <ShieldCheck className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Approve & Publish
                  </Button>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminHomeLoansApplicationsConsole({
  initialApplications,
}: {
  initialApplications: LoanApplicationDoc[];
}) {
  return (
    <AdminShell
      title="Home Loan Applications Queue"
      eyebrow="Consent-Governed Intake"
      description="Review applicant consents, assign eligible authorized lending partners, and monitor genuine partner responses."
    >
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display text-base font-bold">
          Recorded Applications ({initialApplications.length})
        </h2>
        {initialApplications.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No loan assistance applications recorded.
          </p>
        ) : (
          initialApplications.map((app) => {
            const sharingGranted = app.consents?.some(
              (c) => c.consentType === "PARTNER_SHARING" && c.granted && !c.withdrawnAt
            );
            return (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {app.applicationRef}
                    </span>
                    <Badge variant="secondary">{app.status}</Badge>
                    <Badge variant={sharingGranted ? "default" : "outline"}>
                      {sharingGranted ? "Partner Consent Active" : "No Partner Sharing Consent"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {app.contactInfo.fullName} · {formatInr(app.requestedLoanAmountInr)} ·{" "}
                    {app.preferredTenureYears} yrs · {app.minimalFinancialProfile.city}
                  </p>
                </div>
                <Link
                  href={`/admin/home-loans/applications/${app.id}`}
                  className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-xs font-semibold hover:bg-surface-muted"
                >
                  Inspect & Refer
                </Link>
              </div>
            );
          })
        )}
      </div>
    </AdminShell>
  );
}

export function AdminHomeLoanApplicationDetailConsole({
  initialDetail,
  partners,
}: {
  initialDetail: {
    application: LoanApplicationDoc;
    events: Array<{
      id: string;
      eventType: string;
      previousStatus: string | null;
      newStatus: string | null;
      applicantMessage: string;
      internalNotes?: string | null;
      createdAt: string | Date;
    }>;
    referrals: Array<{
      id: string;
      partnerCode: string;
      adapterType: string;
      referralStatus: string;
      partnerReferenceId: string | null;
      partnerReportedStatus: string | null;
    }>;
  };
  partners: LendingPartnerDoc[];
}) {
  const [detail, setDetail] = React.useState(initialDetail);
  const [selectedPartnerId, setSelectedPartnerId] = React.useState(
    partners.find((p) => p.partnershipStatus !== "INFORMATIONAL_LISTING")?.id ?? ""
  );
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const reload = async () => {
    const r = await fetch(`/api/admin/home-loans/applications/${detail.application.id}`, {
      cache: "no-store",
    });
    if (r.ok) {
      setDetail(await r.json());
    }
  };

  const handleRefer = async () => {
    if (!selectedPartnerId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/admin/home-loans/applications/${detail.application.id}/refer`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            partnerId: selectedPartnerId,
            idempotencyKey: `ref_${detail.application.id}_${selectedPartnerId}`,
            notes: "Super Admin verified consent and referred application to eligible partner.",
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Referral failed.");
      setNotice(
        `Referred via ${data.referral.adapterType} (Ref: ${data.referral.partnerReferenceId ?? "Queued"}).`
      );
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Referral failed.");
    } finally {
      setBusy(false);
    }
  };

  const app = detail.application;

  return (
    <AdminShell
      title={`Application ${app.applicationRef}`}
      eyebrow="Loan Application Review"
      description="Inspect granular applicant consents, minimal financial summary, partner referrals, and immutable audit timeline."
    >
      <div className="space-y-6">
        {notice ? (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface p-5 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-foreground">Applicant & Loan Summary</h2>
              <Badge>{app.status}</Badge>
            </div>
            <p><strong>Applicant:</strong> {app.contactInfo.fullName} ({app.contactInfo.email})</p>
            <p><strong>Requested Loan:</strong> {formatInr(app.requestedLoanAmountInr)} · {app.preferredTenureYears} years · {app.loanPurpose}</p>
            <p><strong>City / Employment:</strong> {app.minimalFinancialProfile.city} · {app.minimalFinancialProfile.employmentType}</p>
            <p><strong>Assigned Partner:</strong> {app.assignedPartnerCode ?? "Not yet referred"}</p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-foreground">
              Consent-Verified Partner Referral
            </h2>
            <div className="space-y-1.5 text-xs">
              {app.consents.map((c) => (
                <div key={c.consentType} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <span>{c.consentType} ({c.version})</span>
                  <Badge variant={c.granted && !c.withdrawnAt ? "default" : "secondary"}>
                    {c.withdrawnAt ? "WITHDRAWN" : c.granted ? "GRANTED" : "NOT GRANTED"}
                  </Badge>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-2 pt-2">
              <div className="min-w-[180px] flex-1">
                <label htmlFor="ref-partner" className="block text-xs font-semibold">
                  Eligible Authorized Partner
                </label>
                <select
                  id="ref-partner"
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="">Select eligible partner...</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.publicName} ({p.partnershipStatus})
                    </option>
                  ))}
                </select>
              </div>
              <Button type="button" size="sm" disabled={busy || !selectedPartnerId} onClick={handleRefer}>
                <Send className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Refer to Partner
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="font-display text-base font-bold">
            Partner Referrals ({detail.referrals.length})
          </h2>
          {detail.referrals.length === 0 ? (
            <p className="text-xs text-muted-foreground">No partner referrals transmitted yet.</p>
          ) : (
            detail.referrals.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background p-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Building2 className="h-4 w-4 text-accent" aria-hidden="true" />
                  <strong>{r.partnerCode}</strong>
                  <Badge variant="outline">{r.adapterType}</Badge>
                  <Badge>{r.referralStatus}</Badge>
                </div>
                <span className="font-mono">Ref: {r.partnerReferenceId ?? "--"}</span>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="font-display text-base font-bold">
            Audit & Status Timeline ({detail.events.length})
          </h2>
          <div className="space-y-2">
            {detail.events.map((ev) => (
              <div key={ev.id} className="rounded-xl border border-border bg-background p-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <FileCheck2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    {ev.eventType} {ev.newStatus ? `→ ${ev.newStatus}` : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(ev.createdAt).toISOString().slice(0, 19).replace("T", " ")} UTC
                  </span>
                </div>
                <p className="text-foreground">{ev.applicantMessage}</p>
                {ev.internalNotes ? (
                  <p className="text-muted-foreground">Internal: {ev.internalNotes}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

export { CheckCircle2 };
