import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BUYER_NAV_SECTIONS, resolveBuyerNotificationHref, resolveBuyerPage } from "@/components/buyer/buyer-navigation";
import type { BuyerEnquiryItem } from "@/components/buyer/buyer-enquiries-view";
import { BuyerVisitsView } from "@/components/buyer/buyer-visits-view";
import { SavedSearchesWorkspace } from "@/components/buyer/saved-searches-workspace";
import { claimBrowserHistory } from "@/lib/account/browser-history-owner";
import { enquiryNextStep, filterEnquiries, NO_ENQUIRY_FILTERS } from "@/lib/buyer/enquiry-filter";
import { buildVisitCalendarFile } from "@/lib/buyer/visit-calendar";
import { filterSavedProperties, NO_SAVED_FILTERS } from "@/lib/properties/saved-filter";
import { savedSearchFilters, savedSearchUrl } from "@/lib/search/saved-search-url";
import { isBuyerDashboardPath, resolveAccountDestination } from "@/modules/auth/destination";
import { classifyBuyerVisit, type BuyerVisitDto } from "@/modules/buyer/overview-service";
import type { SavedSearchDto } from "@/modules/search/saved-search-service";
import type { PropertySummary } from "@/types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/buyer",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}));

const DAY = 86_400_000;
const buyer = { roles: ["BUYER"], activeRole: "BUYER", phoneProvided: true };

describe("where a buyer lands", () => {
  it("opens the dashboard only while it is switched on", () => {
    expect(resolveAccountDestination({ ...buyer, buyerDashboard: true })).toBe("/dashboard/buyer");
    expect(resolveAccountDestination({ ...buyer, buyerDashboard: false })).toBe("/properties");
  });
  it("keeps the phone step and the page the buyer came from", () => {
    expect(resolveAccountDestination({ ...buyer, phoneProvided: false, buyerDashboard: true })).toBe(
      "/complete-profile?next=%2Fdashboard%2Fbuyer"
    );
    expect(resolveAccountDestination({ ...buyer, buyerDashboard: true }, "/dashboard/buyer/visits?visit=abc123")).toBe(
      "/dashboard/buyer/visits?visit=abc123"
    );
  });
  it("never sends a buyer to a lister or admin page", () => {
    for (const path of ["/dashboard/owner", "/dashboard/broker/leads", "/admin", "/dashboard/buyers"]) {
      expect(resolveAccountDestination({ ...buyer, buyerDashboard: true }, path)).toBe("/dashboard/buyer");
    }
    expect(isBuyerDashboardPath("/dashboard/billing")).toBe(false);
    expect(isBuyerDashboardPath("/dashboard/settings/notifications")).toBe(true);
  });
  it("leaves other roles where they were", () => {
    expect(resolveAccountDestination({ roles: ["BUYER", "OWNER"], accountType: "OWNER", activeRole: "OWNER", buyerDashboard: true })).toBe("/dashboard/owner");
    expect(resolveAccountDestination({ roles: ["SUPER_ADMIN"], activeRole: "BUYER", buyerDashboard: true })).toBe("/admin");
  });
});

describe("navigation", () => {
  it("lists every page once and marks the most exact one", () => {
    const hrefs = BUYER_NAV_SECTIONS.flatMap((section) => section.items.map((item) => item.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(resolveBuyerPage("/dashboard/settings/notifications").id).toBe("preferences");
    expect(resolveBuyerPage("/dashboard/settings").id).toBe("settings");
    expect(resolveBuyerPage("/dashboard/buyer/visits").title).toBe("Site Visits");
  });
  it("opens the exact record behind a notification", () => {
    const actionUrl = "/dashboard/buyer/enquiries";
    expect(resolveBuyerNotificationHref({ actionUrl, metadata: { enquiryId: "enq_1234" } })).toBe(`${actionUrl}?enquiry=enq_1234`);
    expect(resolveBuyerNotificationHref({ actionUrl, metadata: { enquiryId: "enq_1234", siteVisitId: "visit_12" } })).toBe(
      "/dashboard/buyer/visits?visit=visit_12"
    );
    expect(resolveBuyerNotificationHref({ actionUrl, metadata: { enquiryId: "x&y=<script>" } })).toBe(actionUrl);
  });
  it("gives no link for another workspace or another site", () => {
    for (const actionUrl of ["/dashboard/owner/enquiries", "/admin/users", "//evil.example", "https://evil.example"]) {
      expect(resolveBuyerNotificationHref({ actionUrl, metadata: null } as never)).toBeNull();
    }
  });
});

describe("browser history on a shared computer", () => {
  beforeEach(() => window.localStorage.clear());
  it("keeps a visitor's history when they first sign in, and clears it for the next account", () => {
    window.localStorage.setItem("property25_recently_viewed", '["flat-one"]');
    expect(claimBrowserHistory("account-a")).toBe(false);
    expect(window.localStorage.getItem("property25_recently_viewed")).toBe('["flat-one"]');
    expect(claimBrowserHistory("account-a")).toBe(false);
    expect(claimBrowserHistory("account-b")).toBe(true);
    expect(window.localStorage.getItem("property25_recently_viewed")).toBeNull();
  });
});

const property = (over: Partial<PropertySummary>) =>
  ({ id: "p", title: "Flat", transactionType: "SALE", price: 5_000_000, bedrooms: 2, category: "RESIDENTIAL", location: { city: "Pune", locality: "Baner" }, ...over }) as PropertySummary;

describe("saved property filters", () => {
  it("combines filters and leaves out unknown prices once a budget is set", () => {
    const items = [
      property({ id: "a" }),
      property({ id: "b", price: 9_000_000 }),
      property({ id: "c", price: null as never }),
      property({ id: "d", location: { city: "Pune", locality: "Wakad" } as never }),
    ];
    const ids = (filters: object) => filterSavedProperties(items, { ...NO_SAVED_FILTERS, ...filters }).map((item) => item.id);
    expect(ids({})).toHaveLength(4);
    expect(ids({ maxPrice: "6000000", locality: "Baner" })).toEqual(["a"]);
    expect(ids({ query: "wakad 2 bhk" })).toEqual(["d"]);
  });
});

const enquiry = (over: object) =>
  ({ id: "e", intent: "BUY_ENQUIRY", createdAt: "2026-01-10T00:00:00.000Z", respondedAt: null, siteVisits: [], property: { title: "Villa", city: "Pune" }, message: "", ...over }) as unknown as BuyerEnquiryItem;

describe("enquiry filters and next step", () => {
  const now = Date.parse("2026-01-12T00:00:00.000Z");
  it("filters by date, answer and text", () => {
    const items = [enquiry({ id: "new" }), enquiry({ id: "old", createdAt: "2025-01-01T00:00:00.000Z", respondedAt: "2025-01-02" })];
    const ids = (filters: object) => filterEnquiries(items, { ...NO_ENQUIRY_FILTERS, ...filters }, now).map((item) => item.id);
    expect(ids({ days: "7" })).toEqual(["new"]);
    expect(ids({ status: "responded" })).toEqual(["old"]);
    expect(ids({ sort: "oldest" })).toEqual(["old", "new"]);
    expect(ids({ query: "no such place" })).toEqual([]);
  });
  it("never calls an unanswered request confirmed", () => {
    const visit = (status: string) => enquiry({ intent: "SITE_VISIT_REQUEST", siteVisits: [{ status, scheduledAt: new Date(now + DAY).toISOString() }] });
    expect(enquiryNextStep(visit("REQUESTED"), now)).toMatch(/waiting/i);
    expect(enquiryNextStep(visit("CONFIRMED"), now)).toMatch(/is confirmed/i);
    expect(enquiryNextStep(enquiry({ intent: "CALLBACK_REQUEST" }), now)).toMatch(/not a booked call/i);
  });
});

const visit = (over: Partial<BuyerVisitDto> = {}): BuyerVisitDto => ({
  id: "visit_1", enquiryId: "enq_1", scheduledAt: new Date(Date.now() + 3 * DAY).toISOString(), scheduledEndAt: null,
  requestedWindow: null, status: "REQUESTED", group: "pending", canCancel: true, cancellationReason: null, notes: null,
  requestedAt: new Date().toISOString(), title: "Lake View, Villa", place: "Baner, Pune", href: "/property/lake", coverImageUrl: null,
  advertiserName: null, ...over,
});

describe("site visits", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  it("sorts visits by what is really agreed", () => {
    const now = new Date();
    const later = new Date(now.getTime() + DAY);
    expect(classifyBuyerVisit("CONFIRMED", later, now)).toBe("upcoming");
    expect(classifyBuyerVisit("REQUESTED", later, now)).toBe("pending");
    expect(classifyBuyerVisit("RESCHEDULED", later, now)).toBe("pending");
    expect(classifyBuyerVisit("CANCELLED", later, now)).toBe("past");
    expect(classifyBuyerVisit("CONFIRMED", new Date(now.getTime() - DAY), now)).toBe("past");
  });
  it("makes a calendar file for a confirmed visit only", () => {
    expect(buildVisitCalendarFile(visit())).toBeNull();
    const file = buildVisitCalendarFile(visit({ status: "CONFIRMED", scheduledAt: "2026-03-01T05:30:00.000Z" }))!;
    expect(file).toContain("DTSTART:20260301T053000Z");
    expect(file).toContain("SUMMARY:Site visit: Lake View\\, Villa");
    expect(file).not.toContain("DTEND");
  });
  it("shows a request as unconfirmed, with no calendar button", () => {
    render(<BuyerVisitsView initialVisits={[visit()]} />);
    expect(screen.getByText(/not an appointment yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /add to calendar/i })).toBeNull();
  });
  it("says so when a linked visit is not in this account", () => {
    render(<BuyerVisitsView initialVisits={[visit()]} focusVisitId="someone-elses" />);
    expect(screen.getByText(/not in your account/i)).toBeInTheDocument();
  });
  it("keeps the visit when cancelling fails, and moves it when it works", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: false, json: async () => ({ message: "Try later" }) }).mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);
    render(<BuyerVisitsView initialVisits={[visit()]} />);
    fireEvent.click(screen.getByRole("button", { name: "Withdraw request" }));
    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "Plans changed" } });
    const submit = () => fireEvent.click(screen.getAllByRole("button", { name: "Withdraw request" }).at(-1)!);
    submit();
    expect(await screen.findByText("Try later")).toBeInTheDocument();
    submit();
    expect(await screen.findByText(/is cancelled/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Past & cancelled \(1\)/ })).toBeInTheDocument();
  });
});

const search: SavedSearchDto = {
  id: "s1", name: "Pune flats", purposeCode: "BUY", transactionType: "SALE", serializedQuery: "/properties?purpose=buy&city=pune&furnishing=UNFURNISHED",
  filters: { purpose: "buy", city: "pune", bhk: [2], minArea: 500 }, alertFrequency: "DAILY",
  createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
} as unknown as SavedSearchDto;

describe("saved searches", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  it("turns an early record without a path into a working search", () => {
    const url = savedSearchUrl("purpose=buy&category=residential&city=gurugram&bedrooms=3");
    expect(url).toBe("/properties?purpose=buy&category=residential&city=gurugram&bhk=3");
    expect(savedSearchFilters(url)).toMatchObject({ city: "gurugram", bhk: [3] });
    expect(savedSearchUrl("/properties?city=pune")).toBe("/properties?city=pune");
    expect(savedSearchUrl("https://evil.example/?a=b", { city: "pune" })).toBe("/properties?city=pune");
  });
  it("edits the main filters and sends the others back unchanged", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => search });
    vi.stubGlobal("fetch", fetchMock);
    render(<SavedSearchesWorkspace initialItems={[search]} cities={[{ slug: "pune", name: "Pune" }]} />);
    fireEvent.click(screen.getByRole("button", { name: /edit filters of pune flats/i }));
    expect(screen.getByText(/1 more filter stays/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/lowest budget/i), { target: { value: "900" } });
    fireEvent.change(screen.getByLabelText(/highest budget/i), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Save filters" }));
    expect(screen.getByText(/must not be below/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/highest budget/i), { target: { value: "9000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save filters" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({
      filters: { purpose: "buy", city: "pune", bhk: [2], minArea: 500, minPrice: 900, maxPrice: 9_000_000 },
    });
  });
  it("puts the alert setting back when it could not be saved", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ message: "Not saved" }) }));
    render(<SavedSearchesWorkspace mode="alerts" initialItems={[search]} cities={[]} />);
    const select = screen.getByLabelText("Alerts for Pune flats") as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "OFF" } });
    expect(await screen.findByText("Not saved")).toBeInTheDocument();
    expect(select.value).toBe("DAILY");
  });
});
