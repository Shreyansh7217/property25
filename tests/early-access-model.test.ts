import { describe, expect, it } from "vitest";
import {
  EarlyAccessCampaignSettings,
  EarlyAccessEvent,
  EarlyAccessLead,
} from "@/modules/accounts/models";

describe("early access MongoDB collection schema", () => {
  it("uses the dedicated collection and unique mobile index for deduplicated leads", () => {
    expect(EarlyAccessLead.collection.name).toBe("early_access_leads");
    expect(EarlyAccessLead.schema.path("consentStatus")).toBeTruthy();
    expect(EarlyAccessLead.schema.path("registeredCampaignIds")).toBeTruthy();
    expect(EarlyAccessLead.schema.path("internalNotes")).toBeTruthy();
    expect(EarlyAccessLead.schema.indexes()).toContainEqual([
      { phone: 1 },
      expect.objectContaining({ unique: true, name: "early_access_leads_phone_unique" }),
    ]);
  });

  it("separates anonymous campaign analytics and runtime settings collections", () => {
    expect(EarlyAccessEvent.collection.name).toBe("early_access_events");
    expect(EarlyAccessEvent.schema.path("sessionHash")).toBeTruthy();
    expect(EarlyAccessEvent.schema.path("phone")).toBeUndefined();
    expect(EarlyAccessCampaignSettings.collection.name).toBe("early_access_campaign_settings");
    expect(EarlyAccessCampaignSettings.schema.path("displayDelayMs")).toBeTruthy();
    expect(EarlyAccessCampaignSettings.schema.path("startsAt")).toBeTruthy();
  });
});
