# 04 — Broker Navigation Information Architecture

Implemented in [`src/components/broker/broker-navigation-config.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-navigation-config.ts) and [`src/components/broker/broker-shell.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-shell.tsx).

## 1. Collapsible Sidebar Group Structure

| Order | Sidebar Group | Default State | Operational Working Routes (Unlocked) | Locked Coming Soon Items (`Lock` Icon) |
|---|---|---|---|---|
| 1 | **Workspace** | Expanded (`true`) | Overview (`/dashboard/broker`), Enquiries & Leads (`/dashboard/broker/leads`) | Buyer Requirements |
| 2 | **Property Management** | Expanded (`true`) | My Properties, Add New Property, Pending Approvals, Property Views | Smart Matching |
| 3 | **Business** | Expanded (`true`) | Analytics, Payment History, Listing Checkout (`₹25`), Agency & Team | *(All core tools live above the fold)* |
| 4 | **Property Marketing** | Collapsed (`false`) | *(Count badge `🔒 3` when collapsed)* | Bulk Upload, Property Brochures, Property Sharing |
| 5 | **Lead Quality** | Collapsed (`false`) | *(Count badge `🔒 5` when collapsed)* | Lead Scoring, Duplicate Detection, Lead Verification, Lead Disputes, Lead Import & Export |
| 6 | **Communication** | Collapsed (`false`, or open if `whatsappInboxEnabled`) | Inbox *(ONLY if rollout flag active)* | WhatsApp CRM, Unified Inbox |
| 7 | **AI & Automation** | Collapsed (`false`) | *(Count badge `🔒 4` when collapsed)* | AI Assistant, AI Voice Agent, Automation Builder, AI Descriptions |
| 8 | **Broker Network** | Collapsed (`false`) | *(Count badge `🔒 2` when collapsed)* | Broker Network, Co-Brokerage |
| 9 | **Account** | Expanded (`true`) | Broker Profile, Verification, Notifications, Settings, Support, **Upcoming Features** (`/dashboard/broker/upcoming-features`) | *(Compact `Sparkles` entry; zero fake notification dots)* |

## 2. Group Persistence & Collapsed Icon Rail
- Collapsible group open/closed states persist safely in `localStorage` under `p25.broker.navGroups` (zero private user data stored).
- Whenever a group contains the active route (`hasActiveChild`), it automatically renders open so active pages are never hidden.
- In desktop **Collapsed Icon Rail (`72px`)**, every item displays its crisp icon (`40 × 40px` hit target), locked items show a subtle bottom-right circular lock indicator (`14 × 14px`), tooltips display `<Name> · Coming Soon`, and clicking opens the Coming Soon dialog **without** expanding the sidebar.
- **Command Palette (`Cmd/Ctrl + K`):** Indexes both live workspace routes and upcoming modules cleanly; selecting a locked item opens `BrokerComingSoonDialog` rather than pushing a broken URL.
