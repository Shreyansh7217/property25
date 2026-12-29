/**
 * Property25 — Centralized Broker Operating System Feature Registry
 *
 * Single source of truth for the 25 planned Broker OS capabilities introduced in
 * Bonus Phase 34.1.
 *
 * GOVERNANCE & SAFETY GUARANTEES:
 * - Strictly frontend typed metadata — introduces ZERO database tables, ZERO
 *   remote flag services, ZERO paid plan entitlements, and ZERO modifications
 *   to `src/modules/features/registry.ts` or `src/modules/whatsapp-ai/rollout-gate.ts`.
 * - Feature availability in this registry NEVER replaces backend authentication,
 *   RBAC, ownership checks, or rollout gates.
 * - Existing operational and partially implemented features preserve their live
 *   routes and are NEVER locked or replaced by Coming Soon placeholders.
 */

export type BrokerFeatureAvailability =
  | "AVAILABLE"
  | "PARTIALLY_IMPLEMENTED"
  | "COMING_SOON"
  | "RESTRICTED"
  | "DISABLED";

export type BrokerFeatureCategory =
  | "buyer-intelligence"
  | "lead-quality"
  | "communication"
  | "ai-automation"
  | "property-marketing"
  | "team-collaboration";

export type BrokerSidebarGroupId =
  | "workspace"
  | "property-management"
  | "lead-crm"
  | "business"
  | "billing"
  | "agency"
  | "property-marketing"
  | "lead-quality"
  | "communication"
  | "ai-automation"
  | "network"
  | "account";

export type BrokerFeatureIconName =
  | "ListChecks"
  | "Target"
  | "Gauge"
  | "CopyCheck"
  | "ShieldCheck"
  | "ShieldAlert"
  | "ArrowLeftRight"
  | "MessageCircle"
  | "MessagesSquare"
  | "CalendarDays"
  | "History"
  | "Bot"
  | "PhoneCall"
  | "Workflow"
  | "Sparkles"
  | "Upload"
  | "FileText"
  | "Share2"
  | "CalendarClock"
  | "ContactRound"
  | "UsersRound"
  | "UserRoundCheck"
  | "Network"
  | "Handshake"
  | "ChartNoAxesCombined";

export type BrokerFeaturePreviewType =
  | "buyer-profile"
  | "matching"
  | "scoring"
  | "duplicate-check"
  | "protection"
  | "import-export"
  | "messaging"
  | "ai-chat"
  | "voice-wave"
  | "workflow"
  | "ai-copy"
  | "bulk-upload"
  | "brochure"
  | "sharing"
  | "calendar-timeline"
  | "network"
  | "co-brokerage"
  | "team-analytics";

export type BrokerFeatureId =
  | "buyer-requirements"
  | "smart-property-matching"
  | "intelligent-lead-scoring"
  | "duplicate-lead-detection"
  | "lead-verification-quality"
  | "lead-disputes-protection"
  | "lead-import-export"
  | "whatsapp-crm"
  | "unified-communication-inbox"
  | "calendar-and-reminders"
  | "customer-activity-timeline"
  | "ai-broker-assistant"
  | "ai-voice-calling-agent"
  | "automation-builder"
  | "ai-description-generator"
  | "bulk-property-upload"
  | "property-brochure-generator"
  | "advanced-property-sharing"
  | "property-expiry-renewal"
  | "public-broker-profile"
  | "team-management"
  | "lead-assignment"
  | "broker-network"
  | "co-brokerage-shared-deals"
  | "advanced-team-performance";

export interface BrokerFeatureDefinition {
  readonly id: BrokerFeatureId;
  readonly name: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly category: BrokerFeatureCategory;
  readonly navGroupId: BrokerSidebarGroupId;
  readonly icon: BrokerFeatureIconName;
  readonly availability: BrokerFeatureAvailability;
  /** Proposed roadmap stage (internal planning reference — not a committed launch date) */
  readonly proposedStage: 1 | 2 | 3;
  readonly plannedCapabilities: readonly string[];
  /** Present when availability is AVAILABLE or PARTIALLY_IMPLEMENTED */
  readonly existingCapabilitiesSummary?: string;
  readonly existingRoute?: string;
  readonly existingRouteLabel?: string;
  readonly requiredPermission?: string;
  readonly displayOrder: number;
  /**
   * True ONLY for genuinely unavailable features that should appear as locked
   * items inside the broker sidebar without duplicating live working routes.
   */
  readonly showInNavigation: boolean;
  /** True for features surfaced inside the Upcoming Features Directory */
  readonly showInFeatureDirectory: boolean;
  readonly previewType: BrokerFeaturePreviewType;
  readonly documentationReference: string;
  readonly keywords: readonly string[];
}

export interface BrokerFeatureCategoryMeta {
  readonly id: BrokerFeatureCategory;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
}

export const BROKER_FEATURE_CATEGORIES: readonly BrokerFeatureCategoryMeta[] = [
  {
    id: "buyer-intelligence",
    label: "Buyer Intelligence",
    shortLabel: "Buyer Intelligence",
    description:
      "Structured requirement capture, explainable property matching, and lead prioritization.",
  },
  {
    id: "lead-quality",
    label: "Lead Quality & Protection",
    shortLabel: "Lead Quality",
    description:
      "Duplicate prevention, contact validity transparency, dispute tracking, and data portability.",
  },
  {
    id: "communication",
    label: "Communication & Productivity",
    shortLabel: "Communication",
    description:
      "Consent-based messaging channels, unified inboxes, calendar sync, and chronological timelines.",
  },
  {
    id: "ai-automation",
    label: "AI & Automation",
    shortLabel: "AI & Automation",
    description:
      "Human-in-the-loop brokerage assistance, compliant calling workflows, rules, and listing copy.",
  },
  {
    id: "property-marketing",
    label: "Property Marketing & Inventory",
    shortLabel: "Property Marketing",
    description:
      "Bulk catalog uploads, branded PDF brochures, curated buyer collections, and freshness workflows.",
  },
  {
    id: "team-collaboration",
    label: "Team & Broker Collaboration",
    shortLabel: "Team & Network",
    description:
      "Automated routing, professional broker discovery, co-brokerage deals, and team scorecards.",
  },
] as const;

export const BROKER_FUTURE_FEATURE_REGISTRY: readonly BrokerFeatureDefinition[] = [
  /* ==========================================================================
   * CATEGORY A — BUYER INTELLIGENCE (3)
   * ========================================================================== */
  {
    id: "buyer-requirements",
    name: "Buyer Requirements",
    shortLabel: "Buyer Requirements",
    description:
      "Organize buyer preferences and property requirements in one structured workspace.",
    category: "buyer-intelligence",
    navGroupId: "workspace",
    icon: "ListChecks",
    availability: "COMING_SOON",
    proposedStage: 1,
    plannedCapabilities: [
      "Create structured buyer profiles with preferred cities, localities, and budget bands.",
      "Capture BHK, area, possession timeline, furnishing, and parking preferences.",
      "Maintain requirement revision history and buyer-specific brokerage notes.",
      "Keep active buyer briefs organized alongside your pipeline leads.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 10,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "buyer-profile",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#1-buyer-requirements",
    keywords: ["buyer", "requirements", "brief", "budget", "preferences", "bhk"],
  },
  {
    id: "smart-property-matching",
    name: "Smart Property Matching",
    shortLabel: "Smart Matching",
    description:
      "Discover relevant properties based on buyer requirements and available inventory.",
    category: "buyer-intelligence",
    navGroupId: "property-management",
    icon: "Target",
    availability: "COMING_SOON",
    proposedStage: 1,
    plannedCapabilities: [
      "Match buyer briefs against live brokerage inventory by budget, location, category, and BHK.",
      "Inspect explainable compatibility criteria showing why each property fits.",
      "Build buyer-specific property shortlists without manual catalog filtering.",
      "Receive alerts when newly added properties satisfy open buyer requirements.",
    ],
    requiredPermission: "broker:manage_properties",
    displayOrder: 20,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "matching",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#2-smart-property-matching",
    keywords: ["match", "matching", "smart", "inventory", "shortlist", "recommendations"],
  },
  {
    id: "intelligent-lead-scoring",
    name: "Intelligent Lead Scoring",
    shortLabel: "Lead Scoring",
    description:
      "Prioritize follow-ups using explainable lead activity and qualification signals.",
    category: "buyer-intelligence",
    navGroupId: "lead-quality",
    icon: "Gauge",
    availability: "COMING_SOON",
    proposedStage: 3,
    plannedCapabilities: [
      "Prioritize inbound enquiries using transparent requirement completeness and engagement signals.",
      "Review explainable qualification factors rather than opaque black-box ratings.",
      "Surface high-intent follow-ups for faster daily brokerage triage.",
      "Keep human broker review and manual override in control of every lead priority.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 30,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "scoring",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#3-intelligent-lead-scoring",
    keywords: ["score", "scoring", "priority", "qualification", "triage", "signals"],
  },

  /* ==========================================================================
   * CATEGORY B — LEAD QUALITY AND PROTECTION (4)
   * ========================================================================== */
  {
    id: "duplicate-lead-detection",
    name: "Duplicate Lead Detection",
    shortLabel: "Duplicate Detection",
    description:
      "Identify potentially repeated customer records and reduce duplicate lead management.",
    category: "lead-quality",
    navGroupId: "lead-quality",
    icon: "CopyCheck",
    availability: "COMING_SOON",
    proposedStage: 1,
    plannedCapabilities: [
      "Detect potentially repeated customer enquiries using normalized contact matching.",
      "Review suggested merges side by side before consolidating records.",
      "Preserve complete original enquiry timestamps, notes, and activity history.",
      "Flag duplicate records proactively to keep your CRM workspace clean.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 40,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "duplicate-check",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#4-duplicate-lead-detection",
    keywords: ["duplicate", "dedupe", "merge", "clean", "records"],
  },
  {
    id: "lead-verification-quality",
    name: "Lead Verification & Quality",
    shortLabel: "Lead Verification",
    description:
      "Review contact validity, lead information, and quality feedback.",
    category: "lead-quality",
    navGroupId: "lead-quality",
    icon: "ShieldCheck",
    availability: "COMING_SOON",
    proposedStage: 1,
    plannedCapabilities: [
      "Inspect authorized phone verification status and contact validity indicators.",
      "Review requirement completeness and acquisition transparency per lead.",
      "Submit structured quality feedback and flag unreachable or invalid enquiries.",
      "Track aggregate lead hygiene across incoming marketplace sources.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 50,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "protection",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#5-lead-verification-and-quality",
    keywords: ["verification", "quality", "phone", "valid", "feedback", "hygiene"],
  },
  {
    id: "lead-disputes-protection",
    name: "Lead Disputes & Protection",
    shortLabel: "Lead Disputes",
    description:
      "Manage eligible lead-related complaints and resolution requests.",
    category: "lead-quality",
    navGroupId: "lead-quality",
    icon: "ShieldAlert",
    availability: "COMING_SOON",
    proposedStage: 1,
    plannedCapabilities: [
      "Submit structured invalid-lead or duplicate-lead dispute tickets with supporting context.",
      "Track moderation review stages and transparent resolution outcomes.",
      "Review historical lead protection decisions in one auditable ledger.",
      "Apply policy-eligible resolutions once platform protection guidelines are activated.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 60,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "protection",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#6-lead-disputes-and-protection",
    keywords: ["dispute", "protection", "complaint", "invalid lead", "resolution"],
  },
  {
    id: "lead-import-export",
    name: "Lead Import & Export",
    shortLabel: "Lead Import & Export",
    description:
      "Move authorized customer records into and out of your broker workspace.",
    category: "lead-quality",
    navGroupId: "lead-quality",
    icon: "ArrowLeftRight",
    availability: "COMING_SOON",
    proposedStage: 2,
    plannedCapabilities: [
      "Import leads from CSV or Excel spreadsheets with guided field mapping.",
      "Validate rows, preview imports, and catch duplicates before committing records.",
      "Export authorized brokerage lead lists with audit-logged permissions.",
      "Review past import runs with downloadable row-level validation error reports.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 70,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "import-export",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#7-lead-import-and-export",
    keywords: ["csv", "excel", "import", "export", "spreadsheet", "migration"],
  },

  /* ==========================================================================
   * CATEGORY C — COMMUNICATION AND PRODUCTIVITY (4)
   * ========================================================================== */
  {
    id: "whatsapp-crm",
    name: "WhatsApp CRM",
    shortLabel: "WhatsApp CRM",
    description:
      "Manage supported customer conversations and follow-ups from your broker workspace.",
    category: "communication",
    navGroupId: "communication",
    icon: "MessageCircle",
    availability: "COMING_SOON",
    proposedStage: 2,
    plannedCapabilities: [
      "Manage consent-based WhatsApp conversations directly alongside CRM lead records.",
      "Send approved message templates and share live property links.",
      "Track supported delivery statuses and chronological conversation history.",
      "Respect customer opt-out preferences and compliance guardrails automatically.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 80,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "messaging",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#8-whatsapp-crm",
    keywords: ["whatsapp", "messaging", "templates", "chat", "follow-up"],
  },
  {
    id: "unified-communication-inbox",
    name: "Unified Communication Inbox",
    shortLabel: "Unified Inbox",
    description:
      "Bring supported customer communication channels into one organized inbox.",
    category: "communication",
    navGroupId: "communication",
    icon: "MessagesSquare",
    availability: "COMING_SOON",
    proposedStage: 2,
    plannedCapabilities: [
      "Consolidate website enquiries, supported WhatsApp threads, email, and call logs.",
      "Search and filter customer threads by property, channel, or team assignee.",
      "Assign conversations across agency team members with clear ownership.",
      "Inspect full customer communication history alongside each active lead.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 90,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "messaging",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#9-unified-communication-inbox",
    keywords: ["inbox", "unified", "omnichannel", "threads", "conversations", "email"],
  },
  {
    id: "calendar-and-reminders",
    name: "Calendar & Reminders",
    shortLabel: "Calendar & Reminders",
    description:
      "Organize meetings, follow-ups, tasks, and site visits with external calendar sync and automated reminders.",
    category: "communication",
    navGroupId: "workspace",
    icon: "CalendarDays",
    availability: "PARTIALLY_IMPLEMENTED",
    proposedStage: 1,
    existingCapabilitiesSummary:
      "Follow-up tasks, overdue tracking, and the interactive Sales & Site Visits Calendar are already live inside Enquiries & Leads.",
    existingRoute: "/dashboard/broker/leads",
    existingRouteLabel: "Open Leads & Sales Calendar",
    plannedCapabilities: [
      "Connect two-way Google Calendar and Outlook calendar synchronization.",
      "Configure custom pre-visit and overdue follow-up reminder preferences.",
      "Coordinate shared agency site-visit calendars across team members.",
      "Manage standalone client meetings beyond individual enquiry records.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 100,
    showInNavigation: false,
    showInFeatureDirectory: true,
    previewType: "calendar-timeline",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#10-calendar-and-reminders",
    keywords: ["calendar", "reminders", "schedule", "site visit", "meetings"],
  },
  {
    id: "customer-activity-timeline",
    name: "Customer Activity Timeline",
    shortLabel: "Activity Timeline",
    description:
      "Review cross-channel customer interactions and unified lead activity in chronological order.",
    category: "communication",
    navGroupId: "communication",
    icon: "History",
    availability: "PARTIALLY_IMPLEMENTED",
    proposedStage: 2,
    existingCapabilitiesSummary:
      "Per-lead notes, status changes, site visits, and follow-up events are already live on every Lead Detail page.",
    existingRoute: "/dashboard/broker/leads",
    existingRouteLabel: "Open Lead CRM",
    plannedCapabilities: [
      "Unify cross-lead customer history into a single chronological buyer profile timeline.",
      "Record omnichannel WhatsApp, email, call, and property recommendation events.",
      "Filter timeline events by team actor, channel type, or milestone.",
      "Audit full brokerage handoff history across multi-month deal cycles.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 110,
    showInNavigation: false,
    showInFeatureDirectory: true,
    previewType: "calendar-timeline",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#11-customer-activity-timeline",
    keywords: ["timeline", "history", "interactions", "audit", "events"],
  },

  /* ==========================================================================
   * CATEGORY D — AI AND AUTOMATION (4)
   * ========================================================================== */
  {
    id: "ai-broker-assistant",
    name: "AI Broker Assistant",
    shortLabel: "AI Assistant",
    description:
      "Get contextual assistance with leads, properties, and daily business operations.",
    category: "ai-automation",
    navGroupId: "ai-automation",
    icon: "Bot",
    availability: "COMING_SOON",
    proposedStage: 3,
    plannedCapabilities: [
      "Ask natural-language questions across your authorized leads and property inventory.",
      "Generate concise lead summaries, follow-up drafts, and daily task priorities.",
      "Receive plain-language explanations grounded strictly in verified business metrics.",
      "Enforce permission-aware data scoping and explicit human confirmation before actions.",
    ],
    requiredPermission: "broker:access_dashboard",
    displayOrder: 120,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "ai-chat",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#12-ai-broker-assistant",
    keywords: ["ai", "assistant", "copilot", "summaries", "queries", "bot"],
  },
  {
    id: "ai-voice-calling-agent",
    name: "AI Voice Calling Agent",
    shortLabel: "AI Voice Agent",
    description:
      "Use supported, consent-based calling workflows for lead qualification and follow-up assistance.",
    category: "ai-automation",
    navGroupId: "ai-automation",
    icon: "PhoneCall",
    availability: "COMING_SOON",
    proposedStage: 3,
    plannedCapabilities: [
      "Run compliant, consent-based qualification and site-visit intake calls using approved scripts.",
      "Capture structured buyer requirements and automatic call summaries for broker review.",
      "Trigger immediate human broker handoff when prospects request direct consultation.",
      "Enforce telecommunications compliance, calling windows, and instant opt-out controls.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 130,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "voice-wave",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#13-ai-voice-calling-agent",
    keywords: ["voice", "calling", "phone", "telephony", "ai agent", "qualification"],
  },
  {
    id: "automation-builder",
    name: "Automation Builder",
    shortLabel: "Automation Builder",
    description:
      "Reduce repetitive work through configurable business workflows.",
    category: "ai-automation",
    navGroupId: "ai-automation",
    icon: "Workflow",
    availability: "COMING_SOON",
    proposedStage: 3,
    plannedCapabilities: [
      "Configure trigger-based workflows for new leads, overdue follow-ups, and listing expiry.",
      "Automate task creation, authorized lead routing, and approved notifications.",
      "Define conditional rules with pause/activate toggles and full execution history.",
      "Inspect workflow run logs to verify every automated brokerage action.",
    ],
    requiredPermission: "broker:access_dashboard",
    displayOrder: 140,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "workflow",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#14-automation-builder",
    keywords: ["automation", "workflows", "triggers", "rules", "builder"],
  },
  {
    id: "ai-description-generator",
    name: "AI Property Description Generator",
    shortLabel: "AI Descriptions",
    description:
      "Create editable listing descriptions using actual property information.",
    category: "ai-automation",
    navGroupId: "ai-automation",
    icon: "Sparkles",
    availability: "COMING_SOON",
    proposedStage: 3,
    plannedCapabilities: [
      "Draft structured English and Hindi listing copy strictly from verified property specs.",
      "Validate generated descriptions against actual entered facts with zero fabricated claims.",
      "Edit, refine tone, and approve every word manually before publishing a listing.",
      "Speed up high-volume residential and commercial inventory onboarding.",
    ],
    requiredPermission: "broker:manage_properties",
    displayOrder: 150,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "ai-copy",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#15-ai-property-description-generator",
    keywords: ["ai", "description", "copywriting", "hindi", "english", "listing copy"],
  },

  /* ==========================================================================
   * CATEGORY E — PROPERTY MARKETING AND INVENTORY (5)
   * ========================================================================== */
  {
    id: "bulk-property-upload",
    name: "Bulk Property Upload",
    shortLabel: "Bulk Upload",
    description:
      "Import multiple properties using structured spreadsheet files.",
    category: "property-marketing",
    navGroupId: "property-marketing",
    icon: "Upload",
    availability: "COMING_SOON",
    proposedStage: 2,
    plannedCapabilities: [
      "Upload CSV or Excel spreadsheets to create multiple draft listings in one pass.",
      "Map spreadsheet columns with category-specific residential, commercial, and land validation.",
      "Detect duplicate listings and review a clean import preview before saving drafts.",
      "Download row-level error reports and track historical bulk upload jobs.",
    ],
    requiredPermission: "broker:manage_properties",
    displayOrder: 160,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "bulk-upload",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#16-bulk-property-upload",
    keywords: ["bulk", "upload", "csv", "excel", "import", "inventory"],
  },
  {
    id: "property-brochure-generator",
    name: "Property Brochure Generator",
    shortLabel: "Property Brochures",
    description:
      "Create professional branded property brochures.",
    category: "property-marketing",
    navGroupId: "property-marketing",
    icon: "FileText",
    availability: "COMING_SOON",
    proposedStage: 2,
    plannedCapabilities: [
      "Generate print-ready, branded PDF brochures directly from live listing photography and specs.",
      "Include accurate pricing, configuration tables, locality highlights, and broker branding.",
      "Choose from clean architectural brochure layouts tailored for residential and commercial stock.",
      "Download or share brochures with authorized contact details.",
    ],
    requiredPermission: "broker:manage_properties",
    displayOrder: 170,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "brochure",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#17-property-brochure-generator",
    keywords: ["brochure", "pdf", "flyer", "marketing", "deck", "print"],
  },
  {
    id: "advanced-property-sharing",
    name: "Advanced Property Sharing",
    shortLabel: "Property Sharing",
    description:
      "Share property collections and branded listing experiences with buyers.",
    category: "property-marketing",
    navGroupId: "property-marketing",
    icon: "Share2",
    availability: "COMING_SOON",
    proposedStage: 1,
    plannedCapabilities: [
      "Curate branded buyer-specific property collections and multi-listing shortlist links.",
      "Share brochures and curated shortlists across authorized WhatsApp and email channels.",
      "View privacy-aware buyer engagement indicators on shared collections.",
      "Complement existing single-property links with bespoke client presentations.",
    ],
    requiredPermission: "broker:manage_properties",
    displayOrder: 180,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "sharing",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#18-advanced-property-sharing",
    keywords: ["share", "sharing", "collections", "shortlist", "links", "client deck"],
  },
  {
    id: "property-expiry-renewal",
    name: "Property Expiry & Renewal Management",
    shortLabel: "Expiry & Renewals",
    description:
      "Keep property inventory organized with proactive expiry alerts, freshness checks, and renewal queues.",
    category: "property-marketing",
    navGroupId: "property-management",
    icon: "CalendarClock",
    availability: "PARTIALLY_IMPLEMENTED",
    proposedStage: 1,
    existingCapabilitiesSummary:
      "30-day broker listing entitlements and ₹49 listing renewals are already live in My Properties and Listing Checkout.",
    existingRoute: "/dashboard/broker/properties",
    existingRouteLabel: "Open My Properties",
    plannedCapabilities: [
      "View a dedicated upcoming-expiry calendar and expired-inventory triage queue.",
      "Configure automated pre-expiry freshness checks and renewal reminders.",
      "Inspect full historical publication and renewal timelines per listing.",
      "Batch-select expiring listings for streamlined authorized renewal review.",
    ],
    requiredPermission: "broker:manage_properties",
    displayOrder: 190,
    showInNavigation: false,
    showInFeatureDirectory: true,
    previewType: "calendar-timeline",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#19-property-expiry-and-renewal-management",
    keywords: ["expiry", "renewal", "freshness", "30 day", "entitlement"],
  },
  {
    id: "public-broker-profile",
    name: "Public Broker Profile",
    shortLabel: "Public Profile",
    description:
      "Enhance your public brokerage showcase with branded themes, verified client reviews, and shareable kits.",
    category: "property-marketing",
    navGroupId: "account",
    icon: "ContactRound",
    availability: "PARTIALLY_IMPLEMENTED",
    proposedStage: 2,
    existingCapabilitiesSummary:
      "Broker Profile configuration, RERA credentials, operating areas, and public /broker/[id] pages are already live.",
    existingRoute: "/dashboard/broker/profile",
    existingRouteLabel: "Open Broker Profile",
    plannedCapabilities: [
      "Customize public agency branding headers and featured listing showcases.",
      "Display verified customer reviews and transaction milestones where supported.",
      "Generate shareable digital business cards and QR profile links.",
      "Surface verification credentials clearly for prospective buyers and owners.",
    ],
    requiredPermission: "broker:access_dashboard",
    displayOrder: 200,
    showInNavigation: false,
    showInFeatureDirectory: true,
    previewType: "sharing",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#20-public-broker-profile",
    keywords: ["public profile", "branding", "rera", "showcase", "reviews"],
  },

  /* ==========================================================================
   * CATEGORY F — TEAM AND BROKER COLLABORATION (5)
   * ========================================================================== */
  {
    id: "team-management",
    name: "Team Management",
    shortLabel: "Team Management",
    description:
      "Organize your agency team, invite agents, and manage authorized workspace roles and inventory assignments.",
    category: "team-collaboration",
    navGroupId: "business",
    icon: "UsersRound",
    availability: "AVAILABLE",
    proposedStage: 2,
    existingCapabilitiesSummary:
      "Agency workspace creation, member invitations, role controls, and property assignments are live in Agency & Team.",
    existingRoute: "/dashboard/broker/agency",
    existingRouteLabel: "Open Agency & Team",
    plannedCapabilities: [
      "Manage agency profiles, team invitations, and role-based permissions.",
      "Assign properties to agency members and audit membership lifecycle changes.",
    ],
    requiredPermission: "broker:manage_agency",
    displayOrder: 210,
    showInNavigation: false,
    showInFeatureDirectory: false,
    previewType: "team-analytics",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#21-team-management",
    keywords: ["team", "agency", "members", "invitations", "roles"],
  },
  {
    id: "lead-assignment",
    name: "Lead Assignment & Auto-Routing",
    shortLabel: "Lead Assignment",
    description:
      "Distribute leads to authorized team members with rule-based routing and workload balancing.",
    category: "team-collaboration",
    navGroupId: "business",
    icon: "UserRoundCheck",
    availability: "PARTIALLY_IMPLEMENTED",
    proposedStage: 2,
    existingCapabilitiesSummary:
      "Manual single and bulk lead assignment across verified agency members is already live in Enquiries & Leads.",
    existingRoute: "/dashboard/broker/leads",
    existingRouteLabel: "Open Enquiries & Leads",
    plannedCapabilities: [
      "Automate round-robin and locality-based lead routing across agency agents.",
      "Set per-agent workload caps and reassignment escalation rules.",
      "Inspect full lead ownership transfer logs and assignment notifications.",
      "Balance inbound enquiry distribution fairly across active team members.",
    ],
    requiredPermission: "broker:manage_leads",
    displayOrder: 220,
    showInNavigation: false,
    showInFeatureDirectory: true,
    previewType: "workflow",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#22-lead-assignment",
    keywords: ["assignment", "routing", "round robin", "workload", "ownership"],
  },
  {
    id: "broker-network",
    name: "Broker Network",
    shortLabel: "Broker Network",
    description:
      "Discover and collaborate with other real estate professionals.",
    category: "team-collaboration",
    navGroupId: "network",
    icon: "Network",
    availability: "COMING_SOON",
    proposedStage: 3,
    plannedCapabilities: [
      "Discover brokers and agencies operating across target cities and micro-markets.",
      "Send and manage professional connection requests with clear privacy boundaries.",
      "Share authorized property mandates or buyer requirements selectively with trusted partners.",
      "Maintain a curated directory of preferred brokerage collaborators.",
    ],
    requiredPermission: "broker:access_dashboard",
    displayOrder: 230,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "network",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#23-broker-network",
    keywords: ["network", "brokers", "partners", "connections", "collaboration"],
  },
  {
    id: "co-brokerage-shared-deals",
    name: "Co-Brokerage & Shared Deals",
    shortLabel: "Co-Brokerage",
    description:
      "Manage authorized collaboration opportunities and shared deals.",
    category: "team-collaboration",
    navGroupId: "network",
    icon: "Handshake",
    availability: "COMING_SOON",
    proposedStage: 3,
    plannedCapabilities: [
      "Track co-brokerage collaboration requests on shared property opportunities.",
      "Document bilateral collaboration permissions and deal milestone records.",
      "Maintain transparent agreement history between participating brokerage offices.",
      "Coordinate joint site visits while keeping private customer records protected.",
    ],
    requiredPermission: "broker:access_dashboard",
    displayOrder: 240,
    showInNavigation: true,
    showInFeatureDirectory: true,
    previewType: "co-brokerage",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#24-co-brokerage-and-shared-deals",
    keywords: ["co-brokerage", "shared deals", "joint", "collaboration", "deals"],
  },
  {
    id: "advanced-team-performance",
    name: "Advanced Team Performance",
    shortLabel: "Team Performance",
    description:
      "Expand agent analytics with response-time SLAs, follow-up adherence, and team workload scorecards.",
    category: "team-collaboration",
    navGroupId: "business",
    icon: "ChartNoAxesCombined",
    availability: "PARTIALLY_IMPLEMENTED",
    proposedStage: 2,
    existingCapabilitiesSummary:
      "Agent Lead Conversion (7D/30D/90D) and Views by Assigned Agent are already live inside Business Analytics.",
    existingRoute: "/dashboard/broker/analytics",
    existingRouteLabel: "Open Business Analytics",
    plannedCapabilities: [
      "Track per-agent first-response SLA timing and follow-up adherence rates.",
      "Compare site-visit completion and lead handling workload across team members.",
      "Review property-level conversion performance attributed to assigned agents.",
      "Support coaching and operational planning grounded strictly in verified CRM activity.",
    ],
    requiredPermission: "broker:manage_agency",
    displayOrder: 250,
    showInNavigation: false,
    showInFeatureDirectory: true,
    previewType: "team-analytics",
    documentationReference:
      "docs/ui-redesign/broker-upcoming-features/02-complete-future-feature-inventory.md#25-advanced-team-performance",
    keywords: ["team performance", "sla", "scorecard", "agents", "workload"],
  },
] as const;

const FEATURE_BY_ID = new Map<BrokerFeatureId, BrokerFeatureDefinition>(
  BROKER_FUTURE_FEATURE_REGISTRY.map((feature) => [feature.id, feature])
);

export function getFeatureDefinition(
  id: BrokerFeatureId
): BrokerFeatureDefinition {
  const found = FEATURE_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown broker feature id: ${String(id)}`);
  }
  return found;
}

export function getFeatureAvailability(
  id: BrokerFeatureId
): BrokerFeatureAvailability {
  return getFeatureDefinition(id).availability;
}

export function isFeatureAvailable(id: BrokerFeatureId): boolean {
  return getFeatureAvailability(id) === "AVAILABLE";
}

export function isFeatureComingSoon(id: BrokerFeatureId): boolean {
  return getFeatureAvailability(id) === "COMING_SOON";
}

export function getFeatureCapabilities(id: BrokerFeatureId): readonly string[] {
  return getFeatureDefinition(id).plannedCapabilities;
}

export function getNavigationLockedFeatures(
  groupId?: BrokerSidebarGroupId
): BrokerFeatureDefinition[] {
  return BROKER_FUTURE_FEATURE_REGISTRY.filter(
    (feature) =>
      feature.showInNavigation &&
      feature.availability === "COMING_SOON" &&
      (!groupId || feature.navGroupId === groupId)
  ).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getUpcomingFeatures(
  category?: BrokerFeatureCategory
): BrokerFeatureDefinition[] {
  return BROKER_FUTURE_FEATURE_REGISTRY.filter(
    (feature) =>
      feature.showInFeatureDirectory &&
      (!category || feature.category === category)
  ).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getComingSoonFeatures(): BrokerFeatureDefinition[] {
  return BROKER_FUTURE_FEATURE_REGISTRY.filter(
    (feature) => feature.availability === "COMING_SOON"
  ).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getPartiallyImplementedFeatures(): BrokerFeatureDefinition[] {
  return BROKER_FUTURE_FEATURE_REGISTRY.filter(
    (feature) => feature.availability === "PARTIALLY_IMPLEMENTED"
  ).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getAvailableRegisteredFeatures(): BrokerFeatureDefinition[] {
  return BROKER_FUTURE_FEATURE_REGISTRY.filter(
    (feature) => feature.availability === "AVAILABLE"
  ).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getCategoryMeta(
  category: BrokerFeatureCategory
): BrokerFeatureCategoryMeta {
  return (
    BROKER_FEATURE_CATEGORIES.find((c) => c.id === category) ??
    BROKER_FEATURE_CATEGORIES[0]!
  );
}
