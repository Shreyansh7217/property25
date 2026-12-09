import { describe, it, expect } from "vitest";
import {
  resolveAccountDestination,
  listingAccountConflict,
} from "@/modules/auth/destination";
import { publicListingRegistrationSchema } from "@/validations/auth";
import { verifiedPhoneSchema } from "@/modules/accounts/phone";
describe("unified account destinations", () => {
  it.each([
    [
      { roles: ["BUYER", "BROKER"], accountType: "BROKER" },
      "/dashboard/broker",
    ],
    [
      {
        roles: ["BUYER"],
        accountType: "BROKER",
        verificationStatus: "PENDING_REVIEW",
      },
      "/broker/status",
    ],
    [
      {
        roles: ["BUYER"],
        accountType: "BROKER",
        verificationStatus: "REJECTED",
      },
      "/broker/status",
    ],
    [
      {
        roles: ["BUYER"],
        accountType: "BROKER",
        verificationStatus: "NOT_SUBMITTED",
      },
      "/broker/onboarding",
    ],
    [{ roles: ["BUYER", "OWNER"], accountType: "OWNER" }, "/dashboard/owner"],
    [{ roles: ["BUYER"] }, "/complete-profile?next=%2Fproperties"],
    [{ roles: ["BUYER"], phoneVerified:true }, "/properties"],
    [{ roles: ["BUYER"], phoneProvided:true, phoneVerified:false }, "/properties"],
    [{ roles:["BUYER","BROKER"], activeRole:"BUYER", phoneProvided:true, phoneVerified:false }, "/properties"],
    [{ roles: ["BUYER", "OWNER", "BROKER"] }, "/account/access-review"],
    [{ roles: ["SUPER_ADMIN", "OWNER", "BROKER"] }, "/admin"],
    [{ roles: ["BUYER"], suspended: true }, "/account/restricted"],
  ] as const)("routes %j to %s", (state, path) =>
    expect(resolveAccountDestination(state)).toBe(path),
  );
  it("preserves property intent through phone verification, rejects outside redirects", () => {
    expect(
      resolveAccountDestination({ roles: ["BUYER"] }, "/property/test-home"),
    ).toBe("/complete-profile?next=%2Fproperty%2Ftest-home");
    expect(
      resolveAccountDestination(
        { roles: ["BUYER"], phoneVerified: true },
        "/property/test-home",
      ),
    ).toBe("/property/test-home");
    expect(
      resolveAccountDestination({ roles: ["OWNER"] }, "//evil.example"),
    ).toBe("/dashboard/owner");
  });
  it("detects legacy mixed roles without deleting them", () => {
    expect(listingAccountConflict(["OWNER", "BROKER"])).toBe(true);
    expect(listingAccountConflict(["BUYER", "OWNER"])).toBe(false);
  });
});
describe("public account and phone boundaries", () => {
  const base = {
    fullName: "Test User",
    email: "test@example.test",
    phone: "9876543210",
    password: "valid-long-password-123",
    confirmPassword: "valid-long-password-123",
    termsAccepted: true,
  };
  it.each(["BUYER", "TENANT", "BUILDER"])(
    "rejects implicit or unsupported public %s registration",
    (accountType) =>
      expect(
        publicListingRegistrationSchema.safeParse({ ...base, accountType })
          .success,
      ).toBe(false),
  );
  it.each(["BROKER", "OWNER"])(
    "accepts public %s listing registration",
    (accountType) =>
      expect(
        publicListingRegistrationSchema.safeParse({
          ...base,
          accountType,
          brokerCity: "Delhi",
        }).success,
      ).toBe(true),
  );
  it("allows an explicitly selected Viewer but rejects Viewer/Lister mismatches",()=>{
    expect(publicListingRegistrationSchema.safeParse({...base,accountType:"BUYER",accountIntent:"VIEWER"}).success).toBe(true);
    expect(publicListingRegistrationSchema.safeParse({...base,accountType:"BUYER",accountIntent:"LISTER"}).success).toBe(false);
    expect(publicListingRegistrationSchema.safeParse({...base,accountType:"OWNER",accountIntent:"VIEWER"}).success).toBe(false);
  });
  it("requires an explicit type and validates international phone numbers", () => {
    expect(publicListingRegistrationSchema.safeParse(base).success).toBe(false);
    expect(verifiedPhoneSchema.parse("9876543210")).toBe("+919876543210");
    expect(verifiedPhoneSchema.safeParse("invalid").success).toBe(false);
  });
});
