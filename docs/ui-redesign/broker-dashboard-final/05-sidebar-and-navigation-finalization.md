# 05 — Sidebar and Navigation Finalization

## 1. Final 9-Group Sidebar Hierarchy
- **Primary Operational Groups (Expanded by Default — All Visible Above the Fold at `1440 × 900`):**
  1. **Workspace:** `Overview`, `Enquiries & Leads`, `Buyer Requirements 🔒`
  2. **Property Management:** `My Properties`, `Add New Property`, `Pending Approvals`, `Property Views`, `Smart Matching 🔒`
  3. **Business:** `Analytics`, `Payment History`, `Listing Checkout (₹25)`, `Agency & Team`
- **Collapsible Upcoming Groups (Collapsed by Default with `🔒 N` Discovery Pill):**
  4. **Property Marketing (`🔒 3`):** `Bulk Upload`, `Property Brochures`, `Property Sharing`
  5. **Lead Quality (`🔒 5`):** `Lead Scoring`, `Duplicate Detection`, `Lead Verification`, `Lead Disputes`, `Lead Import & Export`
  6. **Communication (`🔒 2`):** `WhatsApp CRM`, `Unified Inbox` *(plus `Inbox` ONLY when `isWhatsappAiModuleEnabled()` is true)*
  7. **AI & Automation (`🔒 4`):** `AI Assistant`, `AI Voice Agent`, `Automation Builder`, `AI Descriptions`
  8. **Broker Network (`🔒 2`):** `Broker Network`, `Co-Brokerage`
- **Account Group (Expanded by Default):**
  9. **Account:** `Broker Profile`, `Verification`, `Notifications` (real-time synced badge), `Settings`, `Support`, `Upcoming Features` (`Sparkles` — informational directory)

## 2. Verified Interaction Guarantees
- Collapsed icon rail (`72px`) persists via `localStorage` (`p25.broker.sidebarCollapsed`), supports `Cmd/Ctrl + B`, shows micro-lock indicators and tooltips, and opens locked modals without expanding the sidebar.
- Collapsible group states persist via `localStorage` (`p25.broker.navGroups`) and auto-open whenever containing the active route.
- Breadcrumbs map every static and dynamic broker route cleanly without exposing raw database IDs.
- Command Palette (`Cmd/Ctrl + K`) indexes authorized routes, Quick Actions, and locked upcoming feature previews.
