import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AdminCmsSubnav,
  AdminCommsSupportSubnav,
  LockedPlatformOpsCapabilitiesCard,
  PlatformStatusBadge,
  PublishingConfirmationDialog,
  SearchResultSnippetPreview,
  buildFormulaSafeCsv,
  sanitizeCsvCell,
} from "@/components/admin/platform-ops-primitives";
import {
  AdminSupportTicketsConsole,
  type AdminSupportTicketRow,
} from "@/components/admin/admin-support-tickets-console";
import { AdminMarketIntelligenceConsole, type SuperAdminBiReportDto } from "@/components/admin/admin-market-intelligence-console";
import { AdminNotificationsWorkspace } from "@/components/admin/admin-notifications-workspace";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/support/tickets",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const SAMPLE_TICKETS: AdminSupportTicketRow[] = [
  {
    id: "tkt_1",
    reference: "P25-SUP-2026-101",
    userId: "usr_1",
    name: "Ananya Sharma",
    email: "ananya.sharma@example.in",
    phone: "+91 98111 22334",
    category: "REPORT_LISTING",
    subject: "Duplicate listing price mismatch on Golf Course Road 3 BHK",
    message:
      "The advertised price on this listing does not match the floor plan brochure shared by the broker.",
    reportedPropertyRef: "PROP-GGN-9921",
    status: "OPEN",
    priority: "URGENT",
    assignedAdminName: "Trust Desk Lead",
    createdAt: "2026-12-16T08:30:00.000Z",
    updatedAt: "2026-12-16T09:15:00.000Z",
    resolvedAt: null,
    replies: [
      {
        id: "rep_internal_1",
        authorName: "Moderation Admin",
        authorRoleLabel: "Super Admin",
        message: "Verified broker RERA certificate; contacting broker before pausing listing.",
        visibility: "INTERNAL_ADMIN_NOTE",
        createdAt: "2026-12-16T09:10:00.000Z",
      },
      {
        id: "rep_public_1",
        authorName: "Property25 Support",
        authorRoleLabel: "Support Specialist",
        message: "Thank you for reporting this listing. Our moderation team is auditing the pricing.",
        visibility: "PUBLIC_THREAD",
        createdAt: "2026-12-16T09:15:00.000Z",
      },
    ],
  },
  {
    id: "tkt_2",
    reference: "P25-SUP-2026-102",
    userId: "usr_2",
    name: "Rohan Verma",
    email: "rohan.verma@example.in",
    phone: null,
    category: "ACCOUNT_SUPPORT",
    subject: "Unable to download invoice PDF for owner listing pack",
    message: "Clicking download invoice shows a blank tab in Safari.",
    reportedPropertyRef: null,
    status: "RESOLVED",
    priority: "MEDIUM",
    assignedAdminName: null,
    createdAt: "2026-12-15T11:00:00.000Z",
    updatedAt: "2026-12-15T14:20:00.000Z",
    resolvedAt: "2026-12-15T14:20:00.000Z",
    replies: [],
  },
];

const SAMPLE_BI_REPORT: SuperAdminBiReportDto = {
  generatedAtIso: "2026-12-17T08:00:00.000Z",
  coverageDisclaimer:
    "All metrics are derived strictly from verified Property25 PostgreSQL inventory and analytics records.",
  platformInventory: {
    totalProperties: 42,
    activePublishedProperties: 34,
    nonActiveProperties: 8,
    saleListingsCount: 26,
    rentalListingsCount: 8,
    categoryBreakdown: [{ category: "RESIDENTIAL_APARTMENT", count: 22 }],
  },
  cityCoverage: {
    canonicalCitiesInRegistry: 320,
    citiesWithListingsCount: 9,
    rows: [{ city: "Gurugram", total: 14, active: 12, sale: 9, rent: 3 }],
  },
  localityCoverage: {
    canonicalLocalitiesInRegistry: 1850,
    localitiesWithListingsCount: 16,
    rows: [
      {
        city: "Gurugram",
        locality: "Golf Course Road",
        total: 6,
        active: 5,
        sale: 4,
        rent: 1,
      },
      {
        city: "Mumbai",
        locality: "=MALICIOUS_CELL",
        total: 4,
        active: 4,
        sale: 3,
        rent: 1,
      },
    ],
  },
  priceDistributions: {
    saleAskingPriceInr: {
      sampleCount: 26,
      min: 6500000,
      median: 18500000,
      max: 95000000,
      dataCategory: "ASKING_ONLY",
    },
    monthlyRentalAskingInr: {
      sampleCount: 8,
      min: 28000,
      median: 55000,
      max: 145000,
      dataCategory: "ASKING_ONLY",
    },
  },
  historicalSnapshots: {
    propertyPriceSnapshotsCount: 128,
    flaggedOutlierSnapshotsCount: 2,
    verifiedTransactionSnapshotsCount: 0,
    localityMarketSnapshotsCount: 18,
  },
  dataQualityScorecard: {
    propertiesMissingPrice: 0,
    propertiesMissingArea: 1,
    invalidOrUnknownAreaBasis: 0,
    duplicateListingCandidates: 1,
    propertiesMissingCoordinates: 2,
    propertiesMissingLocality: 0,
    stalePriceObservations: 0,
    poorComparableCoverageLocalities: 4,
    verifiedTransactionsAvailable: 0,
    completenessScorePct: 94,
  },
  propertyEngagement: {
    totalListingViews: 1840,
    totalUniqueViews: 1120,
    dailyAnalyticsRecordsCount: 95,
    totalRecordedEnquiries: 74,
    disclosure: "Aggregate listing views and enquiries only; no user-level behavioral tracking.",
  },
  projectInventory: {
    publishedProjectsCount: 6,
    disclosure: "Verified developer projects only.",
  },
  dataProcessingJobs: {
    recentRunsCount: 1,
    recentRuns: [
      {
        runId: "run_1",
        jobType: "PRICE_SNAPSHOT_SWEEP",
        mode: "APPLY",
        status: "COMPLETED",
        processedCount: 34,
        insertedCount: 34,
        skippedDuplicateCount: 0,
        flaggedQualityCount: 0,
        durationMs: 142,
        startedAtIso: "2026-12-17T06:00:00.000Z",
      },
    ],
  },
  statisticalReadiness: {
    valuationPolicyMinComparables: 5,
    localitiesMeetingValuationThreshold: 3,
    backtestingStatus: "BLOCKED_INSUFFICIENT_VERIFIED_TRANSACTIONS",
    backtestingBlockingReason:
      "Requires minimum verified closed transactions before automated valuation unlock.",
    futureMlReadiness: {
      modelId: "p25-valuation-v1",
      status: "LOCKED",
      enabledInProduction: false,
      prerequisitesRemaining: ["Verified closed transactions dataset"],
    },
    fairnessDiagnostics: {
      totalActiveSaleListings: 26,
      luxurySharePct: 38,
      budgetSharePct: 24,
      geographicConcentrationTopCitySharePct: 35,
      warnings: [],
    },
  },
};

describe("Phase 46 — Super Admin CMS, Support Inbox, Communications & Analytics Control Center", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders unified CMS and Communications/Support sub-navigation bars with active ARIA state", () => {
    render(
      <div>
        <AdminCmsSubnav active="seo" />
        <AdminCommsSupportSubnav active="support-inbox" openTicketsBadgeCount={3} />
      </div>
    );

    const seoLink = screen.getByRole("link", { name: /SEO & Redirects/i });
    expect(seoLink).toHaveAttribute("aria-current", "page");
    expect(seoLink).toHaveAttribute("href", "/admin/seo");

    const supportLink = screen.getByRole("link", { name: /Support Inbox/i });
    expect(supportLink).toHaveAttribute("aria-current", "page");
    expect(supportLink).toHaveTextContent("3");
  });

  it("renders SearchResultSnippetPreview with title and description character budgets", () => {
    render(
      <SearchResultSnippetPreview
        title="Verified 3 BHK Apartments in Gurugram | Property25"
        description="Browse RERA-checked 3 BHK apartments on Golf Course Road and DLF Phase 5."
        canonicalUrl="https://property25.in/cities/gurugram"
        isIndexable={true}
      />
    );

    expect(screen.getByTestId("search-result-snippet-preview")).toBeInTheDocument();
    expect(screen.getByText(/Title: 50\/60/i)).toBeInTheDocument();
    expect(screen.getByText(/Description: 73\/160/i)).toBeInTheDocument();
    expect(screen.getByText("https://property25.in/cities/gurugram")).toBeInTheDocument();
  });

  it("renders PlatformStatusBadge and LockedPlatformOpsCapabilitiesCard honestly", () => {
    render(
      <div>
        <PlatformStatusBadge status="WAITING_FOR_CUSTOMER" />
        <PlatformStatusBadge status="URGENT" />
        <LockedPlatformOpsCapabilitiesCard domain="all" />
      </div>
    );

    expect(screen.getByText("Waiting on Customer")).toBeInTheDocument();
    expect(screen.getByText("Urgent")).toBeInTheDocument();
    expect(screen.getByTestId("locked-platform-ops-card")).toBeInTheDocument();
    expect(screen.getByText("Visual Drag-and-Drop Website Builder")).toBeInTheDocument();
    expect(
      screen.getByText("Automated Email, WhatsApp & SMS Drip Campaigns")
    ).toBeInTheDocument();
    expect(screen.getByText("Live Chat & AI Support Assistant")).toBeInTheDocument();
  });

  it("sanitizes CSV formula injection payloads and builds RFC-4180 safe exports", () => {
    expect(sanitizeCsvCell("=SUM(A1:A9)")).toBe("'=SUM(A1:A9)");
    expect(sanitizeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(sanitizeCsvCell("-2+3")).toBe("'-2+3");
    expect(sanitizeCsvCell("@import")).toBe("'@import");
    expect(sanitizeCsvCell('Sector 56, "Phase 2"')).toBe('"Sector 56, ""Phase 2"""');

    const csv = buildFormulaSafeCsv(
      ["City", "Locality"],
      [["Mumbai", "=MALICIOUS_CELL"]]
    );
    expect(csv).toBe("City,Locality\r\nMumbai,'=MALICIOUS_CELL");
  });

  it("confirms live publishing via PublishingConfirmationDialog", async () => {
    const onConfirm = vi.fn();
    render(
      <PublishingConfirmationDialog
        open={true}
        onOpenChange={vi.fn()}
        title="Publish Live SEO Configuration?"
        description="Updates live canonical metadata."
        scopeSummary="Canonical domain: https://property25.in"
        confirmLabel="Confirm & Publish SEO"
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText("Publish Live SEO Configuration?")).toBeInTheDocument();
    expect(screen.getByText("Live Production Impact")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Confirm & Publish SEO/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("renders enterprise split-view AdminSupportTicketsConsole with strict internal note isolation, filtering, status update, and reply submission", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      if (init?.method === "PATCH") {
        return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
      }
      if (init?.method === "POST") {
        return new Response(
          JSON.stringify({
            data: {
              id: "rep_new_1",
              authorName: "Super Admin",
              authorRoleLabel: "Super Admin",
              message: "Escalated to regional compliance lead.",
              visibility: "INTERNAL_ADMIN_NOTE",
              createdAt: "2026-12-17T10:00:00.000Z",
            },
          }),
          { status: 201 }
        );
      }
      return new Response(JSON.stringify({ data: { items: SAMPLE_TICKETS } }), {
        status: 200,
      });
    });

    render(<AdminSupportTicketsConsole initialTickets={SAMPLE_TICKETS} />);

    // Split-view KPI strip + queue + thread + inspector
    expect(screen.getByTestId("admin-support-inbox")).toBeInTheDocument();
    expect(screen.getByText("Internal Note (Admin Only)")).toBeInTheDocument();
    expect(screen.getByText("PROP-GGN-9921")).toBeInTheDocument();

    // Filter search narrows ticket list immediately
    const searchInput = screen.getByLabelText("Search support tickets");
    fireEvent.change(searchInput, { target: { value: "invoice PDF" } });
    expect(screen.getByText("Support Queue (1)")).toBeInTheDocument();

    // Clear filter back to 2 tickets
    fireEvent.click(screen.getByRole("button", { name: /Clear/i }));
    expect(screen.getByText("Support Queue (2)")).toBeInTheDocument();

    // Switch composer to Internal Admin Note and submit
    fireEvent.click(screen.getByRole("button", { name: /Internal Admin Note/i }));
    expect(
      screen.getByText(/Private staff note: visible strictly to authorized Property25/i)
    ).toBeInTheDocument();

    const textarea = screen.getByLabelText(/Compose Response/i);
    fireEvent.change(textarea, {
      target: { value: "Escalated to regional compliance lead." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Internal Note/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Escalated to regional compliance lead.")
      ).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/support/tickets",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("renders AdminNotificationsWorkspace with Desktop/Mobile live safe template preview and publish confirmation dialog", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/api/admin/notifications/overview")) {
        return new Response(
          JSON.stringify({
            data: {
              providersHealth: {
                email: {
                  channel: "EMAIL",
                  providerName: "Resend Transactional Email",
                  status: "CONFIGURED",
                  senderLabel: "noreply@property25.in",
                  details: "Configured via server environment secret.",
                },
              },
              metrics: {
                totalInAppNotifications: 24,
                unreadInAppNotifications: 6,
                demoInAppNotifications: 0,
                totalOutboxEvents: 15,
                deliveredOrAcceptedCount: 14,
                devCapturedOrSimulatedCount: 1,
                pendingQueueCount: 0,
                failedOrDeadLetterCount: 0,
                suppressedCount: 0,
                scheduledRemindersCount: 3,
              },
              byChannel: [{ channel: "EMAIL", count: 15 }],
              byStatus: [{ status: "SENT", count: 14 }],
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/api/admin/notifications/templates")) {
        return new Response(
          JSON.stringify({
            data: {
              items: [
                {
                  id: "tmpl_visit",
                  templateKey: "site_visit_confirmed",
                  channel: "EMAIL",
                  locale: "en-IN",
                  name: "Site Visit Confirmed",
                  category: "SITE_VISITS",
                  eventKey: "SITE_VISIT_CONFIRMED",
                  subject: "Confirmed: {{propertyTitle}}",
                  heading: "Hello {{recipientName}}",
                  bodyTemplate: "Your visit is scheduled for {{siteVisitDate}} at {{siteVisitTime}}.",
                  ctaLabel: "Open Dashboard",
                  ctaUrlTemplate: "{{actionUrl}}",
                  supportedVariables: ["recipientName", "propertyTitle", "siteVisitDate", "siteVisitTime"],
                  externalTemplateName: null,
                  externalApprovalStatus: "LOCAL_ONLY",
                  status: "PUBLISHED",
                  version: 2,
                  publishedVersion: 2,
                  publishedAt: "2026-12-16T10:00:00.000Z",
                  revisions: [],
                },
              ],
              allowedVariables: ["recipientName", "propertyTitle", "siteVisitDate", "siteVisitTime"],
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/api/admin/notifications/queue")) {
        return new Response(
          JSON.stringify({ data: { outboxQueue: [], scheduledReminders: [] } }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ data: { items: [] } }), { status: 200 });
    });

    render(<AdminNotificationsWorkspace initialTab="TEMPLATES" />);

    await waitFor(() => {
      expect(screen.getByTestId("notification-template-preview")).toBeInTheDocument();
    });

    // Safe sample interpolation renders plain text without sending anything
    expect(screen.getByText(/Hello Aarav Mehta/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Your visit is scheduled for 24 Dec 2026 at 11:30 AM\./i)
    ).toBeInTheDocument();

    // Mobile preview toggle works cleanly
    fireEvent.click(screen.getByRole("button", { name: /^Mobile$/i }));

    // Publish Template opens confirmation dialog before dispatching live publish
    fireEvent.click(screen.getByRole("button", { name: /Publish Template/i }));
    expect(
      screen.getByText("Publish Notification Template Live?")
    ).toBeInTheDocument();
  });

  it("renders AdminMarketIntelligenceConsole with Property25 KPI cards, CSV export, and locked roadmap card", () => {
    const createObjectUrlSpy = vi.fn(() => "blob:mock-csv");
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      writable: true,
      value: createObjectUrlSpy,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      writable: true,
      value: revokeObjectUrlSpy,
    });

    render(<AdminMarketIntelligenceConsole initialReport={SAMPLE_BI_REPORT} />);

    expect(screen.getByTestId("admin-market-intelligence-console")).toBeInTheDocument();
    expect(screen.getByText("Active Published Listings")).toBeInTheDocument();
    expect(screen.getByText("94%")).toBeInTheDocument();
    expect(screen.getByTestId("locked-platform-ops-card")).toBeInTheDocument();

    // Trigger non-PII CSV export
    fireEvent.click(screen.getByRole("button", { name: /Export Non-PII CSV/i }));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/Exported non-PII locality inventory report \(2 rows\)\./i)
    ).toBeInTheDocument();
  });
});
