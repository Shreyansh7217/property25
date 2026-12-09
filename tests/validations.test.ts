import { describe, expect, it } from "vitest";
import {
  formatAreaSqft,
  formatIndianPrice,
  formatPricePerSqft,
} from "@/lib/utils/format";
import {
  buildSearchQueryString,
  parseSearchUrlParams,
  propertySearchFilterSchema,
} from "@/validations/search";
import { createEnquirySchema } from "@/validations/enquiry";
import {
  buildPublicActivePropertyWhere,
  isPubliclyVisibleProperty,
} from "@/modules/properties/service";

describe("Indian Currency Formatting, Search URL Parsing & Publication Rules", () => {
  it("formats Indian Rupee amounts into Crore and Lakh notation accurately", () => {
    expect(formatIndianPrice(18_500_000).compactFormatted).toBe("₹1.85 Cr");
    expect(formatIndianPrice(7_500_000).compactFormatted).toBe("₹75 Lakh");
    expect(formatIndianPrice(0).compactFormatted).toBe("Price on Request");
    expect(formatPricePerSqft(12500)).toBe("₹12,500 / sq.ft.");
    expect(formatAreaSqft(2150)).toBe("2,150 sq.ft.");
  });

  it("builds and parses search URL parameters and omits BHK for plots and commercial intents", () => {
    const buyQuery = buildSearchQueryString({
      intent: "buy",
      city: "Gurugram",
      locality: "Golf Course Road",
      bhk: [2, 3],
      maxPrice: 25_000_000,
    });
    expect(buyQuery).toBe(
      "intent=buy&city=Gurugram&locality=Golf+Course+Road&maxPrice=25000000&bhk=2%2C3"
    );

    // Plots intent must strip BHK even if passed
    const plotsQuery = buildSearchQueryString({
      intent: "plots",
      city: "Bengaluru",
      bhk: [3],
    });
    expect(plotsQuery).toBe("intent=plots&city=Bengaluru");

    const farmhouseQuery = buildSearchQueryString({
      intent: "buy",
      propertyType: "FARMHOUSE",
      minPrice: 5_000_000,
      maxPrice: 25_000_000,
    });
    expect(farmhouseQuery).toBe(
      "intent=buy&propertyType=FARMHOUSE&minPrice=5000000&maxPrice=25000000"
    );
    const parsedFarmhouse = parseSearchUrlParams({
      intent: "buy",
      propertyType: "FARMHOUSE",
      minPrice: "5000000",
      maxPrice: "25000000",
    });
    expect(parsedFarmhouse.filters.propertyTypes).toEqual(["FARMHOUSE"]);
    expect(parsedFarmhouse.filters.minBudget).toBe(5_000_000);
    expect(parsedFarmhouse.filters.maxBudget).toBe(25_000_000);

    // Parse invalid URL parameters safely
    const parsedInvalid = parseSearchUrlParams({
      intent: "unknown_mode",
      minPrice: "50000000",
      maxPrice: "10000000",
      bhk: "invalid,2",
    });
    expect(parsedInvalid.intent).toBe("buy");
    expect(parsedInvalid.isValid).toBe(false);
    expect(parsedInvalid.validationErrors.length).toBeGreaterThan(0);
    expect(parsedInvalid.filters.bedrooms).toEqual([2]);
  });

  it("enforces strict public property publication rules (rejects draft, rejected, deleted, expired, or suspended)", () => {
    const now = new Date("2026-11-09T00:00:00Z");
    const where = buildPublicActivePropertyWhere({}, now);
    expect(where.status).toBe("ACTIVE");
    expect(where.deletedAt).toBeNull();

    expect(
      isPubliclyVisibleProperty(
        { status: "ACTIVE", deletedAt: null, ownerStatus: "ACTIVE" },
        now
      )
    ).toBe(true);
    expect(isPubliclyVisibleProperty({ status: "DRAFT" }, now)).toBe(false);
    expect(isPubliclyVisibleProperty({ status: "REJECTED" }, now)).toBe(false);
    expect(
      isPubliclyVisibleProperty(
        { status: "ACTIVE", deletedAt: new Date("2026-11-01T00:00:00Z") },
        now
      )
    ).toBe(false);
    expect(
      isPubliclyVisibleProperty(
        { status: "ACTIVE", expiresAt: new Date("2026-10-01T00:00:00Z") },
        now
      )
    ).toBe(false);
    expect(
      isPubliclyVisibleProperty(
        { status: "ACTIVE", ownerStatus: "SUSPENDED" },
        now
      )
    ).toBe(false);
  });

  it("validates property search filters and Indian mobile numbers on enquiries", () => {
    const valid = propertySearchFilterSchema.safeParse({
      transactionType: "BUY",
      city: "Bengaluru",
      minBudget: 5_000_000,
      maxBudget: 15_000_000,
      bedrooms: [2, 3],
    });
    expect(valid.success).toBe(true);

    const validEnquiry = createEnquirySchema.safeParse({
      propertyId: "cm80123456789abcdefghijkl",
      guestName: "Aarav Sharma",
      guestEmail: "aarav@example.com",
      guestPhone: "+91 9876543210",
      intent: "SITE_VISIT_REQUEST",
    });
    expect(validEnquiry.success).toBe(true);
  });
});
