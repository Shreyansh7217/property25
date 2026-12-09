import * as React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminFeatureProvider } from "@/components/admin/admin-feature-context";
import {
  AdminFormField,
  AdminKpiCard,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "@/components/admin/admin-primitives";
import { AdminPropertiesConsole } from "@/components/admin/admin-properties-console";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminCrmWorkspace, type AdminCrmOverviewPayload } from "@/components/admin/admin-crm-workspace";
import { AuditLogConsole } from "@/components/admin/audit-log-console";

const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/properties",
  useRouter: () => ({
    push: vi.fn(),
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/components/notifications/global-notification-bell", () => ({
  GlobalNotificationBell: () => <div data-testid="mock-notification-bell" />,
}));

describe("UI-06 Super Admin Enterprise SaaS Redesign", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockReplace.mockReset();
    mockRefresh.mockReset();
    window.localStorage.clear();
  });

  it("supports AdminShell collapsible sidebar persistence, group toggle, Escape on Feature Locked modal, and Profile Sign Out", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminFeatureProvider
        initialActiveFeatureKeys={[
          "admin_dashboard_auth",
          "admin_feature_management",
          "admin_property_management",
          "admin_media_library",
          "admin_website_cms",
        ]}
        adminProfile={{
          fullName: "Aarav Mehta",
          email: "admin@landspacefinder.in",
          roleLabel: "SUPER ADMIN",
        }}
      >
        <AdminShell title="Properties" eyebrow="Property Operations">
          <div>Workspace Body</div>
        </AdminShell>
      </AdminFeatureProvider>
    );

    const aside = screen.getByLabelText("Desktop admin sidebar");
    expect(aside).toHaveClass("w-[264px]");

    // Collapse desktop sidebar & verify localStorage persistence
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(aside).toHaveClass("w-20");
    expect(window.localStorage.getItem("lsf_admin_sidebar_collapsed")).toBe("1");

    // Re-expand and toggle collapsible nav group
    fireEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    const propGroupBtn = screen.getByRole("button", { name: "Property Operations" });
    expect(propGroupBtn).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(propGroupBtn);
    expect(propGroupBtn).toHaveAttribute("aria-expanded", "false");

    // Locked feature modal opens and closes via Escape key
    fireEvent.click(screen.getByTestId("locked-sidebar-item-buyer_dashboard"));
    expect(await screen.findByTestId("feature-locked-dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByTestId("feature-locked-dialog")).not.toBeInTheDocument();
    });

    // Topbar Admin Profile Menu & Sign Out
    fireEvent.click(screen.getByTestId("admin-profile-menu-trigger"));
    expect(screen.getByTestId("admin-profile-menu")).toBeInTheDocument();
    expect(screen.getByText("admin@landspacefinder.in")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: /Sign Out/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/auth/logout",
        expect.objectContaining({ method: "POST" })
      );
      expect(mockReplace).toHaveBeenCalledWith("/login");
    });
  });

  it("renders AdminPropertiesConsole with thumbnails, Quick View slide drawer, and zero stale PostgreSQL text", async () => {
    const fetchMock = vi.fn().mockImplementation((input: string) => {
      if (input.includes("/api/admin/properties/prop-1")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            property: {
              id: "prop-1",
              slug: "3-bhk-skyline-whitefield",
              referenceCode: "LSF-1001",
              title: "3 BHK Skyline Residence",
              description: "Spacious east-facing residence with clubhouse and park views.",
              status: "ACTIVE",
              transactionType: "BUY",
              category: "RESIDENTIAL",
              propertyType: "APARTMENT",
              price: 14500000,
              carpetAreaSqft: 1450,
              plotAreaSqft: null,
              reraRegistrationNo: "PRM/KA/RERA/1251/446",
              isVerified: true,
              isFeatured: true,
              location: {
                city: "Bengaluru",
                locality: "Whitefield",
                subLocality: null,
                state: "Karnataka",
                pincode: "560066",
              },
              owner: { id: "u1", fullName: "Super Admin", roles: ["SUPER_ADMIN"], status: "ACTIVE" },
              organization: null,
              media: [
                {
                  id: "m1",
                  url: "/images/hero-architecture.jpg",
                  altText: "Front elevation",
                  isPrimary: true,
                },
              ],
            },
            allowedTransitions: ["PAUSED", "ARCHIVED"],
            auditLogs: [
              {
                id: "log-1",
                action: "property.publish",
                actorName: "Super Admin",
                previousState: null,
                nextState: { status: "ACTIVE" },
                createdAt: "2026-02-01T10:00:00.000Z",
              },
            ],
          }),
        });
      }

      return Promise.resolve({
        ok: true,
        json: async () => ({
          items: [
            {
              id: "prop-1",
              slug: "3-bhk-skyline-whitefield",
              referenceCode: "LSF-1001",
              title: "3 BHK Skyline Residence",
              status: "ACTIVE",
              transactionType: "BUY",
              category: "RESIDENTIAL",
              propertyType: "APARTMENT",
              price: 14500000,
              city: "Bengaluru",
              locality: "Whitefield",
              state: "Karnataka",
              ownerName: "Super Admin",
              organizationName: null,
              mediaCount: 4,
              primaryImageUrl: "/images/hero-architecture.jpg",
              isVerified: true,
              isFeatured: true,
              publishedAt: "2026-02-01T10:00:00.000Z",
              createdAt: "2026-02-01T09:00:00.000Z",
              updatedAt: "2026-02-02T10:00:00.000Z",
            },
          ],
          totalCount: 1,
          page: 1,
          pageSize: 15,
          totalPages: 1,
          statusCounts: { ACTIVE: 1, DRAFT: 0 },
          dbStatus: "connected",
        }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminPropertiesConsole />);

    expect(await screen.findByText("3 BHK Skyline Residence")).toBeInTheDocument();
    expect(screen.queryByText(/PostgreSQL/i)).not.toBeInTheDocument();
    expect(screen.getByText(/LSF-1001/i)).toBeInTheDocument();

    // Open Property Quick View Slide Drawer
    fireEvent.click(screen.getByRole("button", { name: /^Quick View$/i }));
    const drawer = await screen.findByTestId("property-quick-view-drawer");
    expect(drawer).toBeInTheDocument();
    expect(await screen.findByText(/PRM\/KA\/RERA\/1251\/446/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit Property" })).toHaveAttribute(
      "href",
      "/admin/properties/prop-1/edit"
    );
  });

  it("opens Enquiry Detail Slide Drawer, audits contact reveal, and persists status/note updates in AdminCrmWorkspace", async () => {
    const initialData: AdminCrmOverviewPayload = {
      canRevealSensitiveContacts: true,
      counts: {
        totalEnquiries: 1,
        newEnquiries: 1,
        callbackRequests: 0,
        listingRequests: 1,
      },
      enquiries: {
        totalCount: 1,
        page: 1,
        pageSize: 20,
        items: [
          {
            id: "enq-1",
            buyerName: "Rohan Verma",
            maskedEmail: "ro***@example.com",
            maskedPhone: "+919****10",
            propertyTitle: "3 BHK Villa in Sarjapur",
            propertyRef: "LSF-LST-99",
            leadId: "lead-1",
            propertyId: "prop-1",
            intent: "CALLBACK_REQUEST",
            source: "LISTING_REQUEST",
            status: "NEW",
            leadPriority: "NORMAL",
            recipientName: "Super Admin",
            organizationName: null,
            assignedAgentName: null,
            message: "Looking to list my villa for sale.",
            adminNote: null,
            nextFollowUpAt: null,
            createdAt: "2026-02-05T10:00:00.000Z",
          },
        ],
      },
      visits: [],
      outbox: [],
    };

    const fetchMock = vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        const parsed = JSON.parse(String(init.body));
        if (parsed.action === "REVEAL_CONTACT") {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              guestName: "Rohan Verma",
              guestEmail: "rohan@example.com",
              guestPhone: "+919876543210",
            }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({ id: "enq-1", status: "CONTACTED" }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => initialData,
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminCrmWorkspace
        initialData={initialData}
        title="Enquiries & Requests"
        description="Manage inbound enquiries."
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /View \/ Manage/i }));
    expect(await screen.findByTestId("enquiry-detail-drawer")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reveal Contact/i }));
    await waitFor(() => {
      expect(screen.getAllByText("+919876543210").length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.change(screen.getByLabelText(/Internal Admin Note/i), {
      target: { value: "Called owner, awaiting floor plan PDF." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Update/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/crm",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining("Called owner, awaiting floor plan PDF."),
        })
      );
    });
  });

  it("opens Audit Log slide drawer to inspect previous/next JSON state cleanly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [
            {
              id: "audit-1",
              actorId: "u-admin",
              action: "cms.page.publish",
              entityType: "CmsPage",
              entityId: "page-about",
              previousState: { status: "DRAFT" },
              nextState: { status: "PUBLISHED" },
              ipAddress: "127.0.0.1",
              userAgent: "Vitest",
              createdAt: "2026-02-06T10:00:00.000Z",
              actor: { id: "u-admin", fullName: "Super Admin", email: "admin@lsf.in" },
            },
          ],
          total: 1,
          page: 1,
        }),
      })
    );

    render(<AuditLogConsole />);
    expect(await screen.findByText("cms.page.publish")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Inspect Change/i }));
    const drawer = await screen.findByTestId("audit-detail-drawer");
    expect(drawer).toBeInTheDocument();
    expect(screen.getByText("Previous State")).toBeInTheDocument();
    expect(screen.getByText("Next State")).toBeInTheDocument();
  });

  it("renders Admin shared primitives with semantic status mapping, alert errors, and aria-busy skeletons", () => {
    render(
      <div>
        <AdminKpiCard label="Total Properties" value={42} detail="12 live" />
        <AdminStatusBadge status="ACTIVE" />
        <AdminStatusBadge status="CLOSED_WON" />
        <AdminFormField label="Price" htmlFor="f-price" error="Must be positive">
          <input id="f-price" />
        </AdminFormField>
        <AdminTableSkeleton rows={2} label="Loading sample table" />
      </div>
    );

    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Published")).toBeInTheDocument();
    expect(screen.getByText("Resolved")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Must be positive");
    expect(screen.getByLabelText("Loading sample table")).toHaveAttribute("aria-busy", "true");
  });
});
