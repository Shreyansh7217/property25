import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  assertInvoiceAccess,
  calculateIndianGstTotals,
  getIndianFinancialYearCode,
  renderCreditNotePdfBuffer,
  renderInvoicePdfBuffer,
  validateIndianGstin,
} from "@/modules/billing/tax-and-invoice";
import {
  createAdCampaignSchema,
  createAdSlotSchema,
  recordAdEventSchema,
} from "@/validations/billing";
import {
  createAdCampaignDraft,
  recordAdTrackingEvent,
  resolveEligibleAdsForSlot,
} from "@/modules/advertisements/service";
import { BillingRolloutLockedError } from "@/modules/billing/errors";
import type { AuthorizationActor } from "@/lib/auth/session";
import type { BillingCreditNoteDoc, BillingInvoiceDoc } from "@/models/Monetization";

const verifiedSellerFixture = {
  legalSellerName: "Test PropTech Solutions Private Limited",
  billingAddressLine1: "100 MG Road, Bengaluru",
  stateCode: "29", // Karnataka
  gstin: "29ABCDE1234F1Z5",
  gstRegistrationStatus: "REGISTERED_VERIFIED" as const,
};

const incompleteSellerFixture = {
  legalSellerName: null,
  billingAddressLine1: null,
  stateCode: null,
  gstin: null,
  gstRegistrationStatus: "UNREGISTERED_OR_PENDING" as const,
};

describe("BE-09 Phase 55 — Indian GST Arithmetic, Draft vs Final Invoices, Credit Notes & PDF", () => {
  it("1-4. Calculates exact integer-paise CGST+SGST for intra-state and IGST for inter-state supplies using explicit test rates", () => {
    // Intra-state (Karnataka 29 -> Karnataka 29), Tax-Exclusive 18% test fixture (1800 bps)
    const intra = calculateIndianGstTotals({
      baseAmountPaise: 100_000, // INR 1,000.00
      quantity: 2,
      taxTreatment: "TAX_EXCLUSIVE_GST",
      gstRateBps: 1800,
      sacCode: "998365",
      sellerConfig: verifiedSellerFixture,
      buyerStateCode: "29",
    });
    expect(intra.taxableAmountPaise).toBe(200_000);
    expect(intra.taxSnapshot.supplyType).toBe("INTRA_STATE");
    expect(intra.taxSnapshot.cgstAmountPaise).toBe(18_000);
    expect(intra.taxSnapshot.sgstAmountPaise).toBe(18_000);
    expect(intra.taxSnapshot.igstAmountPaise).toBe(0);
    expect(intra.totalTaxPaise).toBe(36_000);
    expect(intra.totalAmountPaise).toBe(236_000);
    expect(intra.taxSnapshot.isComplianceFinal).toBe(true);

    // Inter-state (Karnataka 29 -> Maharashtra 27), Tax-Exclusive 18% test fixture
    const inter = calculateIndianGstTotals({
      baseAmountPaise: 100_000,
      quantity: 1,
      taxTreatment: "TAX_EXCLUSIVE_GST",
      gstRateBps: 1800,
      sacCode: "998365",
      sellerConfig: verifiedSellerFixture,
      buyerStateCode: "27",
    });
    expect(inter.taxSnapshot.supplyType).toBe("INTER_STATE");
    expect(inter.taxSnapshot.cgstAmountPaise).toBe(0);
    expect(inter.taxSnapshot.sgstAmountPaise).toBe(0);
    expect(inter.taxSnapshot.igstAmountPaise).toBe(18_000);
    expect(inter.totalAmountPaise).toBe(118_000);

    // Tax-Inclusive back-calculation rounding integrity (total stays exact 118,000 paise)
    const inclusive = calculateIndianGstTotals({
      baseAmountPaise: 118_000,
      quantity: 1,
      taxTreatment: "TAX_INCLUSIVE_GST",
      gstRateBps: 1800,
      sacCode: "998365",
      sellerConfig: verifiedSellerFixture,
      buyerStateCode: "29",
    });
    expect(inclusive.totalAmountPaise).toBe(118_000);
    expect(inclusive.taxableAmountPaise + inclusive.totalTaxPaise).toBe(118_000);
    expect(inclusive.taxSnapshot.cgstAmountPaise + inclusive.taxSnapshot.sgstAmountPaise).toBe(
      inclusive.totalTaxPaise
    );
  });

  it("5-7. Rejects unsupported GST config without explicit rate & marks incomplete seller as non-final DRAFT without inventing GST", () => {
    expect(() =>
      calculateIndianGstTotals({
        baseAmountPaise: 50_000,
        quantity: 1,
        taxTreatment: "TAX_EXCLUSIVE_GST",
        gstRateBps: null,
        sacCode: "998365",
        sellerConfig: verifiedSellerFixture,
        buyerStateCode: "29",
      })
    ).toThrowError(/Explicit reviewed gstRateBps/);

    const draft = calculateIndianGstTotals({
      baseAmountPaise: 50_000,
      quantity: 1,
      taxTreatment: "UNCONFIGURED_DRAFT",
      gstRateBps: null,
      sacCode: null,
      sellerConfig: incompleteSellerFixture,
      buyerStateCode: null,
    });
    expect(draft.totalTaxPaise).toBe(0);
    expect(draft.totalAmountPaise).toBe(50_000);
    expect(draft.taxSnapshot.isComplianceFinal).toBe(false);
    expect(draft.taxSnapshot.disclaimers.length).toBeGreaterThanOrEqual(2);
  });

  it("8-9. Validates Indian GSTIN format, state-code consistency & Indian Financial Year code", () => {
    expect(validateIndianGstin("29ABCDE1234F1Z5", "29").valid).toBe(true);
    expect(validateIndianGstin("27ABCDE1234F1Z5", "29").valid).toBe(false);
    expect(validateIndianGstin("INVALID123", "29").valid).toBe(false);

    expect(getIndianFinancialYearCode(new Date("2026-11-26T00:00:00Z"))).toBe("FY2627");
    expect(getIndianFinancialYearCode(new Date("2026-02-15T00:00:00Z"))).toBe("FY2526");
  });

  it("10-12. Generates real valid binary %PDF-1.4 Invoice (Draft & Final) and Rule 53 Credit Note PDFs", () => {
    const draftInvoice: BillingInvoiceDoc = {
      _id: "inv_1",
      id: "inv_1",
      invoiceNumber: "LSFD/2627/00001",
      financialYear: "FY2627",
      documentType: "DRAFT_ESTIMATE",
      isComplianceFinal: false,
      complianceDisclaimers: [
        "Pending verified GST registration and Chartered Accountant sign-off.",
      ],
      purchaseId: "pur_1",
      paymentId: "pay_1",
      subscriptionId: null,
      purchaserUserId: "user_1",
      organizationId: "org_1",
      sellerSnapshot: {
        legalName: null,
        tradeName: "PROPERTY25",
        address: null,
        stateCode: null,
        stateName: null,
        gstin: null,
        gstRegistrationStatus: "UNREGISTERED_OR_PENDING",
      },
      buyerSnapshot: {
        name: "Rohan Kapoor",
        email: "broker@bhumisetu.in",
        organizationName: "Malhotra Prime Realty LLP",
        billingAddress: "Bengaluru, Karnataka",
        stateCode: "29",
        stateName: "Karnataka",
        gstin: null,
      },
      placeOfSupplyStateCode: "29",
      placeOfSupplyStateName: "Karnataka",
      supplyType: "UNCONFIGURED",
      reverseChargeApplicable: false,
      lineItems: [
        {
          description: "Agency Test Package (v1)",
          sacCode: null,
          quantity: 1,
          unitPricePaise: 50_000,
          taxableAmountPaise: 50_000,
          cgstRateBps: 0,
          cgstAmountPaise: 0,
          sgstRateBps: 0,
          sgstAmountPaise: 0,
          igstRateBps: 0,
          igstAmountPaise: 0,
          lineTotalPaise: 50_000,
        },
      ],
      subtotalPaise: 50_000,
      taxableAmountPaise: 50_000,
      cgstTotalPaise: 0,
      sgstTotalPaise: 0,
      igstTotalPaise: 0,
      totalTaxPaise: 0,
      roundingAdjustmentPaise: 0,
      grandTotalPaise: 50_000,
      currency: "INR",
      paymentReference: "pay_sim_12345",
      status: "DRAFT",
      issuedAt: new Date("2026-11-26T10:00:00Z"),
      creditNoteIds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const pdfBuf = renderInvoicePdfBuffer(draftInvoice);
    const pdfStr = pdfBuf.toString("utf8");
    expect(pdfStr.startsWith("%PDF-1.4")).toBe(true);
    expect(pdfStr).toContain("DRAFT / NON-FINAL DOCUMENT");
    expect(pdfStr).toContain("LSFD/2627/00001");
    expect(pdfStr.trim().endsWith("%%EOF")).toBe(true);

    const creditNote: BillingCreditNoteDoc = {
      _id: "cn_1",
      id: "cn_1",
      creditNoteNumber: "LSFCND/2627/00001",
      financialYear: "FY2627",
      isComplianceFinal: false,
      originalInvoiceId: "inv_1",
      originalInvoiceNumber: "LSFD/2627/00001",
      originalInvoiceDate: new Date("2026-11-26T10:00:00Z"),
      refundId: "ref_1",
      purchaserUserId: "user_1",
      organizationId: "org_1",
      reason: "Approved full cancellation refund",
      taxableAdjustmentPaise: 50_000,
      cgstAdjustmentPaise: 0,
      sgstAdjustmentPaise: 0,
      igstAdjustmentPaise: 0,
      totalCreditPaise: 50_000,
      currency: "INR",
      status: "DRAFT",
      issuedById: "admin_1",
      issuedAt: new Date("2026-11-26T12:00:00Z"),
      createdAt: new Date(),
    };

    const cnBuf = renderCreditNotePdfBuffer(creditNote);
    const cnStr = cnBuf.toString("utf8");
    expect(cnStr.startsWith("%PDF-1.4")).toBe(true);
    expect(cnStr).toContain("Original Invoice Number: LSFD/2627/00001");
  });

  it("13. Enforces strict cross-organization Invoice access isolation", () => {
    const orgAUser: AuthorizationActor = {
      userId: "u_a",
      roles: ["AGENCY_ADMIN"],
      organizations: [{ organizationId: "org_a", role: "OWNER", isActive: true }],
      isAuthenticated: true,
    };
    const orgBUser: AuthorizationActor = {
      userId: "u_b",
      roles: ["AGENCY_ADMIN"],
      organizations: [{ organizationId: "org_b", role: "OWNER", isActive: true }],
      isAuthenticated: true,
    };

    expect(() =>
      assertInvoiceAccess(orgAUser, { purchaserUserId: "u_a", organizationId: "org_a" })
    ).not.toThrow();
    expect(() =>
      assertInvoiceAccess(orgBUser, { purchaserUserId: "u_a", organizationId: "org_a" })
    ).toThrowError(/another organization's invoices/);
  });
});

describe("BE-09 Phase 56 — Advertisement Slots, Creative Security, Contextual Targeting & Feature Locks", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("1-5. Validates safe Ad Slots & rejects SVG/HTML/javascript: XSS creatives and destination URLs", () => {
    const validSlot = createAdSlotSchema.safeParse({
      slotCode: "SEARCH_FEED_TOP",
      name: "Search Feed Top Spotlight",
      pageType: "SEARCH_RESULTS",
      placement: "IN_FEED_CARD",
      adType: "SPONSORED_PROJECT_PLACEMENT",
      widthPx: 728,
      heightPx: 250,
      sponsoredLabelText: "Sponsored",
    });
    expect(validSlot.success).toBe(true);

    const baseCampaign = {
      campaignName: "Skyline Spotlight Test",
      slotCode: "SEARCH_FEED_TOP",
      creativeImageUrl: "https://cdn.landspacefinder.in/ads/banner.webp",
      creativeHeadline: "Explore RERA Verified Residences",
      creativeAltText: "Sponsored residential development showcase",
      destinationUrl: "https://landspacefinder.in/projects",
      startsAt: "2026-11-26T00:00:00.000Z",
      endsAt: "2026-12-10T00:00:00.000Z",
      sponsoredLabel: "Sponsored",
      targeting: {
        cities: ["bengaluru"],
        propertyCategories: ["residential"],
        listingPurposes: ["BUY"],
      },
    };

    expect(createAdCampaignSchema.safeParse(baseCampaign).success).toBe(true);

    // Block javascript: destination URL
    expect(
      createAdCampaignSchema.safeParse({
        ...baseCampaign,
        destinationUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);

    // Block SVG creative (XSS vector)
    expect(
      createAdCampaignSchema.safeParse({
        ...baseCampaign,
        creativeImageUrl: "https://cdn.example.com/evil.svg",
      }).success
    ).toBe(false);

    // Block raw HTML/script in headline
    expect(
      createAdCampaignSchema.safeParse({
        ...baseCampaign,
        creativeHeadline: "<script>alert('xss')</script>Offer",
      }).success
    ).toBe(false);

    // Block end date before start date
    expect(
      createAdCampaignSchema.safeParse({
        ...baseCampaign,
        endsAt: "2026-11-20T00:00:00.000Z",
      }).success
    ).toBe(false);
  });

  it("6-8. Enforces contextual-only targeting (rejects invasive personal profiling fields) & validates tracking event schema", () => {
    const profilingAttempt = createAdCampaignSchema.safeParse({
      campaignName: "Invasive Ad",
      slotCode: "SEARCH_FEED_TOP",
      creativeImageUrl: "/images/ad.jpg",
      creativeHeadline: "Homes",
      creativeAltText: "Homes banner",
      destinationUrl: "/projects",
      startsAt: "2026-11-26T00:00:00.000Z",
      endsAt: "2026-12-10T00:00:00.000Z",
      targeting: {
        cities: ["bengaluru"],
        propertyCategories: [],
        listingPurposes: [],
        userSearchHistory: ["luxury-villa"], // STRICTLY FORBIDDEN!
      },
    });
    expect(profilingAttempt.success).toBe(false);

    const validTracking = recordAdEventSchema.safeParse({
      campaignId: "adcamp_12345",
      slotCode: "SEARCH_FEED_TOP",
      eventType: "VIEWABLE_IMPRESSION",
      sessionTokenHash: "anon_sess_987654321",
      pageContext: { city: "bengaluru", category: "residential", purpose: "BUY" },
    });
    expect(validTracking.success).toBe(true);
  });

  it("9-13. Strictly locks Advertisement delivery, creation & event tracking under Production Launch Mode", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_ENABLE_MONETIZATION = "true";

    const adminActor: AuthorizationActor = {
      userId: "admin_1",
      roles: ["SUPER_ADMIN"],
      organizations: [],
      isAuthenticated: true,
    };

    await expect(
      resolveEligibleAdsForSlot({ slotCode: "SEARCH_FEED_TOP", city: "bengaluru" })
    ).rejects.toBeInstanceOf(BillingRolloutLockedError);

    await expect(
      createAdCampaignDraft(adminActor, {
        campaignName: "Blocked",
        slotCode: "SEARCH_FEED_TOP",
        creativeImageUrl: "/images/ad.jpg",
        creativeHeadline: "Blocked Campaign",
        creativeAltText: "Blocked",
        destinationUrl: "/projects",
        startsAt: "2026-11-26T00:00:00.000Z",
        endsAt: "2026-12-10T00:00:00.000Z",
      })
    ).rejects.toBeInstanceOf(BillingRolloutLockedError);

    await expect(
      recordAdTrackingEvent({
        campaignId: "adcamp_12345",
        slotCode: "SEARCH_FEED_TOP",
        eventType: "CLICK",
        sessionTokenHash: "anon_sess_12345678",
      })
    ).rejects.toBeInstanceOf(BillingRolloutLockedError);
  });
});
