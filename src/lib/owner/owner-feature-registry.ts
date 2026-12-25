/**
 * Property25 — Centralized Property Owner Future Feature Registry (Bonus Phase 39.1)
 *
 * Single source of truth for all 38 planned Property Owner ecosystem capabilities
 * organized across 6 collapsible categories.
 *
 * GOVERNANCE & SAFETY GUARANTEES:
 * - Strictly frontend static typed metadata: ZERO new database tables, ZERO new
 *   APIs, ZERO payment providers, ZERO AI/voice/WhatsApp/calendar integrations,
 *   and ZERO modifications to backend rollout gates or Broker OS feature locks.
 * - Frontend availability metadata NEVER replaces server-side authentication,
 *   RBAC, property ownership checks, or commercial entitlements.
 * - All operational owner routes remain 100% live and unlocked in primary navigation.
 * - Partially implemented features preserve their real working routes and surface
 *   them cleanly inside the Coming Soon dialog while locking only genuinely
 *   unavailable future extensions.
 */

import type { PlatformRoleType } from "@/types";

export type OwnerFeatureStatus =
  | "available"
  | "coming-soon"
  | "partial"
  | "restricted";

export type OwnerFutureCategoryId =
  | "ai-intelligence"
  | "rental-management"
  | "property-operations"
  | "documents-marketing"
  | "communication-automation"
  | "portfolio-finance";

export type OwnerFutureFeatureIconName =
  | "Sparkles"
  | "KeyRound"
  | "Building2"
  | "FolderOpen"
  | "Bot"
  | "ChartNoAxesCombined"
  | "Scale"
  | "FilePenLine"
  | "ImagePlus"
  | "BadgeIndianRupee"
  | "MapPinned"
  | "GitCompareArrows"
  | "Users"
  | "Wallet"
  | "TrendingUp"
  | "BellRing"
  | "FileSignature"
  | "ShieldCheck"
  | "Vault"
  | "Wrench"
  | "Receipt"
  | "CalendarClock"
  | "ClipboardCheck"
  | "HardHat"
  | "History"
  | "FolderLock"
  | "PenTool"
  | "BookOpen"
  | "Orbit"
  | "Globe"
  | "Share2"
  | "MessageSquareText"
  | "PhoneCall"
  | "MessageCircle"
  | "Inbox"
  | "Repeat"
  | "CalendarCheck"
  | "CalendarSync"
  | "Briefcase"
  | "LineChart"
  | "Calculator"
  | "Landmark"
  | "FileSpreadsheet"
  | "Layers";

export type OwnerFutureFeatureId =
  // Category 01 — AI & Property Intelligence (6)
  | "ai-property-valuation"
  | "ai-listing-description"
  | "ai-photo-enhancement"
  | "smart-pricing-recommendations"
  | "local-market-intelligence"
  | "comparable-property-analysis"
  // Category 02 — Rental & Tenant Management (7)
  | "tenant-management"
  | "online-rent-collection"
  | "rental-income-tracker"
  | "rent-reminders"
  | "rental-agreement-generator"
  | "tenant-verification"
  | "security-deposit-management"
  // Category 03 — Property Operations (6)
  | "maintenance-management"
  | "property-expense-tracker"
  | "property-tax-reminders"
  | "property-inspections"
  | "service-provider-marketplace"
  | "maintenance-history"
  // Category 04 — Documents & Marketing (6)
  | "property-document-vault"
  | "digital-document-signing"
  | "professional-brochure-generator"
  | "360-virtual-tours"
  | "property-sharing-microsite"
  | "social-media-marketing-studio"
  // Category 05 — Communication & Automation (7)
  | "ai-enquiry-assistant"
  | "automated-voice-calling-agent"
  | "whatsapp-business-automation"
  | "unified-communication-inbox"
  | "automated-follow-ups"
  | "online-appointment-booking"
  | "calendar-synchronization"
  // Category 06 — Portfolio & Finance (6)
  | "property-portfolio-tracker"
  | "advanced-investment-analytics"
  | "property-roi-calculator"
  | "property-loan-management"
  | "financial-reports"
  | "multi-property-management";

export interface OwnerFutureCategoryMeta {
  readonly id: OwnerFutureCategoryId;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly icon: OwnerFutureFeatureIconName;
  readonly displayOrder: number;
}

export interface OwnerFutureFeatureDefinition {
  readonly id: OwnerFutureFeatureId;
  readonly name: string;
  readonly shortName: string;
  readonly category: OwnerFutureCategoryId;
  readonly description: string;
  readonly icon: OwnerFutureFeatureIconName;
  readonly status: OwnerFeatureStatus;
  readonly allowedRoles: readonly PlatformRoleType[];
  readonly plannedCapabilities: readonly string[];
  /** Existing operational route when status is "partial" or "available" */
  readonly existingRoute?: string;
  readonly existingRouteLabel?: string;
  /** Factual description of live capabilities already usable today when status === "partial" */
  readonly existingCapabilitiesSummary?: string;
  readonly displayOrder: number;
  readonly relatedAvailableFeature?: string;
  readonly showInLockedNavigation: boolean;
  readonly keywords: readonly string[];
}

export const OWNER_UPCOMING_SUPPORTING_MESSAGE =
  "This feature is not available yet. It is part of our planned Property25 owner tools.";

export const OWNER_FUTURE_CATEGORIES: readonly OwnerFutureCategoryMeta[] = [
  {
    id: "ai-intelligence",
    name: "AI & Intelligence",
    shortName: "AI & Intelligence",
    description:
      "Valuation exploration, listing writing assistance, pricing insights, and locality market research.",
    icon: "Sparkles",
    displayOrder: 1,
  },
  {
    id: "rental-management",
    name: "Rental Management",
    shortName: "Rental Management",
    description:
      "Tenant records, authorized rent collection, income tracking, agreements, and security deposits.",
    icon: "KeyRound",
    displayOrder: 2,
  },
  {
    id: "property-operations",
    name: "Property Operations",
    shortName: "Property Operations",
    description:
      "Maintenance coordination, property expenses, tax reminders, inspections, and service history.",
    icon: "Building2",
    displayOrder: 3,
  },
  {
    id: "documents-marketing",
    name: "Documents & Marketing",
    shortName: "Documents & Marketing",
    description:
      "Secure property documents, digital signing, branded brochures, virtual tours, and sharing pages.",
    icon: "FolderOpen",
    displayOrder: 4,
  },
  {
    id: "communication-automation",
    name: "Communication & Automation",
    shortName: "Communication & Automation",
    description:
      "Enquiry assistance, authorized WhatsApp and voice workflows, unified inbox, and calendar sync.",
    icon: "Bot",
    displayOrder: 5,
  },
  {
    id: "portfolio-finance",
    name: "Portfolio & Finance",
    shortName: "Portfolio & Finance",
    description:
      "Asset portfolio tracking, investment scenarios, ROI tools, loan records, and financial reports.",
    icon: "ChartNoAxesCombined",
    displayOrder: 6,
  },
] as const;

const OWNER_ROLES: readonly PlatformRoleType[] = ["OWNER", "SUPER_ADMIN"];

export const OWNER_FUTURE_FEATURE_REGISTRY: readonly OwnerFutureFeatureDefinition[] = [
  // ===========================================================================
  // CATEGORY 01 — AI & PROPERTY INTELLIGENCE (01–06)
  // ===========================================================================
  {
    id: "ai-property-valuation",
    name: "AI Property Valuation",
    shortName: "AI Property Valuation",
    category: "ai-intelligence",
    description:
      "A planned property intelligence tool designed to help owners explore estimated property values using relevant market information.",
    icon: "Scale",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Comparable property analysis",
      "Location-based valuation insights",
      "Estimated value ranges",
    ],
    displayOrder: 1,
    relatedAvailableFeature: "/dashboard/owner/tools",
    showInLockedNavigation: true,
    keywords: ["valuation", "avm", "estimate", "worth", "ai", "price"],
  },
  {
    id: "ai-listing-description",
    name: "AI Listing Description",
    shortName: "AI Listing Description",
    category: "ai-intelligence",
    description:
      "A planned writing assistant designed to help owners prepare professional property listing descriptions.",
    icon: "FilePenLine",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Property-specific description drafts",
      "Editable writing suggestions",
      "Category-specific listing content",
    ],
    displayOrder: 2,
    relatedAvailableFeature: "/dashboard/owner/properties",
    showInLockedNavigation: true,
    keywords: ["copy", "description", "writing", "draft", "ai"],
  },
  {
    id: "ai-photo-enhancement",
    name: "AI Photo Enhancement",
    shortName: "AI Photo Enhancement",
    category: "ai-intelligence",
    description:
      "A planned photo enhancement workspace designed to improve listing image presentation while preserving accurate property representation.",
    icon: "ImagePlus",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Lighting and image clarity improvements",
      "Image quality suggestions",
      "Listing photograph optimization",
    ],
    displayOrder: 3,
    relatedAvailableFeature: "/dashboard/owner/properties",
    showInLockedNavigation: true,
    keywords: ["photo", "image", "lighting", "clarity", "gallery", "ai"],
  },
  {
    id: "smart-pricing-recommendations",
    name: "Smart Pricing Recommendations",
    shortName: "Smart Pricing",
    category: "ai-intelligence",
    description:
      "A planned pricing intelligence workspace designed to help owners evaluate asking prices using relevant available market information.",
    icon: "BadgeIndianRupee",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Comparable listing insights",
      "Price range exploration",
      "Pricing adjustment suggestions",
    ],
    displayOrder: 4,
    relatedAvailableFeature: "/dashboard/owner/analytics",
    showInLockedNavigation: true,
    keywords: ["pricing", "asking price", "recommendation", "market"],
  },
  {
    id: "local-market-intelligence",
    name: "Local Market Intelligence",
    shortName: "Local Market Insights",
    category: "ai-intelligence",
    description:
      "A planned locality research workspace designed to help owners understand available property market trends.",
    icon: "MapPinned",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Local price trends",
      "Historical market information",
      "Property demand indicators where reliable data exists",
    ],
    displayOrder: 5,
    relatedAvailableFeature: "/dashboard/owner/analytics",
    showInLockedNavigation: true,
    keywords: ["locality", "trends", "market", "demand", "neighborhood"],
  },
  {
    id: "comparable-property-analysis",
    name: "Comparable Property Analysis",
    shortName: "Comparable Properties",
    category: "ai-intelligence",
    description:
      "A planned comparison workspace for evaluating similar properties using relevant property characteristics and available market data.",
    icon: "GitCompareArrows",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Comparable property discovery",
      "Price and area comparison",
      "Property feature comparison",
    ],
    displayOrder: 6,
    relatedAvailableFeature: "/dashboard/owner/analytics",
    showInLockedNavigation: true,
    keywords: ["comps", "compare", "similar", "benchmark", "sqft"],
  },

  // ===========================================================================
  // CATEGORY 02 — RENTAL & TENANT MANAGEMENT (07–13)
  // ===========================================================================
  {
    id: "tenant-management",
    name: "Tenant Management",
    shortName: "Tenant Management",
    category: "rental-management",
    description:
      "A planned workspace for organizing tenant information and rental property relationships.",
    icon: "Users",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Tenant profiles",
      "Tenancy records",
      "Lease-related information",
    ],
    displayOrder: 7,
    showInLockedNavigation: true,
    keywords: ["tenant", "lease", "renter", "occupancy"],
  },
  {
    id: "online-rent-collection",
    name: "Online Rent Collection",
    shortName: "Online Rent Collection",
    category: "rental-management",
    description:
      "A planned payment workspace for managing rental payments through authorized payment infrastructure.",
    icon: "Wallet",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Rent payment requests",
      "Payment status tracking",
      "Rental payment records",
    ],
    displayOrder: 8,
    showInLockedNavigation: true,
    keywords: ["rent", "collection", "upi", "payment", "payout"],
  },
  {
    id: "rental-income-tracker",
    name: "Rental Income Tracker",
    shortName: "Rental Income Tracker",
    category: "rental-management",
    description:
      "A planned financial workspace for organizing actual rental income records.",
    icon: "TrendingUp",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Monthly rental income tracking",
      "Property-wise income summaries",
      "Historical rental payment reports",
    ],
    displayOrder: 9,
    relatedAvailableFeature: "/dashboard/owner/tools",
    showInLockedNavigation: true,
    keywords: ["income", "rent", "ledger", "cashflow"],
  },
  {
    id: "rent-reminders",
    name: "Rent Reminders",
    shortName: "Rent Reminders",
    category: "rental-management",
    description:
      "A planned reminder system for helping owners manage upcoming rental payment dates.",
    icon: "BellRing",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Rent due date management",
      "Configurable reminders",
      "Payment follow-up organization",
    ],
    displayOrder: 10,
    showInLockedNavigation: true,
    keywords: ["reminders", "due date", "rent", "alerts"],
  },
  {
    id: "rental-agreement-generator",
    name: "Rental Agreement Generator",
    shortName: "Rental Agreements",
    category: "rental-management",
    description:
      "A planned document workspace for preparing rental agreement drafts.",
    icon: "FileSignature",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Editable agreement templates",
      "Property and tenancy information",
      "Document preparation",
    ],
    displayOrder: 11,
    showInLockedNavigation: true,
    keywords: ["agreement", "lease", "template", "contract"],
  },
  {
    id: "tenant-verification",
    name: "Tenant Verification",
    shortName: "Tenant Verification",
    category: "rental-management",
    description:
      "A planned verification workflow designed to support authorized tenant identity and document checks.",
    icon: "ShieldCheck",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Consent-based verification requests",
      "Document submission",
      "Verification status tracking",
    ],
    displayOrder: 12,
    showInLockedNavigation: true,
    keywords: ["kyc", "verification", "screening", "tenant"],
  },
  {
    id: "security-deposit-management",
    name: "Security Deposit Management",
    shortName: "Security Deposits",
    category: "rental-management",
    description:
      "A planned workspace for organizing rental security deposit records.",
    icon: "Vault",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Deposit records",
      "Deposit adjustment tracking",
      "Deposit return history",
    ],
    displayOrder: 13,
    showInLockedNavigation: true,
    keywords: ["deposit", "security", "refund", "deductions"],
  },

  // ===========================================================================
  // CATEGORY 03 — PROPERTY OPERATIONS (14–19)
  // ===========================================================================
  {
    id: "maintenance-management",
    name: "Maintenance Management",
    shortName: "Maintenance Requests",
    category: "property-operations",
    description:
      "A planned workspace for organizing property repairs and maintenance requests.",
    icon: "Wrench",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Maintenance requests",
      "Task status tracking",
      "Repair history",
    ],
    displayOrder: 14,
    showInLockedNavigation: true,
    keywords: ["maintenance", "repairs", "tickets", "upkeep"],
  },
  {
    id: "property-expense-tracker",
    name: "Property Expense Tracker",
    shortName: "Expense Tracker",
    category: "property-operations",
    description:
      "A planned financial organization tool for tracking property-related expenses.",
    icon: "Receipt",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Expense categories",
      "Property-wise expense records",
      "Expense summaries",
    ],
    displayOrder: 15,
    showInLockedNavigation: true,
    keywords: ["expense", "society", "dues", "bills", "costs"],
  },
  {
    id: "property-tax-reminders",
    name: "Property Tax Reminders",
    shortName: "Property Tax Reminders",
    category: "property-operations",
    description:
      "A planned reminder workspace for organizing property tax-related dates and records.",
    icon: "CalendarClock",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Owner-configured due dates",
      "Reminder preferences",
      "Tax payment record organization",
    ],
    displayOrder: 16,
    showInLockedNavigation: true,
    keywords: ["tax", "municipal", "due date", "reminders"],
  },
  {
    id: "property-inspections",
    name: "Property Inspections",
    shortName: "Property Inspections",
    category: "property-operations",
    description:
      "A planned workspace for organizing property inspections and condition records.",
    icon: "ClipboardCheck",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Inspection scheduling",
      "Property condition checklists",
      "Inspection reports",
    ],
    displayOrder: 17,
    showInLockedNavigation: true,
    keywords: ["inspection", "checklist", "handover", "condition"],
  },
  {
    id: "service-provider-marketplace",
    name: "Service Provider Marketplace",
    shortName: "Service Providers",
    category: "property-operations",
    description:
      "A planned discovery workspace for finding relevant property maintenance and professional services.",
    icon: "HardHat",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Service provider discovery",
      "Service request management",
      "Provider information",
    ],
    displayOrder: 18,
    showInLockedNavigation: true,
    keywords: ["vendors", "painters", "contractors", "services"],
  },
  {
    id: "maintenance-history",
    name: "Maintenance History",
    shortName: "Maintenance History",
    category: "property-operations",
    description:
      "A planned record management workspace for reviewing historical property maintenance activities.",
    icon: "History",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Repair records",
      "Maintenance timelines",
      "Property-wise maintenance history",
    ],
    displayOrder: 19,
    showInLockedNavigation: true,
    keywords: ["history", "repairs", "log", "timeline"],
  },

  // ===========================================================================
  // CATEGORY 04 — DOCUMENTS & MARKETING (20–25)
  // ===========================================================================
  {
    id: "property-document-vault",
    name: "Property Document Vault",
    shortName: "Document Vault",
    category: "documents-marketing",
    description:
      "A planned secure workspace for organizing important property-related documents.",
    icon: "FolderLock",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Document organization",
      "Property-wise folders",
      "Controlled document access",
    ],
    displayOrder: 20,
    showInLockedNavigation: true,
    keywords: ["vault", "documents", "deed", "noc", "records"],
  },
  {
    id: "digital-document-signing",
    name: "Digital Document Signing",
    shortName: "Digital Signing",
    category: "documents-marketing",
    description:
      "A planned document workflow for supporting authorized electronic signing processes.",
    icon: "PenTool",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Signature requests",
      "Document status tracking",
      "Signed document organization",
    ],
    displayOrder: 21,
    showInLockedNavigation: true,
    keywords: ["esign", "signing", "signature", "documents"],
  },
  {
    id: "professional-brochure-generator",
    name: "Professional Brochure Generator",
    shortName: "Brochure Generator",
    category: "documents-marketing",
    description:
      "A planned marketing tool for preparing professional property brochures.",
    icon: "BookOpen",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Branded property layouts",
      "Property photograph integration",
      "Downloadable brochure preparation",
    ],
    displayOrder: 22,
    relatedAvailableFeature: "/dashboard/owner/properties",
    showInLockedNavigation: true,
    keywords: ["brochure", "pdf", "flyer", "marketing"],
  },
  {
    id: "360-virtual-tours",
    name: "360 Degree Virtual Tours",
    shortName: "360° Virtual Tours",
    category: "documents-marketing",
    description:
      "A planned media workspace for creating and managing immersive property viewing experiences.",
    icon: "Orbit",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Panoramic media organization",
      "Virtual property walkthroughs",
      "Interactive viewing experiences",
    ],
    displayOrder: 23,
    relatedAvailableFeature: "/dashboard/owner/properties",
    showInLockedNavigation: true,
    keywords: ["360", "virtual", "tour", "panorama", "walkthrough"],
  },
  {
    id: "property-sharing-microsite",
    name: "Property Sharing Microsite",
    shortName: "Sharing Microsite",
    category: "documents-marketing",
    description:
      "A planned marketing workspace for creating dedicated property presentation pages.",
    icon: "Globe",
    status: "partial",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Property-focused presentation",
      "Shareable property links",
      "Branded listing layouts",
    ],
    existingRoute: "/dashboard/owner/properties",
    existingRouteLabel: "Open My Properties",
    existingCapabilitiesSummary:
      "Published properties already have live public Property25 listing pages and owner previews; customizable standalone sharing microsites are planned.",
    displayOrder: 24,
    relatedAvailableFeature: "/dashboard/owner/properties",
    showInLockedNavigation: true,
    keywords: ["microsite", "share", "landing page", "link"],
  },
  {
    id: "social-media-marketing-studio",
    name: "Social Media Marketing Studio",
    shortName: "Social Media Studio",
    category: "documents-marketing",
    description:
      "A planned content workspace for preparing property marketing material for social platforms.",
    icon: "Share2",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Property post templates",
      "Editable marketing captions",
      "Branded promotional content",
    ],
    displayOrder: 25,
    showInLockedNavigation: true,
    keywords: ["social", "instagram", "posts", "marketing", "templates"],
  },

  // ===========================================================================
  // CATEGORY 05 — COMMUNICATION & AUTOMATION (26–32)
  // ===========================================================================
  {
    id: "ai-enquiry-assistant",
    name: "AI Enquiry Assistant",
    shortName: "AI Enquiry Assistant",
    category: "communication-automation",
    description:
      "A planned communication assistant designed to help owners organize buyer enquiries and prepare responses.",
    icon: "MessageSquareText",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Enquiry summaries",
      "Editable response suggestions",
      "Buyer interaction organization",
    ],
    displayOrder: 26,
    relatedAvailableFeature: "/dashboard/owner/enquiries",
    showInLockedNavigation: true,
    keywords: ["ai", "enquiry", "reply", "assistant", "buyer"],
  },
  {
    id: "automated-voice-calling-agent",
    name: "Automated Voice Calling Agent",
    shortName: "Voice Calling Agent",
    category: "communication-automation",
    description:
      "A planned voice communication capability for authorized property-related interactions.",
    icon: "PhoneCall",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Consent-based calling workflows",
      "Configurable communication scripts",
      "Authorized interaction records",
    ],
    displayOrder: 27,
    showInLockedNavigation: true,
    keywords: ["voice", "calling", "phone", "agent", "automation"],
  },
  {
    id: "whatsapp-business-automation",
    name: "WhatsApp Business Automation",
    shortName: "WhatsApp Automation",
    category: "communication-automation",
    description:
      "A planned communication workspace for managing authorized WhatsApp Business interactions.",
    icon: "MessageCircle",
    status: "partial",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Approved message templates",
      "Consent-based communication workflows",
      "Message organization",
    ],
    existingRoute: "/dashboard/owner/enquiries",
    existingRouteLabel: "Open Buyer Enquiries",
    existingCapabilitiesSummary:
      "Manual click-to-WhatsApp replies for consenting buyers are already live inside Buyer Enquiries; automated WhatsApp Business API templates are planned.",
    displayOrder: 28,
    relatedAvailableFeature: "/dashboard/owner/enquiries",
    showInLockedNavigation: true,
    keywords: ["whatsapp", "waba", "templates", "messaging", "automation"],
  },
  {
    id: "unified-communication-inbox",
    name: "Unified Communication Inbox",
    shortName: "Unified Inbox",
    category: "communication-automation",
    description:
      "A planned workspace for organizing supported buyer communication channels in one place.",
    icon: "Inbox",
    status: "partial",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Centralized conversations",
      "Property-specific communication",
      "Interaction history",
    ],
    existingRoute: "/dashboard/owner/enquiries",
    existingRouteLabel: "Open Buyer Enquiries",
    existingCapabilitiesSummary:
      "Direct Property25 buyer enquiries and site visit messages are live today in Buyer Enquiries; multi-channel inbox synchronization is planned.",
    displayOrder: 29,
    relatedAvailableFeature: "/dashboard/owner/enquiries",
    showInLockedNavigation: true,
    keywords: ["inbox", "messages", "omnichannel", "conversations"],
  },
  {
    id: "automated-follow-ups",
    name: "Automated Follow-ups",
    shortName: "Automated Follow-ups",
    category: "communication-automation",
    description:
      "A planned workflow system designed to help owners organize authorized buyer follow-up activities.",
    icon: "Repeat",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Follow-up scheduling",
      "Configurable reminders",
      "Follow-up history",
    ],
    displayOrder: 30,
    relatedAvailableFeature: "/dashboard/owner/enquiries",
    showInLockedNavigation: true,
    keywords: ["follow-up", "reminders", "workflow", "automation"],
  },
  {
    id: "online-appointment-booking",
    name: "Online Appointment Booking",
    shortName: "Appointment Booking",
    category: "communication-automation",
    description:
      "A planned booking workspace for managing property visit availability and appointment requests.",
    icon: "CalendarCheck",
    status: "partial",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Availability configuration",
      "Buyer booking requests",
      "Appointment management",
    ],
    existingRoute: "/dashboard/owner/enquiries?tab=visits",
    existingRouteLabel: "Open Site Visits",
    existingCapabilitiesSummary:
      "Buyers can already request site visits and you can confirm or reschedule them under Buyer Enquiries → Site Visits; self-serve availability slot calendars are planned.",
    displayOrder: 31,
    relatedAvailableFeature: "/dashboard/owner/enquiries?tab=visits",
    showInLockedNavigation: true,
    keywords: ["appointment", "booking", "site visit", "slots", "schedule"],
  },
  {
    id: "calendar-synchronization",
    name: "Calendar Synchronization",
    shortName: "Calendar Sync",
    category: "communication-automation",
    description:
      "A planned integration capability for connecting supported property appointments with external calendars.",
    icon: "CalendarSync",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Authorized calendar connections",
      "Appointment synchronization",
      "Calendar event organization",
    ],
    displayOrder: 32,
    relatedAvailableFeature: "/dashboard/owner/enquiries?tab=visits",
    showInLockedNavigation: true,
    keywords: ["calendar", "google calendar", "sync", "appointments"],
  },

  // ===========================================================================
  // CATEGORY 06 — PORTFOLIO & FINANCE (33–38)
  // ===========================================================================
  {
    id: "property-portfolio-tracker",
    name: "Property Portfolio Tracker",
    shortName: "Portfolio Tracker",
    category: "portfolio-finance",
    description:
      "A planned portfolio workspace for organizing multiple property assets and their associated information.",
    icon: "Briefcase",
    status: "partial",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Portfolio overview",
      "Property-wise asset records",
      "Portfolio performance summaries",
    ],
    existingRoute: "/dashboard/owner/analytics",
    existingRouteLabel: "Open Listing Performance",
    existingCapabilitiesSummary:
      "Your live listing portfolio summary and cross-property view/enquiry comparison are already operational in Listing Performance; private asset equity tracking is planned.",
    displayOrder: 33,
    relatedAvailableFeature: "/dashboard/owner/analytics",
    showInLockedNavigation: true,
    keywords: ["portfolio", "assets", "holdings", "tracker"],
  },
  {
    id: "advanced-investment-analytics",
    name: "Advanced Investment Analytics",
    shortName: "Investment Analytics",
    category: "portfolio-finance",
    description:
      "A planned analytical workspace for exploring property investment scenarios using relevant available data.",
    icon: "LineChart",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Investment comparisons",
      "Financial scenario analysis",
      "Historical performance reporting",
    ],
    displayOrder: 34,
    relatedAvailableFeature: "/dashboard/owner/analytics",
    showInLockedNavigation: true,
    keywords: ["investment", "irr", "analytics", "scenarios"],
  },
  {
    id: "property-roi-calculator",
    name: "Property ROI Calculator",
    shortName: "Property ROI Calculator",
    category: "portfolio-finance",
    description:
      "A planned calculation tool for evaluating property investment scenarios using owner-provided assumptions.",
    icon: "Calculator",
    status: "partial",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Cost and income inputs",
      "Estimated return calculations",
      "Scenario comparisons",
    ],
    existingRoute: "/dashboard/owner/tools",
    existingRouteLabel: "Open Property Tools",
    existingCapabilitiesSummary:
      "Rental Yield, Home Loan EMI, Buying Cost, Stamp Duty, Affordability, and Land Area calculators are live today in Property Tools; a dedicated multi-year ROI scenario calculator is planned.",
    displayOrder: 35,
    relatedAvailableFeature: "/dashboard/owner/tools",
    showInLockedNavigation: true,
    keywords: ["roi", "calculator", "return", "yield"],
  },
  {
    id: "property-loan-management",
    name: "Property Loan Management",
    shortName: "Loan Management",
    category: "portfolio-finance",
    description:
      "A planned organization workspace for managing existing property loan information.",
    icon: "Landmark",
    status: "coming-soon",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Loan record organization",
      "Repayment schedule tracking",
      "Loan-related reminders",
    ],
    displayOrder: 36,
    relatedAvailableFeature: "/dashboard/owner/tools",
    showInLockedNavigation: true,
    keywords: ["loan", "emi", "mortgage", "repayment"],
  },
  {
    id: "financial-reports",
    name: "Financial Reports",
    shortName: "Financial Reports",
    category: "portfolio-finance",
    description:
      "A planned reporting workspace for organizing actual property-related financial records.",
    icon: "FileSpreadsheet",
    status: "partial",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Income and expense summaries",
      "Property-wise financial reporting",
      "Supported report exports",
    ],
    existingRoute: "/dashboard/owner/payments",
    existingRouteLabel: "Open Listing Plan & Payments",
    existingCapabilitiesSummary:
      "Verified Razorpay payment acknowledgements and non-PII traffic CSV exports are live today; consolidated property income and expense financial reports are planned.",
    displayOrder: 37,
    relatedAvailableFeature: "/dashboard/owner/payments",
    showInLockedNavigation: true,
    keywords: ["financial", "reports", "statements", "export", "tax"],
  },
  {
    id: "multi-property-management",
    name: "Multi-Property Management",
    shortName: "Multi-Property Ops",
    category: "portfolio-finance",
    description:
      "A planned advanced workspace for coordinating property operations across a larger portfolio.",
    icon: "Layers",
    status: "partial",
    allowedRoles: OWNER_ROLES,
    plannedCapabilities: [
      "Portfolio-wide organization",
      "Cross-property management workflows",
      "Consolidated property summaries",
    ],
    existingRoute: "/dashboard/owner/properties",
    existingRouteLabel: "Open My Properties",
    existingCapabilitiesSummary:
      "You can already post, edit, filter, and compare multiple property listings in My Properties; cross-property operations and co-owner delegate workflows are planned.",
    displayOrder: 38,
    relatedAvailableFeature: "/dashboard/owner/properties",
    showInLockedNavigation: true,
    keywords: ["multi-property", "portfolio", "bulk", "delegate", "operations"],
  },
] as const;

/* ============================================================================
 * Typed Registry Selectors & Governance Helpers
 * ============================================================================ */

const FEATURE_BY_ID = new Map<OwnerFutureFeatureId, OwnerFutureFeatureDefinition>(
  OWNER_FUTURE_FEATURE_REGISTRY.map((feature) => [feature.id, feature])
);

const CATEGORY_BY_ID = new Map<OwnerFutureCategoryId, OwnerFutureCategoryMeta>(
  OWNER_FUTURE_CATEGORIES.map((category) => [category.id, category])
);

export function getOwnerFutureFeatureById(
  id: OwnerFutureFeatureId
): OwnerFutureFeatureDefinition {
  const found = FEATURE_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown owner future feature id: ${id}`);
  }
  return found;
}

export function getOwnerFutureCategoryMeta(
  categoryId: OwnerFutureCategoryId
): OwnerFutureCategoryMeta {
  const found = CATEGORY_BY_ID.get(categoryId);
  if (!found) {
    throw new Error(`Unknown owner future category id: ${categoryId}`);
  }
  return found;
}

export function getOwnerFutureFeaturesByCategory(
  categoryId: OwnerFutureCategoryId
): OwnerFutureFeatureDefinition[] {
  return OWNER_FUTURE_FEATURE_REGISTRY.filter(
    (f) => f.category === categoryId && f.showInLockedNavigation
  ).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getOwnerLockedNavigationFeatures(): OwnerFutureFeatureDefinition[] {
  return OWNER_FUTURE_FEATURE_REGISTRY.filter((f) => f.showInLockedNavigation).sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
}

export function getOwnerFeaturesByStatus(
  status: OwnerFeatureStatus
): OwnerFutureFeatureDefinition[] {
  return OWNER_FUTURE_FEATURE_REGISTRY.filter((f) => f.status === status).sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
}

export function isOwnerFeatureAvailable(id: OwnerFutureFeatureId): boolean {
  return getOwnerFutureFeatureById(id).status === "available";
}

export function isOwnerFeatureComingSoon(id: OwnerFutureFeatureId): boolean {
  return getOwnerFutureFeatureById(id).status === "coming-soon";
}

export function isOwnerFeaturePartial(id: OwnerFutureFeatureId): boolean {
  return getOwnerFutureFeatureById(id).status === "partial";
}

export function canRoleDiscoverOwnerFutureFeature(
  feature: OwnerFutureFeatureDefinition,
  roles: readonly PlatformRoleType[]
): boolean {
  return feature.allowedRoles.some((role) => roles.includes(role));
}

export function getOwnerFutureFeatureCounts() {
  const total = OWNER_FUTURE_FEATURE_REGISTRY.length;
  const available = getOwnerFeaturesByStatus("available").length;
  const comingSoon = getOwnerFeaturesByStatus("coming-soon").length;
  const partial = getOwnerFeaturesByStatus("partial").length;
  const restricted = getOwnerFeaturesByStatus("restricted").length;
  const lockedInSidebar = getOwnerLockedNavigationFeatures().length;
  return {
    total,
    available,
    comingSoon,
    partial,
    restricted,
    lockedInSidebar,
  };
}
