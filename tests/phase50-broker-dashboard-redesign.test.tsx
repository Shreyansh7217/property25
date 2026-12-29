import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BrokerRenewalsPanel } from "@/components/broker/broker-renewals-panel";
import { BrokerSiteVisitsWorkspace } from "@/components/broker/broker-site-visits-workspace";
import {
  PropertyExpiryBadge,
  formatListingWords,
  formatPurposeLabel,
} from "@/components/broker/broker-property-primitives";
import { useBrokerRecordSearch } from "@/components/broker/use-broker-record-search";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import {
  buildVisitResponsePayload,
  submitVisitResponse,
  visitActionsFor,
  visitGroup,
} from "@/lib/broker/visit-actions";
import type { BrokerSiteVisitItem } from "@/modules/crm/broker-schedule-service";
import {
  BROKER_MINIMUM_PROPERTIES,
  LISTING_DAYS,
  LISTING_FEES,
} from "@/modules/listing-payments/pricing";

const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

function visit(id: string, status: string, scheduledAt: string): BrokerSiteVisitItem {
  return {
    id,
    leadId: `lead-${id}`,
    contactName: `Buyer ${id}`,
    status,
    scheduledAt,
    requestedWindow: null,
    visitorNotes: null,
    agentNotes: null,
    outcomeNote: null,
    cancellationReason: null,
    assignedToName: null,
    respondedAt: null,
    createdAt: inDays(-3),
    property: null,
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Broker listing offer", () => {
  it("shows the same prices and rules the payment code charges", () => {
    expect(BROKER_OFFER.newPrice).toBe(`₹${LISTING_FEES.BROKER.initial / 100}`);
    expect(BROKER_OFFER.renewalPrice).toBe(`₹${LISTING_FEES.BROKER.renewal / 100}`);
    expect(BROKER_OFFER.days).toBe(LISTING_DAYS);
    expect(BROKER_OFFER.minListings).toBe(BROKER_MINIMUM_PROPERTIES);
  });
});

describe("Site visit rules", () => {
  it("never offers to complete a future request the broker has not answered", () => {
    const { primary, more } = visitActionsFor("REQUESTED", inDays(2));
    expect(primary).toEqual(["CONFIRM", "RESCHEDULE"]);
    expect([...primary, ...more]).not.toContain("COMPLETE");
    expect(visitGroup("REQUESTED")).toBe("AWAITING");
    expect(visitGroup("CONFIRMED")).toBe("BOOKED");
  });

  it("offers nothing on a closed visit", () => {
    expect(visitActionsFor("CANCELLED", inDays(-1))).toEqual({ primary: [], more: [] });
  });

  it("saves each note in the field it belongs to", () => {
    expect(buildVisitResponsePayload("CONFIRM", { note: " See you " })).toEqual({
      action: "CONFIRM",
      agentNotes: "See you",
    });
    expect(buildVisitResponsePayload("DECLINE", { note: "Owner away" })).toEqual({
      action: "DECLINE",
      cancellationReason: "Owner away",
    });
    expect(buildVisitResponsePayload("COMPLETE", { note: "Liked it" })).toEqual({
      action: "COMPLETE",
      outcomeNote: "Liked it",
    });
    expect(buildVisitResponsePayload("CANCEL", { note: "  " })).toEqual({ action: "CANCEL" });
  });

  it("reports a refused update as a failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ message: "Not allowed" }), { status: 403 }))
    );
    await expect(submitVisitResponse("v1", "CONFIRM")).rejects.toThrow("Not allowed");
  });
});

describe("BrokerSiteVisitsWorkspace", () => {
  it("keeps requests apart from confirmed visits", () => {
    render(
      <BrokerSiteVisitsWorkspace
        visits={[visit("one", "REQUESTED", inDays(2)), visit("two", "CONFIRMED", inDays(3))]}
        callbacks={[]}
        isViewerStaff={false}
        isMobileViewport={false}
        busy={false}
        onRespond={vi.fn()}
        onOpenLead={vi.fn()}
        onScheduleCallback={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("tab", { name: /Needs your reply/ }));
    expect(screen.getByText("Buyer one")).toBeInTheDocument();
    expect(screen.queryByText("Buyer two")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Upcoming/ }));
    expect(screen.getByText("Buyer two")).toBeInTheDocument();
    expect(screen.queryByText("Buyer one")).not.toBeInTheDocument();
  });
});

describe("BrokerRenewalsPanel", () => {
  it("links every listing to its own renewal checkout", () => {
    render(
      <BrokerRenewalsPanel
        listings={[
          {
            id: "p1",
            title: "Sea flat",
            referenceCode: "R1",
            status: "ACTIVE",
            expiresAt: inDays(5),
            city: "Mumbai",
            locality: "Worli",
            coverImageUrl: null,
          },
        ]}
      />
    );
    expect(
      screen.getByRole("link", { name: `Renew Sea flat for ${BROKER_OFFER.renewalPrice}` })
    ).toHaveAttribute("href", "/dashboard/broker/listing-checkout?renew=p1");
  });

  it("says so when nothing ends soon", () => {
    render(<BrokerRenewalsPanel listings={[]} />);
    expect(screen.getByText("No listing ends in the next 30 days.")).toBeInTheDocument();
  });
});

describe("Listing wording", () => {
  it("turns codes into words", () => {
    expect(formatPurposeLabel("BUY")).toBe("For sale");
    expect(formatPurposeLabel("RENT")).toBe("For rent");
    expect(formatListingWords("SELF_FUNDED")).toBe("Self funded");
    expect(formatListingWords("Home loan")).toBe("Home loan");
  });

  it("does not call a paused listing live", () => {
    render(<PropertyExpiryBadge propertyId="p" expiresAt={inDays(12.5)} status="PAUSED" showRenewLink={false} />);
    expect(screen.getByText(/not live/)).toBeInTheDocument();
  });
});

function SearchProbe({ query }: { query: string }) {
  const { items, state } = useBrokerRecordSearch(query, true);
  return (
    <ul aria-label={state}>
      {items.map((item) => (
        <li key={item.id}>{item.label}</li>
      ))}
    </ul>
  );
}

describe("useBrokerRecordSearch", () => {
  it("asks the server only after two letters and still shows leads when listings fail", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.includes("/leads")
        ? new Response(
            JSON.stringify({ items: [{ id: "l1", contactName: "Asha", status: "NEW", property: null }] })
          )
        : new Response("{}", { status: 500 })
    );
    vi.stubGlobal("fetch", fetchMock);
    const view = render(<SearchProbe query="a" />);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(fetchMock).not.toHaveBeenCalled();
    view.rerender(<SearchProbe query="as" />);
    await waitFor(() =>
      expect(within(screen.getByRole("list", { name: "ready" })).getByText("Asha")).toBeInTheDocument()
    );
  });
});
