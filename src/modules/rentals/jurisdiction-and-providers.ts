import { createHmac, timingSafeEqual } from "node:crypto";
import { RentalProviderUnavailableError } from "@/modules/rentals/errors";
import { isRentalManagementModuleEnabled } from "@/modules/rentals/rollout-gate";

/**
 * property25 — BE-12 Authoritative Indian Tenancy Jurisdiction Guidance,
 * Stamp Duty Boundary, NRI Tax/FEMA Disclosures, Provider-Neutral KYC / E-Stamp / E-Sign
 * Adapters & Private Document Signed Download Tokens (Phases 11, 13, 16–19, 22, 41).
 */

export interface JurisdictionRentalGuidance {
  stateNormalized: string;
  durationMonths: number;
  registrationCompulsory: boolean;
  stampDutyStatus: "REQUIRES_VERIFICATION" | "UNAVAILABLE";
  reusedSaleConveyanceRate: false;
  statutoryCitation: string;
  advisoryNote: string;
  electronicExecutionCaveat: string;
}

/**
 * Phase 16 & 17 — India Jurisdiction-Aware Rental Agreement Requirements.
 * - Explicitly distinguishes Maharashtra Section 55 (Leave & License MUST be registered even for 11 months!)
 *   from Registration Act 1908 Section 17(1)(d) (leases > 12 months compulsory registration pan-India).
 * - NEVER blindly reuses BE-06 property-sale conveyance stamp duty rates!
 * - Returns `REQUIRES_VERIFICATION` until rental-specific statutory schedules are verified & loaded.
 */
export function getIndiaRentalJurisdictionGuidance(
  stateName: string,
  durationMonths: number
): JurisdictionRentalGuidance {
  const norm = stateName.trim().toLowerCase();
  const exceedsTwelveMonths = durationMonths > 12;

  if (norm.includes("maharashtra")) {
    return {
      stateNormalized: "Maharashtra",
      durationMonths,
      registrationCompulsory: true,
      stampDutyStatus: "REQUIRES_VERIFICATION",
      reusedSaleConveyanceRate: false,
      statutoryCitation:
        "Section 55, Maharashtra Rent Control Act, 1999 & Article 36A, Maharashtra Stamp Act",
      advisoryNote:
        "In Maharashtra, EVERY Leave & License agreement must be in writing and mandatorily registered regardless of duration — including 11-month agreements. Exact e-stamp duty and IGR e-registration fee must be verified on the official IGR Maharashtra portal prior to execution.",
      electronicExecutionCaveat:
        "A self-generated or informally signed PDF does NOT satisfy Section 55 statutory e-registration with biometric authentication.",
    };
  }

  if (norm.includes("karnataka")) {
    return {
      stateNormalized: "Karnataka",
      durationMonths,
      registrationCompulsory: exceedsTwelveMonths,
      stampDutyStatus: "REQUIRES_VERIFICATION",
      reusedSaleConveyanceRate: false,
      statutoryCitation:
        "Section 17(1)(d), Registration Act, 1908 & Karnataka Stamp Act (Lease Schedule)",
      advisoryNote: exceedsTwelveMonths
        ? "Leases exceeding 12 months require compulsory Sub-Registrar registration under Section 17(1)(d) of the Registration Act, 1908, plus applicable Karnataka lease stamp duty."
        : "Short-term residential rental agreements under 12 months are typically exempt from compulsory Sub-Registrar registration under Section 17(1)(d), but MUST be executed on appropriate Karnataka e-stamp paper (verify exact slab on Kaveri/SHCIL; sale-conveyance rates do not apply).",
      electronicExecutionCaveat:
        "Verify e-stamp sufficiency and witness formalities under applicable state rules before relying on electronic signatures.",
    };
  }

  if (norm.includes("delhi") || norm.includes("nct")) {
    return {
      stateNormalized: "Delhi (NCT)",
      durationMonths,
      registrationCompulsory: exceedsTwelveMonths,
      stampDutyStatus: "REQUIRES_VERIFICATION",
      reusedSaleConveyanceRate: false,
      statutoryCitation:
        "Section 17(1)(d), Registration Act, 1908 & Indian Stamp Act (Delhi Lease Schedule)",
      advisoryNote: exceedsTwelveMonths
        ? "Leases exceeding 12 months in Delhi require compulsory registration with the Sub-Registrar and payment of Delhi lease stamp duty & registration charges."
        : "Agreements for 11 months or less in Delhi do not require compulsory registration under Section 17(1)(d), but require appropriate SHCIL e-stamping (verify current Delhi lease stamp slab — property-sale rates do not apply).",
      electronicExecutionCaveat:
        "Digital drafts are NOT legally executed or stamped until stamped via SHCIL/approved e-stamp process and validly signed by all parties.",
    };
  }

  return {
    stateNormalized: stateName.trim() || "India (State Unspecified)",
    durationMonths,
    registrationCompulsory: exceedsTwelveMonths,
    stampDutyStatus: "UNAVAILABLE",
    reusedSaleConveyanceRate: false,
    statutoryCitation: "Section 17(1)(d) & Section 49, Registration Act, 1908",
    advisoryNote: exceedsTwelveMonths
      ? "Under Section 17(1)(d) of the Registration Act, 1908, leases exceeding 12 months require compulsory registration across India. State-specific rental stamp duty rules are unavailable in this engine — confirm with local Sub-Registrar / legal counsel."
      : "State-specific tenancy legislation and lease stamp duty vary across Indian States/UTs (e.g., certain states mandate registration even for shorter licenses). Rental stamp duty calculation is unavailable — verify with legal counsel before execution.",
    electronicExecutionCaveat:
      "Do not assume a digitally signed PDF alone satisfies local stamping or registration formalities.",
  };
}

/**
 * Phase 41 — NRI Rental Tax & FEMA Compliance Informational Disclosure.
 * Strictly informational — NEVER auto-calculates or deducts tax or triggers remittances.
 */
export function getNriRentalComplianceGuidance() {
  return {
    automatedTaxDeductionEnabled: false,
    crossBorderRemittanceEnabled: false,
    disclosures: [
      "FEMA Bank Routing: Rental income earned in India by an NRI must generally be credited to an NRO account (never directly to an NRE or overseas account).",
      "Income Tax Act Section 195 TDS: Payments of rent to a non-resident landlord are subject to TDS (requiring tenant TAN and Form 27Q/16A compliance) unless the NRI furnishes a Lower/Nil Deduction Certificate under Section 197.",
      "Repatriation (Form 15CA / 15CB): Outward repatriation of post-tax NRO rental balances through an Authorized Dealer bank is subject to FEMA annual limits and Chartered Accountant certification (Form 15CB) + Form 15CA filing where applicable.",
      "property25 is NOT an Authorized Dealer bank, tax advisor, or Chartered Accountant. Consult a qualified Indian CA and your AD Bank before deducting TDS or remitting rent abroad.",
    ],
  };
}

// ---------------------------------------------------------------------------
// PHASES 13, 18 & 19 — PROVIDER-NEUTRAL KYC, E-STAMP & E-SIGN ADAPTERS
// ---------------------------------------------------------------------------

export interface ProviderReadinessStatus {
  providerKey: "KYC" | "ESTAMP" | "ESIGN";
  status: "WAITING_FOR_REAL_PROVIDER" | "TEST_MOCK_ONLY_NON_PROD";
  liveConfigured: false;
  message: string;
}

export function getRentalExternalProviderReadiness(): ProviderReadinessStatus[] {
  const allowNonProdMock =
    isRentalManagementModuleEnabled() &&
    process.env.NODE_ENV !== "production" &&
    process.env.LSF_TEST_RENTAL_MOCK_PROVIDERS === "true";

  return [
    {
      providerKey: "KYC",
      status: allowNonProdMock ? "TEST_MOCK_ONLY_NON_PROD" : "WAITING_FOR_REAL_PROVIDER",
      liveConfigured: false,
      message:
        "No regulated KYC verification vendor credentials configured. Private KYC document uploads remain disabled.",
    },
    {
      providerKey: "ESTAMP",
      status: "WAITING_FOR_REAL_PROVIDER",
      liveConfigured: false,
      message:
        "No authorized SHCIL / state e-stamp integration credentials configured. Never issues fake stamp certificates.",
    },
    {
      providerKey: "ESIGN",
      status: allowNonProdMock ? "TEST_MOCK_ONLY_NON_PROD" : "WAITING_FOR_REAL_PROVIDER",
      liveConfigured: false,
      message:
        "No authorized Aadhaar eSign / DSC ESP provider configured. Draft agreements cannot be legally e-signed in production.",
    },
  ];
}

export function assertESignProviderReadyForRequest(): {
  providerMode: "TEST_MOCK_ESIGN";
  providerRef: string;
} {
  if (
    process.env.NODE_ENV === "production" ||
    !isRentalManagementModuleEnabled() ||
    process.env.LSF_TEST_RENTAL_MOCK_PROVIDERS !== "true"
  ) {
    throw new RentalProviderUnavailableError(
      "Electronic signature provider is not configured (WAITING_FOR_REAL_PROVIDER). No legal digital signature can be manufactured."
    );
  }
  return {
    providerMode: "TEST_MOCK_ESIGN",
    providerRef: `TEST_ESIGN_${Date.now()}`,
  };
}

// ---------------------------------------------------------------------------
// PHASE 22 — PRIVATE DOCUMENT SIGNED TEMPORARY DOWNLOAD TOKENS (NO PUBLIC URLS)
// ---------------------------------------------------------------------------

function getPrivateDocSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.SESSION_SECRET ||
    "lsf-rental-private-doc-ephemeral-dev-secret"
  );
}

export function issuePrivateDocumentDownloadToken(input: {
  documentId: string;
  userId: string;
  ttlSeconds?: number;
}): { token: string; expiresAtIso: string } {
  const ttl = Math.min(300, Math.max(30, input.ttlSeconds ?? 120));
  const expUnix = Math.floor(Date.now() / 1000) + ttl;
  const payload = `${input.documentId}|${input.userId}|${expUnix}`;
  const sig = createHmac("sha256", getPrivateDocSigningSecret())
    .update(payload)
    .digest("hex");
  const token = Buffer.from(`${payload}|${sig}`, "utf8").toString("base64url");
  return {
    token,
    expiresAtIso: new Date(expUnix * 1000).toISOString(),
  };
}

export function verifyPrivateDocumentDownloadToken(input: {
  token: string;
  expectedDocumentId: string;
  expectedUserId: string;
  nowUnix?: number;
}): boolean {
  try {
    const decoded = Buffer.from(input.token, "base64url").toString("utf8");
    const parts = decoded.split("|");
    if (parts.length !== 4) return false;
    const [docId, userId, expStr, providedSig] = parts;
    if (docId !== input.expectedDocumentId || userId !== input.expectedUserId) {
      return false;
    }
    const expUnix = Number(expStr);
    const now = input.nowUnix ?? Math.floor(Date.now() / 1000);
    if (!Number.isFinite(expUnix) || expUnix < now) return false;

    const expectedSig = createHmac("sha256", getPrivateDocSigningSecret())
      .update(`${docId}|${userId}|${expStr}`)
      .digest("hex");

    const a = Buffer.from(providedSig!, "hex");
    const b = Buffer.from(expectedSig, "hex");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
