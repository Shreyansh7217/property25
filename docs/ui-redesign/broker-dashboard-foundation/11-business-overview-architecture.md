# 11 — Business Overview Architecture (Prompt 29 / Phase 7)

## Production Route & Component Architecture
- **Server Page:** [page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/page.tsx)
  - Executes `Promise.all([getBrokerDashboardOverview(actor), listingPaymentHistory(actor)])` in a single parallel batch.
  - Eliminated the previous duplicate `listManagedProperties(actor)` query and removed the two unstyled bottom boxes (`Recently added properties` and raw `Recent payments`), passing serialized `recentPayments` cleanly into `BrokerOverviewView`.
- **Client Workspace:** [broker-overview-view.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-overview-view.tsx)
  - Keeps `initialOverview` as the sole required prop (`recentPayments` and `onAnalyticsRangeFetch` optional) to remain 100% backward-compatible with `tests/broker-agency-ui.test.tsx`.

## Page Section Hierarchy (Top to Bottom)
1. **Light Architectural `DashboardPageHeader`:** CMS-driven eyebrow & welcome heading, workspace mode chip (`Independent Broker` or `{agency.name} · {roleLabel}`), `BrokerStatusBadge` verification pill, personalized broker greeting, and primary `+ Add Property` + `Manage Inventory` actions.
2. **Contextual Governance Banners (Conditional):**
   - Broker Verification Banner (amber) when `verificationStatus !== "VERIFIED"`, linking to `/dashboard/broker/verification` and `/dashboard/broker/profile`.
   - Agency Suspended Alert (crimson) when `agency.status === "SUSPENDED"`.
3. **Executive 4-Card KPI Strip (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`):** Published Live, Enquiries & Leads, Public Views, Pending Approvals — each clickable into its operational workspace.
4. **Adaptive Workspace Body:**
   - **New Broker Onboarding (`totalListings === 0 && !agency`):** Two-column onboarding card (`cmsConfig.onboardingTitle`, primary listing CTA, Create Real Estate Agency CTA, 3-step checklist or CMS banner) paired beside the `BrokerOfferSummaryCard` (`₹25` listing pack).
   - **Populated 12-Column Balanced Workspace (`xl:grid-cols-12`):**
     - **Left (`xl:col-span-8`):** `BrokerPortfolioChart` (`7D / 30D / 90D`), `My Brokerage Inventory` structured rows, `Properties Assigned to You` (if present), and `Pending Tasks & Review Status` (2-column cards).
     - **Right (`xl:col-span-4`):** `PortfolioStatusDistribution`, `Leads Inbox (CRM)` preview, `BrokerOfferSummaryCard` (`₹25` pack + recent Razorpay orders), `Agency Activity` (agency mode), and `Recent Notifications`.
5. **Bottom Utility Row (`lg:grid-cols-2`):** `Brokerage Quick Actions` grid + collapsible `Brokerage & Agency Policies` (`cmsFaqs`).
