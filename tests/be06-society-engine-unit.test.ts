import { describe, expect, it } from "vitest";
import {
  buildCanonicalSocietySlug,
  detectSocietyDuplicates,
  matchPropertyToSocieties,
  normalizeSocietyMatchName,
  societyCreateSchema,
  societyUpdateSchema,
  validateSocietyForPublication,
} from "@/lib/societies/domain-validation";

describe("BE-06 Phase 46 — Housing Society Domain Validation, Duplicates & Non-Destructive Matching", () => {
  const validPayload = {
    name: "Singhania Horizon Greens",
    alternateNames: ["Horizon Greens CHS", "SHG Whitefield"],
    communityType: "RESIDENTIAL_APARTMENT_SOCIETY" as const,
    legalRegistrationClaimStatus: "NOT_VERIFIED" as const,
    description:
      "Established residential apartment community along Whitefield Main Road with internal landscaped courts and visitor parking.",
    stateName: "Karnataka",
    cityName: "Bengaluru",
    localityName: "Whitefield",
    pincode: "560066",
    publicAddressContext: "Whitefield Main Road, Bengaluru",
    latitude: 12.9698,
    longitude: 77.7499,
    buildingsCount: 6,
    coverImageUrl: "/images/sample-society.jpg",
    amenities: [
      {
        code: "POWER_BACKUP",
        label: "100% Common Area Power Backup",
        category: "UTILITIES",
        status: "OPERATIONAL" as const,
        sourceAttribution: "Verified site documentation",
        approvedForPublic: true,
      },
    ],
    sourceName: "Internal Community Verification Desk",
  };

  it("1. accepts a valid housing society creation payload", () => {
    const parsed = societyCreateSchema.parse(validPayload);
    expect(parsed.name).toBe("Singhania Horizon Greens");
    expect(parsed.pincode).toBe("560066");
  });

  it("2. rejects missing or overly short society names", () => {
    expect(() =>
      societyCreateSchema.parse({ ...validPayload, name: "AB" })
    ).toThrow(/at least 3 characters/i);
  });

  it("3. rejects invalid Indian 6-digit PIN codes", () => {
    expect(() =>
      societyCreateSchema.parse({ ...validPayload, pincode: "056006" })
    ).toThrow(/6-digit Indian postal code/i);
    expect(() =>
      societyCreateSchema.parse({ ...validPayload, pincode: "5600" })
    ).toThrow(/6-digit Indian postal code/i);
  });

  it("4. rejects unpaired coordinates and [0, 0] null-island coordinates", () => {
    expect(() =>
      societyCreateSchema.parse({ ...validPayload, latitude: 12.97, longitude: null })
    ).toThrow(/provided together/i);
    expect(() =>
      societyCreateSchema.parse({ ...validPayload, latitude: 0, longitude: 0 })
    ).toThrow(/cannot be \[0, 0\]/i);
  });

  it("5. rejects unsafe HTML / XSS markup in society fields", () => {
    expect(() =>
      societyCreateSchema.parse({
        ...validPayload,
        name: "<script>alert(1)</script> Greens",
      })
    ).toThrow(/unsafe markup/i);
  });

  it("6. rejects private resident phone numbers or emails in publicAddressContext", () => {
    expect(() =>
      societyCreateSchema.parse({
        ...validPayload,
        publicAddressContext: "Gate 2, call 9876543210 for secretary",
      })
    ).toThrow(/personal phone numbers or emails/i);
    expect(() =>
      societyCreateSchema.parse({
        ...validPayload,
        publicAddressContext: "Contact secretary@example.com for access",
      })
    ).toThrow(/personal phone numbers or emails/i);
  });

  it("7. requires sourceReference when legalRegistrationClaimStatus is DOCUMENTED_BY_SOURCE", () => {
    expect(() =>
      societyCreateSchema.parse({
        ...validPayload,
        legalRegistrationClaimStatus: "DOCUMENTED_BY_SOURCE",
        sourceReference: null,
      })
    ).toThrow(/official source reference/i);

    const ok = societyCreateSchema.parse({
      ...validPayload,
      legalRegistrationClaimStatus: "DOCUMENTED_BY_SOURCE",
      sourceReference: "Registrar of Co-op Societies Doc #KA-2024-8821",
    });
    expect(ok.legalRegistrationClaimStatus).toBe("DOCUMENTED_BY_SOURCE");
  });

  it("8. rejects untrusted media URLs while allowing approved HTTPS and internal media paths", () => {
    expect(() =>
      societyCreateSchema.parse({
        ...validPayload,
        coverImageUrl: "javascript:alert(1)",
      })
    ).toThrow(/approved HTTPS or internal media/i);
    expect(() =>
      societyCreateSchema.parse({
        ...validPayload,
        coverImageUrl: "http://insecure.example.com/photo.jpg",
      })
    ).toThrow(/approved HTTPS or internal media/i);

    const httpsOk = societyCreateSchema.parse({
      ...validPayload,
      coverImageUrl: "https://res.cloudinary.com/lsf/image/upload/v1/society.webp",
    });
    expect(httpsOk.coverImageUrl).toContain("https://");
  });

  it("9. builds deterministic canonical slugs without duplicating locality or city", () => {
    expect(
      buildCanonicalSocietySlug("Oceanic Crest", "Worli", "Mumbai")
    ).toBe("oceanic-crest-worli-mumbai");
    expect(
      buildCanonicalSocietySlug("Elmwood Court Indiranagar", "Indiranagar", "Bengaluru")
    ).toBe("elmwood-court-indiranagar-bengaluru");
  });

  it("10. blocks exact global slug collisions", () => {
    const res = detectSocietyDuplicates(
      {
        name: "Another Name",
        slug: "oceanic-crest-worli-mumbai",
        citySlug: "mumbai",
        localitySlug: "worli",
      },
      [
        {
          id: "soc_1",
          name: "Oceanic Crest",
          slug: "oceanic-crest-worli-mumbai",
          cityName: "Mumbai",
          citySlug: "mumbai",
          localityName: "Worli",
          localitySlug: "worli",
        },
      ]
    );
    expect(res.exactConflict?.id).toBe("soc_1");
  });

  it("11. blocks exact same society name within the same city and locality", () => {
    const res = detectSocietyDuplicates(
      {
        name: "Oceanic Crest",
        slug: "oceanic-crest-worli-alt",
        citySlug: "mumbai",
        localitySlug: "worli",
      },
      [
        {
          id: "soc_1",
          name: "Oceanic Crest",
          slug: "oceanic-crest-worli-mumbai",
          cityName: "Mumbai",
          citySlug: "mumbai",
          localityName: "Worli",
          localitySlug: "worli",
        },
      ]
    );
    expect(res.exactConflict?.id).toBe("soc_1");
  });

  it("12. allows identical society names in DIFFERENT cities with distinct canonical slugs", () => {
    const res = detectSocietyDuplicates(
      {
        name: "Palm Meadows",
        slug: "palm-meadows-baner-pune",
        citySlug: "pune",
        localitySlug: "baner",
      },
      [
        {
          id: "soc_blr",
          name: "Palm Meadows",
          slug: "palm-meadows-whitefield-bengaluru",
          cityName: "Bengaluru",
          citySlug: "bengaluru",
          localityName: "Whitefield",
          localitySlug: "whitefield",
        },
      ]
    );
    expect(res.exactConflict).toBeNull();
    expect(res.similarCandidates).toHaveLength(0);
  });

  it("13. flags alias overlaps and similar normalized names in the same city for manual review", () => {
    const res = detectSocietyDuplicates(
      {
        name: "Horizon Greens CHS",
        slug: "horizon-greens-chs-whitefield-bengaluru",
        citySlug: "bengaluru",
        localitySlug: "whitefield",
      },
      [
        {
          id: "soc_hg",
          name: "Singhania Horizon Greens",
          slug: "singhania-horizon-greens-whitefield-bengaluru",
          cityName: "Bengaluru",
          citySlug: "bengaluru",
          localityName: "Whitefield",
          localitySlug: "whitefield",
          alternateNames: ["Horizon Greens CHS"],
        },
      ]
    );
    expect(res.exactConflict).toBeNull();
    expect(res.similarCandidates).toHaveLength(1);
    expect(res.similarCandidates[0]?.id).toBe("soc_hg");
  });

  it("14. matches property to society as CONFIRMED_MATCH on exact name + same locality", () => {
    const match = matchPropertyToSocieties(
      {
        societyName: "Singhania Horizon Greens",
        city: "Bengaluru",
        locality: "Whitefield",
        projectId: "proj_1",
      },
      [
        {
          id: "soc_hg",
          name: "Singhania Horizon Greens",
          alternateNames: ["SHG"],
          cityName: "Bengaluru",
          localityName: "Whitefield",
          projectId: "proj_1",
        },
      ]
    );
    expect(match.state).toBe("CONFIRMED_MATCH");
    expect(match.matchedSocietyId).toBe("soc_hg");
    expect(match.requiresManualReview).toBe(false);
  });

  it("15. resolves CONFIRMED_MATCH via approved society alias in the same locality", () => {
    const match = matchPropertyToSocieties(
      {
        societyName: "Horizon Greens CHS",
        city: "Bengaluru",
        locality: "Whitefield",
      },
      [
        {
          id: "soc_hg",
          name: "Singhania Horizon Greens",
          alternateNames: ["Horizon Greens CHS"],
          cityName: "Bengaluru",
          localityName: "Whitefield",
          projectId: null,
        },
      ]
    );
    expect(match.state).toBe("CONFIRMED_MATCH");
    expect(match.matchedSocietyId).toBe("soc_hg");
    expect(match.signals.some((s) => s.includes("alias"))).toBe(true);
  });

  it("16. returns PROBABLE_MATCH requiring manual review for phase/suffix variants", () => {
    expect(normalizeSocietyMatchName("Singhania Horizon Greens Phase 2")).toBe(
      "singhania horizon greens"
    );
    const match = matchPropertyToSocieties(
      {
        societyName: "Singhania Horizon Greens Phase 2",
        city: "Bengaluru",
        locality: "Whitefield",
        projectId: "proj_1",
      },
      [
        {
          id: "soc_hg",
          name: "Singhania Horizon Greens",
          alternateNames: [],
          cityName: "Bengaluru",
          localityName: "Whitefield",
          projectId: "proj_1",
        },
      ]
    );
    expect(match.state).toBe("PROBABLE_MATCH");
    expect(match.requiresManualReview).toBe(true);
    expect(match.matchedSocietyId).toBe("soc_hg");
  });

  it("17. returns AMBIGUOUS and never guesses when multiple candidate societies match", () => {
    const match = matchPropertyToSocieties(
      {
        societyName: "Horizon Greens Apartments",
        city: "Bengaluru",
        locality: "Whitefield",
      },
      [
        {
          id: "soc_a",
          name: "Horizon Greens Residency",
          alternateNames: [],
          cityName: "Bengaluru",
          localityName: "Whitefield",
          projectId: null,
        },
        {
          id: "soc_b",
          name: "Horizon Greens Enclave",
          alternateNames: [],
          cityName: "Bengaluru",
          localityName: "Whitefield",
          projectId: null,
        },
      ]
    );
    expect(match.state).toBe("AMBIGUOUS");
    expect(match.matchedSocietyId).toBeNull();
    expect(match.candidateIds).toEqual(["soc_a", "soc_b"]);
    expect(match.requiresManualReview).toBe(true);
  });

  it("18. returns NO_MATCH cleanly for standalone properties without societyName", () => {
    const prop = {
      societyName: null,
      city: "Delhi",
      locality: "Greater Kailash",
    };
    const match = matchPropertyToSocieties(prop, []);
    expect(match.state).toBe("NO_MATCH");
    expect(match.requiresManualReview).toBe(false);
  });

  it("19. blocks publication of thin descriptions or descriptions containing resident PII", () => {
    const thin = validateSocietyForPublication({
      name: "Oceanic Crest",
      slug: "oceanic-crest-worli-mumbai",
      description: "Too short",
      cityName: "Mumbai",
      localityName: "Worli",
      communityType: "RESIDENTIAL_APARTMENT_SOCIETY",
      amenities: [],
    });
    expect(thin.eligible).toBe(false);
    expect(thin.errors.some((e) => e.includes("25 characters"))).toBe(true);

    const withPii = validateSocietyForPublication({
      name: "Oceanic Crest",
      slug: "oceanic-crest-worli-mumbai",
      description:
        "Established residential tower in Worli; email committee@oceanic.in for flat transfer forms.",
      cityName: "Mumbai",
      localityName: "Worli",
      communityType: "RESIDENTIAL_APARTMENT_SOCIETY",
      amenities: [],
    });
    expect(withPii.eligible).toBe(false);
    expect(withPii.errors.some((e) => e.includes("emails or phone numbers"))).toBe(true);
  });

  it("20. warns on PROPOSED public amenities and enforces expectedVersion for optimistic concurrency", () => {
    const pubCheck = validateSocietyForPublication({
      name: "Oceanic Crest",
      slug: "oceanic-crest-worli-mumbai",
      description:
        "Sea-facing residential apartment society in Worli with verified security and structured basement parking.",
      cityName: "Mumbai",
      localityName: "Worli",
      communityType: "RESIDENTIAL_APARTMENT_SOCIETY",
      amenities: [
        {
          code: "EV_CHARGING",
          label: "Shared EV Charging Bays",
          category: "UTILITIES",
          status: "PROPOSED",
          sourceAttribution: "AGM minutes",
          approvedForPublic: true,
        },
      ],
      sourceName: null,
    });
    expect(pubCheck.eligible).toBe(true);
    expect(pubCheck.warnings.some((w) => w.includes("PROPOSED"))).toBe(true);
    expect(pubCheck.warnings.some((w) => w.includes("source attribution"))).toBe(true);

    expect(() =>
      societyUpdateSchema.parse({ name: "Updated Name" })
    ).toThrow(/expectedVersion/i);
    const validUpdate = societyUpdateSchema.parse({
      expectedVersion: 2,
      name: "Updated Name",
    });
    expect(validUpdate.expectedVersion).toBe(2);
  });
});
