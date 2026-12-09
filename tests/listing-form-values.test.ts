import { describe, it, expect } from "vitest";
import { propertyPostingMutationSchema } from "@/validations/property-posting";
import { hydrateListingFieldValues } from "@/lib/property/listing-field-values";
describe("shared listing form field resolution", () => {
  it("converts core areas and bedroom counts to taxonomy values", () => {
    expect(
      hydrateListingFieldValues({ carpetAreaSqft: 1250, bedrooms: 3 }, [
        { key: "carpet_area", dataType: "AREA" },
        { key: "bhk_config", dataType: "ENUM" },
      ]),
    ).toEqual({
      carpet_area: { value: 1250, unit: "SQFT" },
      bhk_config: "3_BHK",
    });
  });
  it("uses edited core values instead of stale draft attributes", () => {
    expect(
      hydrateListingFieldValues(
        { bedrooms: 4, furnishingStatus: "FULLY_FURNISHED" },
        [
          { key: "bedrooms", dataType: "NUMBER" },
          { key: "furnishing_status", dataType: "ENUM" },
        ],
        { bedrooms: 2, furnishing_status: "UNFURNISHED", custom: "retained" },
      ),
    ).toEqual({
      bedrooms: 4,
      furnishing_status: "FULLY_FURNISHED",
      custom: "retained",
    });
  });
  it("resolves rent pricing and retains custom inputs", () => {
    expect(
      hydrateListingFieldValues(
        { listingPurposeCode: "RENT", price: 25000 },
        [
          { key: "monthly_rent", dataType: "NUMBER" },
          { key: "sale_price", dataType: "NUMBER" },
        ],
        { custom: 12 },
      ),
    ).toEqual({ monthly_rent: 25000, custom: 12 });
  });
});


describe("posting record IDs", () => {
  const payload = {mode:"DRAFT", listingPurposeCode:"BUY", cityId:"cm000000000000000000cty", customLocalityName:"Test area", categoryDefinitionId:"5113401d-3869-4fb3-a086-6319ad5c7482", propertyTypeDefinitionId:"8f1bc861-4ab5-49c0-9196-880c58f983df"};
  it("accepts UUID taxonomy IDs alongside legacy CUID locations", () => {
    expect(propertyPostingMutationSchema.safeParse(payload).success).toBe(true);
  });
  it("rejects malformed taxonomy IDs", () => {
    expect(propertyPostingMutationSchema.safeParse({...payload, propertyTypeDefinitionId:"bad-id"}).success).toBe(false);
  });
  it("maps zero bedrooms to the 1 RK / Studio option", () => {
    expect(hydrateListingFieldValues({bedrooms:0},[{key:"bhk_config",dataType:"ENUM"}])).toEqual({bhk_config:"1_RK"});
  });
});
