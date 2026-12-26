import { describe, expect, it } from "vitest";
import {
  defaultBrokerVerification,
  isReviewedVerification,
} from "@/modules/auth/broker-access";

describe("public verified badge for brokers", () => {
  it("ignores access that was approved automatically", () => {
    expect(isReviewedVerification(defaultBrokerVerification())).toBe(false);
  });

  it("accepts a reviewed record and rejects a pending one", () => {
    expect(isReviewedVerification({ status: "VERIFIED", decisionReason: "Licence checked" })).toBe(true);
    expect(isReviewedVerification({ status: "VERIFIED", decisionReason: null })).toBe(true);
    expect(isReviewedVerification({ status: "PENDING_REVIEW" })).toBe(false);
  });
});
