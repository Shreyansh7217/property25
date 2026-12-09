import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  buildAuthorizedPropertyCsv,
  escapeCsvCellSafe,
  validatePropertyForPublication,
} from "@/lib/admin/bulk-property-helpers";
import { AdminCommandCenter } from "@/components/admin/admin-command-center";
import { AdminPropertiesConsole } from "@/components/admin/admin-properties-console";
import {
  AdminCrmWorkspace,
  type AdminCrmOverviewPayload,
} from "@/components/admin/admin-crm-workspace";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/admin/properties",
}));

vi.mock("@/components/admin/admin-shell", () => ({
  AdminShell: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div data-testid="mock-admin-shell">
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

beforeEach(() => {
  mockPush.mockReset();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("UI-17: Bulk property publication validation & CSV formula safety", () => {
  it("validates complete property listings as publish-eligible and rejects incomplete drafts", () => {
    const valid = validatePropertyForPublication({
      id: "prop-1",
      title: "4 BHK Contemporary Garden Villa in Whitefield",
      description:
        "Corner east-facing 4 BHK villa with private garden, RERA registered society, and clubhouse access.",
      price: 24500000,
      category: "RESIDENTIAL",
      propertyType: "VILLA",
      status: "DRAFT",
      location: { city: "Bengaluru", locality: "Whitefield" },
      mediaCount: 4,
    });
    expect(valid.eligible).toBe(true);
    expect(valid.reasons).toHaveLength(0);

    const incomplete = validatePropertyForPublication({
      id: "prop-2",
      title: "Test",
      description: "Short",
      price: 0,
      category: "RESIDENTIAL",
      propertyType: "APARTMENT",
      status: "DRAFT",
      location: { city: "Bengaluru", locality: "" },
      mediaCount: 0,
    });
    expect(incomplete.eligible).toBe(false);
    expect(incomplete.reasons.length).toBeGreaterThanOrEqual(4);
    expect(incomplete.reasons.join(" ")).toContain("Title");
    expect(incomplete.reasons.join(" ")).toContain("Description");
    expect(incomplete.reasons.join(" ")).toMatch(/price/i);
    expect(incomplete.reasons.join(" ")).toContain("locality");
  });

  it("neutralizes spreadsheet formula injection and excludes private PII in property CSV export", () => {
    expect(escapeCsvCellSafe("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCellSafe("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCellSafe("-2+3")).toBe("'-2+3");
    expect(escapeCsvCellSafe("@HYPERLINK")).toBe("'@HYPERLINK");
    expect(escapeCsvCellSafe('Villa, "East Facing"')).toBe(`"Villa, ""East Facing"""`);

    const csv = buildAuthorizedPropertyCsv([
      {
        referenceCode: "LSF-1001",
        title: "=SUM(1,2) Luxury Villa",
        status: "ACTIVE",
        transactionType: "BUY",
        category: "RESIDENTIAL",
        propertyType: "VILLA",
        city: "Bengaluru",
        locality: "Whitefield",
        state: "Karnataka",
        price: 24500000,
        mediaCount: 6,
        isVerified: true,
        isFeatured: false,
        updatedAt: "2026-11-25T06:00:00.000Z",
      },
    ]);

    const [headerLine, rowLine] = csv.split("\n");
    expect(headerLine).not.toMatch(/email|phone|mobile|password|address/i);
    expect(rowLine).toContain(`"'=SUM(1,2) Luxury Villa"`);
    expect(rowLine).toContain("LSF-1001");
  });
});

describe("UI-17: Global Command Center (Cmd/Ctrl + K)", () => {
  it("opens via Ctrl+K, enforces feature-locked navigation, queries live search, and navigates on Enter", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          query: "Whitefield",
          results: [
            {
              id: "prop-p-1",
              group: "PROPERTIES",
              title: "Whitefield Sky Residence",
              subtitle: "LSF-BLR-01 · Whitefield, Bengaluru",
              badge: "ACTIVE",
              href: "/admin/properties/p-1/edit",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    render(
      <AdminCommandCenter
        activeFeatureKeys={
          new Set([
            "admin_dashboard",
            "property_management",
            "enquiry_management",
            "location_management",
            "cms_management",
          ])
        }
      />
    );

    // Press Ctrl+K to open Command Center
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const dialog = await screen.findByTestId("admin-command-dialog");
    expect(dialog).toBeTruthy();

    // Locked future dashboards must NEVER appear in command navigation
    expect(screen.queryByText(/Buyer Dashboard/i)).toBeNull();
    expect(screen.queryByText(/Broker Dashboard/i)).toBeNull();
    expect(screen.queryByText(/Subscriptions/i)).toBeNull();

    const input = screen.getByLabelText(
      /Search admin navigation, properties, enquiries, locations, or CMS pages/i
    );
    fireEvent.change(input, { target: { value: "Whitefield" } });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/admin/command-search?q=Whitefield"),
        expect.any(Object)
      );
    });

    await screen.findByText("Whitefield Sky Residence");

    // Pressing Enter navigates to the first active result
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockPush).toHaveBeenCalledWith("/admin/properties/p-1/edit");
  });
});

describe("UI-17: AdminPropertiesConsole Safe Bulk Operations & Partial Failure Transparency", () => {
  it("selects multiple properties, confirms bulk publish, and surfaces per-record validation failures", async () => {
    const mockListResponse = {
      items: [
        {
          id: "prop-complete",
          slug: "whitefield-villa",
          referenceCode: "LSF-101",
          title: "Complete Whitefield Villa",
          status: "DRAFT",
          transactionType: "BUY",
          category: "RESIDENTIAL",
          propertyType: "VILLA",
          price: 25000000,
          city: "Bengaluru",
          locality: "Whitefield",
          state: "Karnataka",
          isVerified: false,
          isFeatured: false,
          mediaCount: 4,
          primaryImageUrl: null,
          updatedAt: "2026-11-25T05:00:00.000Z",
        },
        {
          id: "prop-incomplete",
          slug: "incomplete-draft",
          referenceCode: "LSF-102",
          title: "Incomplete Draft",
          status: "DRAFT",
          transactionType: "BUY",
          category: "RESIDENTIAL",
          propertyType: "APARTMENT",
          price: 0,
          city: "Bengaluru",
          locality: "",
          state: "Karnataka",
          isVerified: false,
          isFeatured: false,
          mediaCount: 0,
          primaryImageUrl: null,
          updatedAt: "2026-11-25T05:00:00.000Z",
        },
      ],
      totalCount: 2,
      page: 1,
      pageSize: 15,
      totalPages: 1,
      statusCounts: { DRAFT: 2 },
      dbStatus: "connected",
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.startsWith("/api/admin/properties/bulk") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            action: "PUBLISH",
            requestedCount: 2,
            succeededCount: 1,
            failedCount: 1,
            succeededIds: ["prop-complete"],
            failedRecords: [
              {
                id: "prop-incomplete",
                title: "Incomplete Draft",
                reason: "Incomplete for publication: Price must be greater than ₹0.",
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify(mockListResponse), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    render(<AdminPropertiesConsole initialStatus="DRAFT" />);

    await screen.findByText("Complete Whitefield Villa");

    // Toggle table density control
    const densityBtn = screen.getByRole("button", { name: /Comfortable/i });
    fireEvent.click(densityBtn);
    expect(densityBtn.getAttribute("aria-pressed")).toBe("true");

    // Select all visible properties on page
    const selectAll = screen.getByLabelText("Select all properties on this page");
    fireEvent.click(selectAll);

    const toolbar = await screen.findByTestId("bulk-selection-toolbar");
    expect(toolbar.textContent).toContain("2 selected");

    // Export link switches to selected IDs
    const exportLink = screen.getByRole("link", { name: /Export Selected/i });
    expect(exportLink.getAttribute("href")).toContain(
      "/api/admin/properties/export?ids=prop-complete%2Cprop-incomplete"
    );

    // Open Bulk Publish confirmation modal and submit
    fireEvent.click(screen.getByRole("button", { name: /Publish Eligible/i }));
    const confirmDialog = await screen.findByTestId("bulk-confirm-dialog");
    expect(confirmDialog.textContent).toContain("Confirm Bulk Publish");

    fireEvent.click(screen.getByRole("button", { name: /Confirm Bulk Action/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/properties/bulk",
        expect.objectContaining({ method: "POST" })
      );
    });

    // Partial failure is surfaced transparently with exact record reason
    await screen.findByText(/Per-Record Validation/i);
    expect(
      screen.getByText(/Incomplete for publication: Price must be greater than ₹0\./i)
    ).toBeTruthy();
  });
});

describe("UI-17: Listing Request to Unpublished Draft Property Workflow", () => {
  it("converts a LISTING_REQUEST enquiry into a Draft Property without auto-publishing", async () => {
    const initialData: AdminCrmOverviewPayload = {
      enquiries: {
        totalCount: 1,
        page: 1,
        pageSize: 25,
        items: [
          {
            id: "enq-list-1",
            leadId: "lead-1",
            propertyId: null,
            propertyTitle: "Listing Request: BUY • 3 BHK Flat • Indiranagar, Bengaluru",
            propertyRef: "Reference BHM-LST-20261125-ABC123",
            buyerName: "Ananya Rao",
            maskedEmail: "an***@example.com",
            maskedPhone: "+919****42",
            intent: "BUY_ENQUIRY",
            status: "NEW",
            leadPriority: "HOT",
            recipientName: "Super Admin",
            organizationName: null,
            assignedAgentName: null,
            source: "LISTING_REQUEST",
            message: "3 BHK corner apartment with 2 covered parkings.",
            timelineNote: "BUY • 3 BHK Flat • Indiranagar, Bengaluru",
            preferredCallbackTime: null,
            preferredContactMethod: "PHONE",
            adminNote: null,
            nextFollowUpAt: null,
            createdAt: "2026-11-25T05:15:00.000Z",
          },
        ],
      },
      counts: {
        totalEnquiries: 1,
        newEnquiries: 1,
        callbackRequests: 0,
        listingRequests: 1,
      },
      visits: [],
      outbox: [],
      canRevealSensitiveContacts: true,
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      if (init?.method === "POST") {
        return new Response(
          JSON.stringify({
            propertyId: "draft-prop-99",
            referenceCode: "LSF-DRF-20261125-99AA11",
            title: "Draft: BUY • 3 BHK Flat • Indiranagar, Bengaluru",
            status: "DRAFT",
            editHref: "/admin/properties/draft-prop-99/edit",
            alreadyCreated: false,
          }),
          { status: 201, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify(initialData), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    render(
      <AdminCrmWorkspace
        initialData={initialData}
        initialCategory="LISTING_REQUESTS"
        title="Platform Enquiries & Listing Requests"
        description="Manage platform enquiries"
      />
    );

    // Open enquiry detail drawer
    fireEvent.click(screen.getByRole("button", { name: /Manage/i }));
    const createBtn = await screen.findByTestId("create-draft-from-request-btn");
    fireEvent.click(createBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/crm",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            action: "CREATE_DRAFT_FROM_REQUEST",
            enquiryId: "enq-list-1",
          }),
        })
      );
    });

    // Shows Draft editor link and explicitly states unpublished Draft status
    const editorLink = await screen.findByRole("link", {
      name: /Open Draft Property Editor/i,
    });
    expect(editorLink.getAttribute("href")).toBe("/admin/properties/draft-prop-99/edit");
    expect(
      screen.getByText(/Created unpublished Draft Property LSF-DRF-20261125-99AA11/i)
    ).toBeTruthy();
  });
});
