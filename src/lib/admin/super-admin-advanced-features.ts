import type { PermissionCode } from "@/lib/auth/rbac";
import {
  ADMIN_AND_SUPER_ROLES,
  MODERATION_ROLES,
  SUPER_ADMIN_ONLY_ROLES,
  SUPPORT_ROLES,
  type AdminCategoryId,
  type AdminImplementationPriority,
  type AdminPanelDefinition,
  type AdminPanelIconName,
} from "./super-admin-registry-types";
import type { PlatformRoleType } from "@/types";

interface AdvancedFeatureSeed {
  id: string;
  name: string;
  shortName?: string;
  category: AdminCategoryId;
  description: string;
  icon: AdminPanelIconName;
  status?: "AVAILABLE" | "COMING_SOON" | "PARTIAL";
  requiredPermissions: readonly PermissionCode[];
  allowedRoles: readonly PlatformRoleType[];
  existingRoute?: string;
  existingRouteLabel?: string;
  existingCapabilitiesSummary?: string;
  plannedCapabilities: readonly [string, string, string];
  implementationPriority: AdminImplementationPriority;
  relatedFeature?: string;
  keywords: readonly string[];
}

const ADVANCED_SEEDS: readonly AdvancedFeatureSeed[] = [
  // ===========================================================================
  // CATEGORY 12 — AI COMMAND CENTER (8)
  // ===========================================================================
  {
    id: "adv-ai-platform-assistant",
    name: "AI Platform Assistant",
    category: "ai-command-center",
    description:
      "A planned internal AI operations assistant to help Super Admins summarize moderation queues, audit trends, and platform tickets.",
    icon: "Bot",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Natural-language operational queue summaries",
      "Read-only audit and policy lookup assistance",
      "Human-approved workflow draft suggestions",
    ],
    implementationPriority: "P2",
    relatedFeature: "ai_chatbot",
    keywords: ["ai", "assistant", "copilot", "summaries"],
  },
  {
    id: "adv-ai-property-verification",
    name: "AI Property Verification",
    category: "ai-command-center",
    description:
      "A planned computer-vision and metadata pre-check workspace assisting human moderators with listing completeness verification.",
    icon: "CheckCircle2",
    requiredPermissions: ["property:moderate"],
    allowedRoles: MODERATION_ROLES,
    plannedCapabilities: [
      "Image clarity and watermark screening indicators",
      "Specification consistency pre-checks",
      "Human moderator decision support queues",
    ],
    implementationPriority: "P1",
    keywords: ["ai", "verification", "listing check", "moderation"],
  },
  {
    id: "adv-ai-fraud-detection",
    name: "AI Fraud Detection",
    category: "ai-command-center",
    description:
      "A planned risk-intelligence workspace surfacing anomalous account, pricing, and enquiry signals strictly for human investigation.",
    icon: "ShieldAlert",
    requiredPermissions: ["admin:suspend_users"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Suspicious activity indicators",
      "Risk review workflows",
      "Human investigation support",
    ],
    implementationPriority: "P1",
    keywords: ["fraud", "risk", "anomaly", "trust", "ai"],
  },
  {
    id: "adv-ai-lead-scoring",
    name: "AI Lead Scoring",
    category: "ai-command-center",
    description:
      "A planned buyer-intent prioritization model scoring enquiry completeness and verification signals transparently.",
    icon: "Target",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Explainable enquiry intent indicators",
      "Budget and locality match signals",
      "Calibrated priority review controls",
    ],
    implementationPriority: "P2",
    relatedFeature: "ai_property_matching",
    keywords: ["lead scoring", "intent", "ai", "prioritization"],
  },
  {
    id: "adv-ai-property-valuation",
    name: "AI Property Valuation",
    category: "ai-command-center",
    description:
      "A planned valuation calibration console for governing automated locality benchmarks and pricing confidence bounds.",
    icon: "Scale",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Locality price-per-sqft model governance",
      "Outlier and confidence interval inspection",
      "Circle-rate benchmark alignment controls",
    ],
    implementationPriority: "P2",
    keywords: ["avm", "valuation", "pricing model", "ai"],
  },
  {
    id: "adv-ai-content-moderation",
    name: "AI Content Moderation",
    category: "ai-command-center",
    description:
      "A planned text and media safety review workspace flagging prohibited claims, off-platform spam, and policy violations for human review.",
    icon: "Flag",
    requiredPermissions: ["moderation:review_queue"],
    allowedRoles: MODERATION_ROLES,
    plannedCapabilities: [
      "Prohibited keyword and spam flagging",
      "Image policy pre-screening cues",
      "Human moderator override and audit logs",
    ],
    implementationPriority: "P1",
    keywords: ["content moderation", "safety", "spam", "ai"],
  },
  {
    id: "adv-ai-market-predictions",
    name: "AI Market Predictions",
    category: "ai-command-center",
    description:
      "A planned macro real-estate research workspace analyzing historical inventory and locality demand patterns without speculative promises.",
    icon: "Radar",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Historical city demand shift tracking",
      "Supply-gap corridor identification",
      "Research methodology transparency logs",
    ],
    implementationPriority: "P3",
    keywords: ["market predictions", "forecast", "corridors", "ai"],
  },
  {
    id: "adv-ai-business-intelligence",
    name: "AI Business Intelligence",
    category: "ai-command-center",
    description:
      "A planned executive insights layer synthesizing platform conversion bottlenecks, listing health, and operational anomalies.",
    icon: "Sparkles",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Automated weekly operational digest drafts",
      "Anomaly detection across core KPIs",
      "Drill-down links to verified source tables",
    ],
    implementationPriority: "P3",
    keywords: ["bi", "intelligence", "executive", "ai"],
  },

  // ===========================================================================
  // CATEGORY 13 — MARKETING AND GROWTH (10)
  // ===========================================================================
  {
    id: "adv-email-campaigns",
    name: "Email Campaigns",
    category: "marketing-growth",
    description:
      "A planned outbound email workspace for sending consent-verified property alerts, newsletters, and owner updates.",
    icon: "Mail",
    requiredPermissions: ["admin:manage_cms_content"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Consent-verified audience email broadcasts",
      "Responsive brand-compliant templates",
      "Bounce, unsubscribe, and delivery reporting",
    ],
    implementationPriority: "P2",
    keywords: ["email", "campaigns", "newsletter", "broadcast"],
  },
  {
    id: "adv-whatsapp-campaigns",
    name: "WhatsApp Campaigns",
    category: "marketing-growth",
    description:
      "A planned Meta-approved WhatsApp Business broadcast console strictly scoped to opted-in recipients.",
    icon: "MessageCircle",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Approved communication templates",
      "Consent-based audience selection",
      "Campaign reporting",
    ],
    implementationPriority: "P1",
    relatedFeature: "whatsapp_automation",
    keywords: ["whatsapp", "campaigns", "waba", "templates"],
  },
  {
    id: "adv-sms-campaigns",
    name: "SMS Campaigns",
    category: "marketing-growth",
    description:
      "A planned DLT-registered SMS messaging workspace for transactional updates and opt-in promotional announcements.",
    icon: "Send",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "TRAI DLT template ID management",
      "DND and consent filtering enforcement",
      "Carrier delivery status tracking",
    ],
    implementationPriority: "P3",
    keywords: ["sms", "dlt", "trai", "campaigns"],
  },
  {
    id: "adv-push-notification-campaigns",
    name: "Push Notification Campaigns",
    shortName: "Push Campaigns",
    category: "marketing-growth",
    description:
      "A planned web and mobile push engagement workspace for delivering saved-search and price-drop alerts.",
    icon: "Bell",
    requiredPermissions: ["admin:manage_cms_content"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Opt-in device notification targeting",
      "Quiet-hours and frequency cap enforcement",
      "Click-through engagement reporting",
    ],
    implementationPriority: "P2",
    keywords: ["push", "notifications", "mobile", "alerts"],
  },
  {
    id: "adv-marketing-automation",
    name: "Marketing Automation",
    category: "marketing-growth",
    description:
      "A planned lifecycle journey builder coordinating onboarding nudges, draft-completion reminders, and renewal notices.",
    icon: "Workflow",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Event-triggered onboarding sequences",
      "Consent and suppression rule enforcement",
      "Step-by-step journey completion metrics",
    ],
    implementationPriority: "P2",
    keywords: ["automation", "journeys", "drip", "lifecycle"],
  },
  {
    id: "adv-referral-management",
    name: "Referral Management",
    category: "marketing-growth",
    description:
      "A planned referral program manager tracking verified owner and broker invitations with anti-abuse safeguards.",
    icon: "Share2",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Referral code generation and attribution",
      "Duplicate and self-referral abuse checks",
      "Audited reward fulfillment logs",
    ],
    implementationPriority: "P3",
    keywords: ["referrals", "invites", "growth", "rewards"],
  },
  {
    id: "adv-affiliate-management",
    name: "Affiliate Management",
    category: "marketing-growth",
    description:
      "A planned partner attribution workspace managing approved real-estate publisher links and performance tracking.",
    icon: "HeartHandshake",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Approved affiliate partner onboarding",
      "UTM and referral attribution tracking",
      "Transparent commission review statements",
    ],
    implementationPriority: "P3",
    keywords: ["affiliate", "partners", "attribution", "growth"],
  },
  {
    id: "adv-coupon-discount-management",
    name: "Coupon and Discount Management",
    shortName: "Coupons & Discounts",
    category: "marketing-growth",
    description:
      "A planned promotional code engine governing redemption limits, eligible customer segments, and expiry windows.",
    icon: "Percent",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Percentage and flat-INR coupon rules",
      "Role and minimum-order eligibility guards",
      "Redemption caps and audit logs",
    ],
    implementationPriority: "P2",
    keywords: ["coupons", "discounts", "promo codes", "offers"],
  },
  {
    id: "adv-campaign-analytics",
    name: "Campaign Analytics",
    category: "marketing-growth",
    description:
      "A planned attribution dashboard comparing campaign reach, engagement, and verified listing or enquiry outcomes.",
    icon: "PieChart",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Channel-level campaign attribution metrics",
      "Unsubscribe and opt-out monitoring",
      "Verified cost-per-acquisition summaries",
    ],
    implementationPriority: "P2",
    keywords: ["campaign analytics", "attribution", "roi", "marketing"],
  },
  {
    id: "adv-audience-segmentation",
    name: "Audience Segmentation",
    category: "marketing-growth",
    description:
      "A planned rule-based audience builder grouping opted-in accounts by city, role, and verified marketplace activity.",
    icon: "Users",
    requiredPermissions: ["admin:view_users"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "City, role, and activity segment rules",
      "Strict marketing consent filtering",
      "Dynamic audience count previews",
    ],
    implementationPriority: "P2",
    keywords: ["segments", "audiences", "targeting", "cohorts"],
  },

  // ===========================================================================
  // CATEGORY 14 — COMMUNICATION CENTER (7)
  // ===========================================================================
  {
    id: "adv-automated-voice-calling-agent",
    name: "Automated Voice Calling Agent",
    shortName: "Voice Calling Agent",
    category: "communication-center",
    description:
      "A planned voice operations console for governing strictly consented, TRAI-compliant automated qualification calls.",
    icon: "PhoneCall",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Authorized calling workflows",
      "Configurable scripts",
      "Interaction history",
    ],
    implementationPriority: "P3",
    relatedFeature: "ai_voice_calling",
    keywords: ["voice", "calling", "ai agent", "telephony"],
  },
  {
    id: "adv-ai-customer-support-agent",
    name: "AI Customer Support Agent",
    shortName: "AI Support Agent",
    category: "communication-center",
    description:
      "A planned guided support assistant answering verified FAQ queries with seamless human support escalation.",
    icon: "Headphones",
    requiredPermissions: ["support:access_tickets"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Knowledge-base grounded FAQ guidance",
      "Instant human ticket handoff triggers",
      "Quality review and deflection logs",
    ],
    implementationPriority: "P2",
    relatedFeature: "ai_chatbot",
    keywords: ["ai support", "chatbot", "helpdesk", "assistant"],
  },
  {
    id: "adv-call-center-management",
    name: "Call Center Management",
    category: "communication-center",
    description:
      "A planned inbound and outbound operations workspace organizing support desk queues, agent shifts, and call outcomes.",
    icon: "PhoneCall",
    requiredPermissions: ["support:access_tickets"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Support desk queue routing rules",
      "Agent availability and shift rosters",
      "Callback SLA adherence tracking",
    ],
    implementationPriority: "P3",
    keywords: ["call center", "telephony", "queues", "support desk"],
  },
  {
    id: "adv-call-recording-analytics",
    name: "Call Recording and Analytics",
    shortName: "Call Analytics",
    category: "communication-center",
    description:
      "A planned quality-assurance archive for legally consented support call logs with strict retention and access audits.",
    icon: "Mic",
    requiredPermissions: ["admin:view_audit_logs"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Consent-verified call metadata logs",
      "Role-restricted QA playback auditing",
      "Automated retention expiry enforcement",
    ],
    implementationPriority: "P3",
    keywords: ["call recording", "qa", "telephony", "compliance"],
  },
  {
    id: "adv-unified-communication-inbox",
    name: "Unified Communication Inbox",
    shortName: "Unified Inbox",
    category: "communication-center",
    description:
      "A planned omnichannel desk uniting web enquiries, support tickets, email threads, and authorized WhatsApp chats.",
    icon: "Inbox",
    requiredPermissions: ["support:access_tickets"],
    allowedRoles: SUPPORT_ROLES,
    plannedCapabilities: [
      "Single thread view across supported channels",
      "Internal team collision prevention",
      "SLA response prioritization",
    ],
    implementationPriority: "P1",
    keywords: ["unified inbox", "omnichannel", "messages", "desk"],
  },
  {
    id: "adv-communication-templates",
    name: "Communication Templates",
    category: "communication-center",
    description:
      "Central governance of transactional email, in-app, and future WhatsApp/SMS templates with variable validation.",
    icon: "FileText",
    status: "PARTIAL",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    existingRoute: "/admin/notifications/templates",
    existingRouteLabel: "Open Notification Templates",
    existingCapabilitiesSummary:
      "Notification templates for platform email and in-app alerts are live today; multi-channel WhatsApp and DLT template approvals are planned.",
    plannedCapabilities: [
      "Versioned multi-channel message templates",
      "Mandatory compliance footer enforcement",
      "Live variable preview and testing",
    ],
    implementationPriority: "P1",
    relatedFeature: "admin_contact_and_essential_settings",
    keywords: ["templates", "notifications", "email", "messaging"],
  },
  {
    id: "adv-communication-automation",
    name: "Communication Automation",
    category: "communication-center",
    description:
      "A planned orchestration engine coordinating multi-channel transactional notices, retries, and quiet-hour policies.",
    icon: "Workflow",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Channel fallback and retry rules",
      "User preference and quiet-hours checks",
      "Delivery failure alerting",
    ],
    implementationPriority: "P2",
    keywords: ["communication automation", "routing", "orchestration"],
  },

  // ===========================================================================
  // CATEGORY 15 — ADVANCED CRM (8)
  // ===========================================================================
  {
    id: "adv-centralized-crm",
    name: "Centralized CRM",
    category: "advanced-crm",
    description:
      "Enterprise platform CRM unifying buyer journeys, advertiser accounts, enquiry timelines, and follow-up governance.",
    icon: "UsersRound",
    status: "PARTIAL",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    existingRoute: "/admin/enquiries",
    existingRouteLabel: "Open Admin CRM Inbox",
    existingCapabilitiesSummary:
      "Admin enquiry triage, masked contact reveal, and CRM settings are operational today; full multi-entity lifecycle CRM views are planned.",
    plannedCapabilities: [
      "360-degree buyer and advertiser interaction logs",
      "Cross-listing requirement linking",
      "Internal team ownership assignment",
    ],
    implementationPriority: "P1",
    relatedFeature: "advanced_crm_modules",
    keywords: ["crm", "centralized", "accounts", "relationships"],
  },
  {
    id: "adv-lead-distribution-engine",
    name: "Lead Distribution Engine",
    category: "advanced-crm",
    description:
      "A planned rule engine automating fair, transparent routing of eligible marketplace leads to verified brokers.",
    icon: "Repeat",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Configurable allocation rules",
      "Eligible broker matching",
      "Allocation history",
    ],
    implementationPriority: "P1",
    relatedFeature: "advanced_crm_modules",
    keywords: ["lead distribution", "routing", "round-robin", "allocation"],
  },
  {
    id: "adv-lead-quality-monitoring",
    name: "Lead Quality Monitoring",
    category: "advanced-crm",
    description:
      "A planned quality governance workspace auditing enquiry validity, spam spikes, and phone verification rates.",
    icon: "ShieldCheck",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Lead completeness review",
      "Duplicate lead indicators",
      "Lead quality reporting",
    ],
    implementationPriority: "P1",
    keywords: ["lead quality", "verification", "spam", "monitoring"],
  },
  {
    id: "adv-duplicate-lead-detection",
    name: "Duplicate Lead Detection",
    category: "advanced-crm",
    description:
      "A planned deduplication tool identifying repeat enquiries from the same buyer across short time windows.",
    icon: "CopyCheck",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Cross-property repeat enquiry matching",
      "Configurable deduplication time windows",
      "Clean merge and billing protection cues",
    ],
    implementationPriority: "P1",
    keywords: ["duplicate leads", "deduplication", "matching"],
  },
  {
    id: "adv-lead-scoring-rules",
    name: "Lead Scoring Rules",
    category: "advanced-crm",
    description:
      "A planned deterministic rule builder allowing Super Admins to weight verified mobile, budget clarity, and visit intent.",
    icon: "SlidersHorizontal",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Weighted rule definitions without black-box opacity",
      "Hot, warm, and standard threshold tuning",
      "Historical score distribution simulation",
    ],
    implementationPriority: "P2",
    keywords: ["scoring rules", "weights", "lead qualification"],
  },
  {
    id: "adv-sales-pipeline-management",
    name: "Sales Pipeline Management",
    shortName: "Sales Pipeline",
    category: "advanced-crm",
    description:
      "A planned platform-level pipeline oversight console monitoring stage progression across brokerage and builder sales.",
    icon: "Layers",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Standardized deal stage governance",
      "Stalled opportunity alerts",
      "Regional pipeline conversion visibility",
    ],
    implementationPriority: "P2",
    keywords: ["pipeline", "stages", "sales", "kanban"],
  },
  {
    id: "adv-broker-performance-ranking",
    name: "Broker Performance Ranking",
    shortName: "Broker Performance",
    category: "advanced-crm",
    description:
      "A planned merit-based broker scorecard measuring verified response time, listing accuracy, and customer feedback.",
    icon: "Award",
    requiredPermissions: ["admin:view_users"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Transparent response-time and accuracy metrics",
      "City-tier broker reliability benchmarks",
      "Quality coaching and compliance visibility",
    ],
    implementationPriority: "P2",
    keywords: ["broker ranking", "scorecard", "performance", "quality"],
  },
  {
    id: "adv-customer-lifecycle-management",
    name: "Customer Lifecycle Management",
    shortName: "Customer Lifecycle",
    category: "advanced-crm",
    description:
      "A planned retention workspace tracking home-seeker and property-owner milestones from signup through transaction closure.",
    icon: "HeartHandshake",
    requiredPermissions: ["admin:view_users"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Milestone tracking across seeker and owner journeys",
      "Dormant account re-engagement cues",
      "Satisfaction and support touchpoint history",
    ],
    implementationPriority: "P3",
    keywords: ["lifecycle", "retention", "milestones", "crm"],
  },

  // ===========================================================================
  // CATEGORY 16 — FINANCIAL OPERATIONS (8)
  // ===========================================================================
  {
    id: "adv-commission-management",
    name: "Commission Management",
    category: "financial-operations",
    description:
      "A planned commercial accounting workspace for recording approved developer or referral commission structures.",
    icon: "Percent",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Tiered partner commission schedules",
      "Milestone-based accrual tracking",
      "Audited approval before payout release",
    ],
    implementationPriority: "P2",
    keywords: ["commission", "brokerage", "deals", "finance"],
  },
  {
    id: "adv-broker-payouts",
    name: "Broker Payouts",
    category: "financial-operations",
    description:
      "A planned settlement ledger tracking KYC-verified partner payouts, TDS deductions, and bank transfer references.",
    icon: "Landmark",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "KYC-gated payout eligibility verification",
      "TDS calculation and settlement batch records",
      "Bank UTR reconciliation logs",
    ],
    implementationPriority: "P3",
    keywords: ["payouts", "settlements", "tds", "disbursements"],
  },
  {
    id: "adv-revenue-forecasting",
    name: "Revenue Forecasting",
    category: "financial-operations",
    description:
      "A planned financial planning workspace modeling renewal cohorts and listing volume scenarios from historical captures.",
    icon: "TrendingUp",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Historical renewal-rate baseline projections",
      "Editable growth scenario assumptions",
      "Variance tracking against actual captures",
    ],
    implementationPriority: "P3",
    keywords: ["forecasting", "planning", "projections", "revenue"],
  },
  {
    id: "adv-gst-and-tax-reports",
    name: "GST and Tax Reports",
    shortName: "GST & Tax Reports",
    category: "financial-operations",
    description:
      "A planned statutory accounting export center preparing GSTR-ready sales registers, HSN/SAC summaries, and credit notes.",
    icon: "FileSpreadsheet",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "State-wise CGST, SGST, and IGST registers",
      "B2B GSTIN vs. B2C invoice summaries",
      "Accountant-ready monthly CSV schedules",
    ],
    implementationPriority: "P1",
    keywords: ["gst", "tax", "gstr", "accounting", "compliance"],
  },
  {
    id: "adv-expense-management",
    name: "Expense Management",
    category: "financial-operations",
    description:
      "A planned internal finance tracker organizing cloud, marketing, payment gateway, and operational vendor costs.",
    icon: "Receipt",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Categorized platform operating expenses",
      "Vendor invoice reference tracking",
      "Department budget variance summaries",
    ],
    implementationPriority: "P3",
    keywords: ["expenses", "budgets", "opex", "finance"],
  },
  {
    id: "adv-profit-and-loss-reports",
    name: "Profit and Loss Reports",
    shortName: "Profit & Loss Reports",
    category: "financial-operations",
    description:
      "A planned executive financial statement view combining verified revenue collections with recorded operating expenses.",
    icon: "Calculator",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Monthly and quarterly P&L summaries",
      "Gateway fee and refund netting",
      "Exportable board reporting schedules",
    ],
    implementationPriority: "P3",
    keywords: ["p&l", "profit", "loss", "statements"],
  },
  {
    id: "adv-payment-reconciliation",
    name: "Payment Reconciliation",
    category: "financial-operations",
    description:
      "A planned financial verification workspace comparing internal payment orders against Razorpay settlement reports.",
    icon: "GitCompareArrows",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Payment record comparison",
      "Transaction mismatch identification",
      "Financial review workflows",
    ],
    implementationPriority: "P1",
    keywords: ["reconciliation", "settlements", "razorpay", "mismatch"],
  },
  {
    id: "adv-financial-audit-center",
    name: "Financial Audit Center",
    category: "financial-operations",
    description:
      "A planned read-only financial audit vault providing immutable order, refund, invoice, and settlement evidence packs.",
    icon: "FileLock2",
    requiredPermissions: ["admin:view_audit_logs", "admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Immutable financial ledger verification",
      "Auditor-scoped read-only evidence exports",
      "Discrepancy sign-off records",
    ],
    implementationPriority: "P2",
    keywords: ["financial audit", "ledger", "compliance", "evidence"],
  },

  // ===========================================================================
  // CATEGORY 17 — TRUST SAFETY AND COMPLIANCE (9)
  // ===========================================================================
  {
    id: "adv-advanced-kyc-management",
    name: "Advanced KYC Management",
    category: "trust-safety-compliance",
    description:
      "Structured identity and business credential verification governance for brokers, agencies, builders, and owners.",
    icon: "UserCheck",
    status: "PARTIAL",
    requiredPermissions: ["admin:review_business_verifications"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    existingRoute: "/admin/verifications",
    existingRouteLabel: "Open Business Verifications",
    existingCapabilitiesSummary:
      "Manual business and account verification review is live under Verifications; automated KYC provider checks and expiry reminders are planned.",
    plannedCapabilities: [
      "Consent-based identity and PAN/GST verification",
      "Document expiry re-verification reminders",
      "Encrypted KYC artifact retention controls",
    ],
    implementationPriority: "P1",
    keywords: ["kyc", "identity", "verification", "trust"],
  },
  {
    id: "adv-rera-verification",
    name: "RERA Verification",
    category: "trust-safety-compliance",
    description:
      "A planned compliance workspace assisting reviewers in validating state RERA registration numbers for projects and brokers.",
    icon: "ShieldCheck",
    requiredPermissions: ["admin:review_business_verifications"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "State-wise RERA format and registry verification",
      "Project and agent RERA validity tracking",
      "Public verified RERA badge governance",
    ],
    implementationPriority: "P1",
    keywords: ["rera", "compliance", "registration", "projects"],
  },
  {
    id: "adv-property-document-verification",
    name: "Property Document Verification",
    shortName: "Document Verification",
    category: "trust-safety-compliance",
    description:
      "A planned restricted review desk for verifying uploaded ownership proofs with strict access logs and redaction.",
    icon: "FileCheck",
    requiredPermissions: ["admin:review_business_verifications"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Time-limited signed viewer for private ownership proofs",
      "Mandatory reviewer access audit logging",
      "Structured verification checklist sign-off",
    ],
    implementationPriority: "P1",
    keywords: ["ownership", "documents", "title", "verification"],
  },
  {
    id: "adv-fraud-investigation-center",
    name: "Fraud Investigation Center",
    shortName: "Fraud Investigation",
    category: "trust-safety-compliance",
    description:
      "A planned case-management workspace for trust analysts investigating coordinated spam, impersonation, or payment abuse.",
    icon: "ShieldAlert",
    requiredPermissions: ["admin:suspend_users", "admin:view_audit_logs"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Linked account and device pattern investigation",
      "Case notes and evidence chronology",
      "Audited account restriction workflows",
    ],
    implementationPriority: "P1",
    keywords: ["fraud", "investigation", "trust", "safety", "abuse"],
  },
  {
    id: "adv-duplicate-property-detection",
    name: "Duplicate Property Detection",
    shortName: "Duplicate Properties",
    category: "trust-safety-compliance",
    description:
      "A planned moderation assistant flagging suspected duplicate property listings across photos, addresses, and specs.",
    icon: "CopyCheck",
    requiredPermissions: ["property:moderate"],
    allowedRoles: MODERATION_ROLES,
    plannedCapabilities: [
      "Potential duplicate listing identification",
      "Property similarity review",
      "Manual resolution workflows",
    ],
    implementationPriority: "P1",
    keywords: ["duplicate property", "clones", "similarity", "moderation"],
  },
  {
    id: "adv-risk-monitoring",
    name: "Risk Monitoring",
    category: "trust-safety-compliance",
    description:
      "A planned trust-signals monitor surfacing unusual login spikes, payment failure clusters, and abuse velocity.",
    icon: "AlertTriangle",
    requiredPermissions: ["admin:view_audit_logs"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Platform abuse and spike indicators",
      "Threshold-based analyst alert queues",
      "Incident severity tracking",
    ],
    implementationPriority: "P2",
    keywords: ["risk", "monitoring", "security", "alerts"],
  },
  {
    id: "adv-consent-management",
    name: "Consent Management",
    category: "trust-safety-compliance",
    description:
      "A planned DPDP-aligned consent registry tracking user communication, contact-sharing, and marketing opt-in history.",
    icon: "CheckCircle2",
    requiredPermissions: ["admin:view_audit_logs"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Timestamped consent grant and withdrawal logs",
      "Policy version acceptance records",
      "Channel-level suppression verification",
    ],
    implementationPriority: "P1",
    keywords: ["consent", "dpdp", "privacy", "opt-in"],
  },
  {
    id: "adv-privacy-request-management",
    name: "Privacy Request Management",
    shortName: "Privacy Requests",
    category: "trust-safety-compliance",
    description:
      "A planned data-subject request desk managing account export, correction, and erasure requests under statutory timelines.",
    icon: "FileLock2",
    requiredPermissions: ["admin:manage_users", "admin:view_audit_logs"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Verified data access and deletion ticket queue",
      "Statutory SLA countdown tracking",
      "Audited anonymization completion proofs",
    ],
    implementationPriority: "P1",
    keywords: ["privacy", "dsar", "erasure", "dpdp", "data deletion"],
  },
  {
    id: "adv-compliance-center",
    name: "Compliance Center",
    category: "trust-safety-compliance",
    description:
      "A planned governance hub consolidating DPDP, RERA disclosure, IT Rules grievance, and audit readiness checklists.",
    icon: "Scale",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Regulatory readiness checklist tracking",
      "Grievance officer reporting summaries",
      "Policy archive and review schedules",
    ],
    implementationPriority: "P2",
    keywords: ["compliance", "regulatory", "governance", "audit"],
  },

  // ===========================================================================
  // CATEGORY 18 — SEO AND GROWTH INTELLIGENCE (8)
  // ===========================================================================
  {
    id: "adv-seo-command-center",
    name: "SEO Command Center",
    category: "seo-growth-intelligence",
    description:
      "Unified SEO governance workspace coordinating canonical rules, structured data, redirects, and search health.",
    icon: "Search",
    status: "PARTIAL",
    requiredPermissions: ["admin:manage_cms_content"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    existingRoute: "/admin/seo",
    existingRouteLabel: "Open SEO Workspace",
    existingCapabilitiesSummary:
      "Core SEO metadata, canonical configuration, and redirect management are operational under /admin/seo; full automated SEO health monitoring is planned.",
    plannedCapabilities: [
      "Website SEO monitoring",
      "Search performance reporting",
      "Page optimization workflows",
    ],
    implementationPriority: "P1",
    relatedFeature: "admin_branding_and_seo",
    keywords: ["seo", "command center", "organic", "search"],
  },
  {
    id: "adv-keyword-tracking",
    name: "Keyword Tracking",
    category: "seo-growth-intelligence",
    description:
      "A planned organic visibility workspace tracking ranking trends across Indian city, locality, and BHK search queries.",
    icon: "TrendingUp",
    requiredPermissions: ["admin:manage_cms_content"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "City and locality keyword position tracking",
      "Landing page keyword cannibalization alerts",
      "Historical ranking trend charts",
    ],
    implementationPriority: "P2",
    keywords: ["keywords", "rankings", "serp", "seo"],
  },
  {
    id: "adv-competitor-intelligence",
    name: "Competitor Intelligence",
    category: "seo-growth-intelligence",
    description:
      "A planned market benchmarking console comparing public category coverage and organic share across real-estate portals.",
    icon: "Radar",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "City inventory coverage benchmarks",
      "Public landing page gap analysis",
      "Category visibility comparison reports",
    ],
    implementationPriority: "P3",
    keywords: ["competitor", "benchmark", "market share", "seo"],
  },
  {
    id: "adv-google-search-console-integration",
    name: "Google Search Console Integration",
    shortName: "Search Console Sync",
    category: "seo-growth-intelligence",
    description:
      "A planned authorized integration importing verified Search Console impressions, clicks, and indexing coverage issues.",
    icon: "Globe",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Verified Search Console property sync",
      "Indexing error and crawl anomaly surfacing",
      "Query-to-landing-page CTR reporting",
    ],
    implementationPriority: "P2",
    keywords: ["gsc", "google search console", "indexing", "crawl"],
  },
  {
    id: "adv-google-analytics-integration",
    name: "Google Analytics Integration",
    shortName: "Analytics Integration",
    category: "seo-growth-intelligence",
    description:
      "A planned consent-compliant analytics connector synchronizing aggregate acquisition and landing-page performance metrics.",
    icon: "BarChart3",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Authorized GA4 property connection",
      "Landing page engagement reporting",
      "Consent-mode compliance configuration",
    ],
    implementationPriority: "P2",
    keywords: ["ga4", "google analytics", "traffic", "acquisition"],
  },
  {
    id: "adv-dynamic-sitemap-management",
    name: "Dynamic Sitemap Management",
    shortName: "Dynamic Sitemaps",
    category: "seo-growth-intelligence",
    description:
      "Automated XML sitemap generation and indexability controls covering cities, localities, projects, and live listings.",
    icon: "Map",
    status: "PARTIAL",
    requiredPermissions: ["admin:manage_cms_content"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    existingRoute: "/admin/seo",
    existingRouteLabel: "Open SEO Settings",
    existingCapabilitiesSummary:
      "Live /sitemap.xml and robots.txt generation are operational today; partitioned multi-index sitemap health controls are planned.",
    plannedCapabilities: [
      "Partitioned city, project, and listing sitemap indices",
      "Automatic exclusion of expired or noindex URLs",
      "Last-modified freshness diagnostics",
    ],
    implementationPriority: "P2",
    relatedFeature: "admin_branding_and_seo",
    keywords: ["sitemap", "xml", "robots", "crawling"],
  },
  {
    id: "adv-local-seo-automation",
    name: "Local SEO Automation",
    category: "seo-growth-intelligence",
    description:
      "A planned programmatic SEO template engine maintaining clean metadata and schema across thousands of Indian localities.",
    icon: "MapPin",
    requiredPermissions: ["admin:manage_cms_content"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Rule-based locality title and description templates",
      "Thin-page threshold protection",
      "Breadcrumb and RealEstateListing JSON-LD checks",
    ],
    implementationPriority: "P2",
    keywords: ["local seo", "programmatic", "schema", "localities"],
  },
  {
    id: "adv-ai-content-studio",
    name: "AI Content Studio",
    category: "seo-growth-intelligence",
    description:
      "A planned editorial drafting workspace assisting content teams with localized buying guides subject to human editorial review.",
    icon: "BookOpen",
    requiredPermissions: ["admin:manage_cms_content"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Structured locality guide outline drafting",
      "Fact-checking and editorial approval workflow",
      "Internal linking recommendations",
    ],
    implementationPriority: "P3",
    keywords: ["ai content", "editorial", "guides", "blog"],
  },

  // ===========================================================================
  // CATEGORY 19 — ADVERTISING MANAGEMENT (6)
  // ===========================================================================
  {
    id: "adv-advertisement-manager",
    name: "Advertisement Manager",
    category: "advertising-management",
    description:
      "A planned ad-operations center managing approved marketplace placements, flight dates, and creative moderation.",
    icon: "Presentation",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Ad slot inventory and placement governance",
      "Creative moderation before activation",
      "Scheduled start and end date controls",
    ],
    implementationPriority: "P2",
    relatedFeature: "advertisement_management",
    keywords: ["ads", "advertisement", "placements", "campaigns"],
  },
  {
    id: "adv-sponsored-property-campaigns",
    name: "Sponsored Property Campaigns",
    shortName: "Sponsored Campaigns",
    category: "advertising-management",
    description:
      "A planned sponsored-listing manager controlling clearly disclosed paid property placements in search results.",
    icon: "Star",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "City and category sponsored listing slots",
      "Clear Sponsored disclosure badge enforcement",
      "Frequency capping and pacing rules",
    ],
    implementationPriority: "P2",
    relatedFeature: "advertisement_management",
    keywords: ["sponsored", "boosted", "search ads", "listings"],
  },
  {
    id: "adv-banner-advertisement-management",
    name: "Banner Advertisement Management",
    shortName: "Banner Ads",
    category: "advertising-management",
    description:
      "A planned display-banner workflow governing developer launch creatives across desktop and mobile slots without layout shift.",
    icon: "Image",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Responsive desktop and mobile banner slots",
      "Brand quality and CLS size validation",
      "City-targeted display scheduling",
    ],
    implementationPriority: "P3",
    relatedFeature: "advertisement_management",
    keywords: ["banners", "display ads", "creatives", "developers"],
  },
  {
    id: "adv-advertiser-accounts",
    name: "Advertiser Accounts",
    category: "advertising-management",
    description:
      "A planned commercial account directory for verified developers, agencies, and partner brands running platform campaigns.",
    icon: "Briefcase",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Verified advertiser billing profiles",
      "Campaign spend cap governance",
      "Account approval and suspension controls",
    ],
    implementationPriority: "P3",
    relatedFeature: "advertisement_management",
    keywords: ["advertisers", "brands", "builders", "accounts"],
  },
  {
    id: "adv-advertisement-revenue",
    name: "Advertisement Revenue",
    category: "advertising-management",
    description:
      "A planned commercial ledger summarizing verified ad bookings, invoice settlements, and slot utilization rates.",
    icon: "CreditCard",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Slot-by-slot booked ad revenue tracking",
      "Active inventory fill-rate summaries",
      "Settled invoice reconciliation views",
    ],
    implementationPriority: "P3",
    relatedFeature: "advertisement_management",
    keywords: ["ad revenue", "monetization", "inventory", "billing"],
  },
  {
    id: "adv-advertisement-performance-reports",
    name: "Advertisement Performance Reports",
    shortName: "Ad Performance Reports",
    category: "advertising-management",
    description:
      "A planned advertiser reporting suite tracking bot-filtered impressions, clicks, and attributed campaign enquiries.",
    icon: "BarChart3",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Bot-filtered impression and click counts",
      "Campaign CTR and enquiry summaries",
      "Shareable advertiser summary exports",
    ],
    implementationPriority: "P3",
    relatedFeature: "advertisement_management",
    keywords: ["ad reports", "impressions", "ctr", "performance"],
  },

  // ===========================================================================
  // CATEGORY 20 — PLATFORM INFRASTRUCTURE (10)
  // ===========================================================================
  {
    id: "adv-api-management",
    name: "API Management",
    category: "platform-infrastructure",
    description:
      "A planned developer governance console for managing scoped partner API keys, rate limits, and token revocation.",
    icon: "Terminal",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Scoped API key issuance and rotation",
      "Per-client rate-limit quotas",
      "Request error and usage audit trails",
    ],
    implementationPriority: "P2",
    keywords: ["api", "keys", "rate limits", "tokens"],
  },
  {
    id: "adv-webhook-management",
    name: "Webhook Management",
    category: "platform-infrastructure",
    description:
      "A planned event-delivery console for inspecting signed outbound webhooks, retry queues, and provider webhook health.",
    icon: "Webhook",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Signed webhook endpoint configuration",
      "Delivery attempt and retry inspection",
      "Dead-letter replay controls",
    ],
    implementationPriority: "P2",
    keywords: ["webhooks", "events", "callbacks", "retries"],
  },
  {
    id: "adv-integration-marketplace",
    name: "Integration Marketplace",
    category: "platform-infrastructure",
    description:
      "A planned connector registry displaying verified third-party integrations across payments, maps, CDN, and CRM tools.",
    icon: "Plug",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Authorized connector status overview",
      "Environment credential validation checks",
      "Integration health and version notes",
    ],
    implementationPriority: "P3",
    keywords: ["integrations", "connectors", "plugins", "third-party"],
  },
  {
    id: "adv-system-health-monitoring",
    name: "System Health Monitoring",
    shortName: "System Health",
    category: "platform-infrastructure",
    description:
      "Platform health diagnostics monitoring application responsiveness, service dependencies, and incident posture.",
    icon: "Activity",
    status: "PARTIAL",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    existingRoute: "/admin/system/performance",
    existingRouteLabel: "Open Performance Monitor",
    existingCapabilitiesSummary:
      "Core runtime performance diagnostics are available at /admin/system/performance; live multi-service availability and incident alerting are planned.",
    plannedCapabilities: [
      "Application health indicators",
      "Service availability monitoring",
      "Operational incident reporting",
    ],
    implementationPriority: "P1",
    keywords: ["system health", "uptime", "status", "incidents"],
  },
  {
    id: "adv-server-performance",
    name: "Server Performance",
    category: "platform-infrastructure",
    description:
      "A planned observability panel surfacing verified route latencies, cache hit ratios, and serverless runtime telemetry.",
    icon: "Cpu",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "P95 API and SSR latency distributions",
      "Cache hit-rate diagnostics",
      "Slow endpoint bottleneck alerts",
    ],
    implementationPriority: "P2",
    keywords: ["server", "latency", "cpu", "performance", "telemetry"],
  },
  {
    id: "adv-error-monitoring",
    name: "Error Monitoring",
    category: "platform-infrastructure",
    description:
      "A planned exception-tracking console aggregating server and client runtime errors without capturing sensitive PII.",
    icon: "AlertTriangle",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Grouped runtime exception timelines",
      "Release regression correlation",
      "PII-scrubbed diagnostic stack traces",
    ],
    implementationPriority: "P1",
    keywords: ["errors", "exceptions", "sentry", "bugs", "crashes"],
  },
  {
    id: "adv-database-health",
    name: "Database Health",
    category: "platform-infrastructure",
    description:
      "A planned read-only database telemetry panel surfacing connection pool status, slow query alerts, and storage growth.",
    icon: "Database",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Connection pool and replication indicators",
      "Slow query index optimization cues",
      "Storage capacity threshold alerts",
    ],
    implementationPriority: "P2",
    keywords: ["database", "mongodb", "prisma", "queries", "storage"],
  },
  {
    id: "adv-backup-management",
    name: "Backup Management",
    category: "platform-infrastructure",
    description:
      "A planned disaster-recovery governance console tracking automated snapshot verification and restore-drill audit logs.",
    icon: "Server",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Automated backup completion verification",
      "Retention schedule compliance status",
      "Audited recovery drill documentation",
    ],
    implementationPriority: "P2",
    keywords: ["backups", "snapshots", "disaster recovery", "rpo"],
  },
  {
    id: "adv-background-job-monitoring",
    name: "Background Job Monitoring",
    shortName: "Background Jobs",
    category: "platform-infrastructure",
    description:
      "A planned worker-queue dashboard monitoring scheduled expiry jobs, notification dispatches, and retry backlogs.",
    icon: "RefreshCw",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Scheduled job execution history",
      "Failed job retry diagnostics",
      "Queue depth and latency visibility",
    ],
    implementationPriority: "P2",
    keywords: ["jobs", "queues", "workers", "cron", "background"],
  },
  {
    id: "adv-feature-flag-management",
    name: "Feature Flag Management",
    shortName: "Feature Flags",
    category: "platform-infrastructure",
    description:
      "Operational platform feature lock/unlock governance console managing verified rollout states with audit logging.",
    icon: "Lock",
    status: "AVAILABLE",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    existingRoute: "/admin/settings/features",
    existingRouteLabel: "Open Feature Management",
    plannedCapabilities: [
      "Controlled feature rollout",
      "Environment-specific configuration",
      "Authorized feature management",
    ],
    implementationPriority: "P0",
    relatedFeature: "admin_feature_management",
    keywords: ["feature flags", "locks", "rollout", "governance"],
  },

  // ===========================================================================
  // CATEGORY 21 — BUSINESS OPERATIONS (8)
  // ===========================================================================
  {
    id: "adv-employee-management",
    name: "Employee Management",
    category: "business-operations",
    description:
      "A planned internal staff directory tracking department roles, reporting lines, and operational seat assignments.",
    icon: "Users",
    requiredPermissions: ["admin:manage_users"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Internal team directory and departments",
      "Role onboarding and offboarding checklists",
      "Regional territory ownership records",
    ],
    implementationPriority: "P3",
    keywords: ["employees", "staff", "hr", "team"],
  },
  {
    id: "adv-internal-task-management",
    name: "Internal Task Management",
    shortName: "Internal Tasks",
    category: "business-operations",
    description:
      "A planned internal operations board coordinating moderation escalations, verification follow-ups, and editorial deadlines.",
    icon: "ClipboardCheck",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: ADMIN_AND_SUPER_ROLES,
    plannedCapabilities: [
      "Assignable operational task queues",
      "Due dates and escalation priorities",
      "Linked listing or account context",
    ],
    implementationPriority: "P2",
    keywords: ["tasks", "internal", "operations", "todos"],
  },
  {
    id: "adv-team-performance",
    name: "Team Performance",
    category: "business-operations",
    description:
      "A planned operations productivity view measuring moderation SLA turnaround, ticket closure speed, and review quality.",
    icon: "Award",
    requiredPermissions: ["admin:manage_users"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Moderation review turnaround benchmarks",
      "Support ticket resolution SLA metrics",
      "Quality audit accuracy summaries",
    ],
    implementationPriority: "P3",
    keywords: ["team performance", "sla", "productivity", "ops"],
  },
  {
    id: "adv-internal-approval-workflows",
    name: "Internal Approval Workflows",
    shortName: "Approval Workflows",
    category: "business-operations",
    description:
      "A planned maker-checker governance system enforcing dual sign-off for sensitive pricing, refund, and policy actions.",
    icon: "Workflow",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Maker-checker review rules for sensitive changes",
      "Multi-step approval routing",
      "Immutable sign-off audit records",
    ],
    implementationPriority: "P2",
    keywords: ["maker-checker", "approvals", "workflows", "governance"],
  },
  {
    id: "adv-vendor-management",
    name: "Vendor Management",
    category: "business-operations",
    description:
      "A planned procurement workspace organizing third-party platform vendors, contracts, and renewal schedules.",
    icon: "Briefcase",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Approved platform vendor directory",
      "Contract term and SLA tracking",
      "Vendor renewal reminder schedules",
    ],
    implementationPriority: "P3",
    keywords: ["vendors", "suppliers", "contracts", "procurement"],
  },
  {
    id: "adv-partner-management",
    name: "Partner Management",
    category: "business-operations",
    description:
      "A planned strategic alliance workspace managing banking, legal, and regional real-estate ecosystem partnerships.",
    icon: "HeartHandshake",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Partner organization profiles and territories",
      "Agreement status and contact directories",
      "Partner referral performance summaries",
    ],
    implementationPriority: "P3",
    keywords: ["partners", "alliances", "ecosystem", "b2b"],
  },
  {
    id: "adv-franchise-management",
    name: "Franchise Management",
    category: "business-operations",
    description:
      "A planned regional franchise console governing territorial brokerage partners, brand standards, and compliance checks.",
    icon: "Building2",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Regional franchise territory mapping",
      "Brand and quality compliance reviews",
      "Franchise onboarding workflows",
    ],
    implementationPriority: "P3",
    keywords: ["franchise", "territories", "expansion", "network"],
  },
  {
    id: "adv-multi-region-operations",
    name: "Multi-Region Operations",
    shortName: "Multi-Region Ops",
    category: "business-operations",
    description:
      "A planned regional operations console coordinating city launch playbooks, local teams, and state-level compliance.",
    icon: "Globe",
    requiredPermissions: ["admin:manage_locations"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "City launch readiness checklists",
      "Regional moderation queue partitioning",
      "State-wise operational KPI comparisons",
    ],
    implementationPriority: "P2",
    keywords: ["multi-region", "cities", "expansion", "operations"],
  },

  // ===========================================================================
  // CATEGORY 22 — PROPERTY SERVICES ECOSYSTEM (8)
  // ===========================================================================
  {
    id: "adv-home-loan-partners",
    name: "Home Loan Partners",
    category: "property-services-ecosystem",
    description:
      "Banking and HFC partner directory governing verified mortgage partner rates and opt-in customer financing workflows.",
    icon: "Landmark",
    status: "PARTIAL",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    existingRoute: "/admin/home-loans/partners",
    existingRouteLabel: "Open Home Loan Partners",
    existingCapabilitiesSummary:
      "Home loan partner routes exist behind the home-loans rollout gate; full verified partner onboarding and SLA tracking are planned.",
    plannedCapabilities: [
      "Verified bank and HFC partner profiles",
      "Indicative interest rate schedule governance",
      "Consent-based buyer application routing",
    ],
    implementationPriority: "P2",
    keywords: ["home loans", "banks", "hfc", "mortgages", "partners"],
  },
  {
    id: "adv-legal-service-providers",
    name: "Legal Service Providers",
    shortName: "Legal Providers",
    category: "property-services-ecosystem",
    description:
      "A planned vetted real-estate legal partner directory supporting title verification and agreement drafting referrals.",
    icon: "Scale",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Vetted property lawyer and firm listings",
      "City-wise legal service coverage",
      "Customer service request tracking",
    ],
    implementationPriority: "P3",
    keywords: ["legal", "lawyers", "title search", "agreements"],
  },
  {
    id: "adv-interior-designer-partners",
    name: "Interior Designer Partners",
    shortName: "Interior Partners",
    category: "property-services-ecosystem",
    description:
      "A planned curated interior design partner catalog connecting new homebuyers with verified studios.",
    icon: "Home",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Verified interior studio portfolios",
      "City availability and budget tier filters",
      "Opt-in buyer consultation routing",
    ],
    implementationPriority: "P3",
    keywords: ["interiors", "designers", "renovation", "home"],
  },
  {
    id: "adv-packers-and-movers",
    name: "Packers and Movers",
    shortName: "Packers & Movers",
    category: "property-services-ecosystem",
    description:
      "A planned relocation partner directory offering verified moving quotes for buyers and tenants shifting homes.",
    icon: "Truck",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Vetted city and intercity relocation partners",
      "Transparent quote request tracking",
      "Post-move service quality ratings",
    ],
    implementationPriority: "P3",
    keywords: ["packers", "movers", "relocation", "shifting"],
  },
  {
    id: "adv-property-inspection-partners",
    name: "Property Inspection Partners",
    shortName: "Inspection Partners",
    category: "property-services-ecosystem",
    description:
      "A planned network of certified technical inspectors performing physical home quality and handover checks.",
    icon: "ClipboardCheck",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Certified inspector coverage by city",
      "Standardized inspection report templates",
      "Booking and completion verification",
    ],
    implementationPriority: "P3",
    keywords: ["inspection", "snagging", "handover", "quality"],
  },
  {
    id: "adv-rental-management-services",
    name: "Rental Management Services",
    shortName: "Rental Services",
    category: "property-services-ecosystem",
    description:
      "A planned platform oversight console for managed rental onboarding, agreements, and tenancy support once BE-12 unlocks.",
    icon: "KeyRound",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Managed rental service catalog governance",
      "Tenancy onboarding compliance workflows",
      "Owner and tenant support escalation",
    ],
    implementationPriority: "P2",
    relatedFeature: "tenant_dashboard",
    keywords: ["rental services", "tenancy", "landlord", "be-12"],
  },
  {
    id: "adv-maintenance-service-partners",
    name: "Maintenance Service Partners",
    shortName: "Maintenance Partners",
    category: "property-services-ecosystem",
    description:
      "A planned verified home-maintenance partner registry supporting plumbing, electrical, painting, and deep-cleaning services.",
    icon: "Wrench",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Service category and locality coverage",
      "Partner verification and SLA standards",
      "Completed work order quality reviews",
    ],
    implementationPriority: "P3",
    keywords: ["maintenance", "repairs", "home services", "vendors"],
  },
  {
    id: "adv-insurance-partners",
    name: "Insurance Partners",
    category: "property-services-ecosystem",
    description:
      "A planned IRDAI-compliant partner referral catalog connecting homeowners with authorized home-structure insurance providers.",
    icon: "Umbrella",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Authorized insurer partner disclosures",
      "Home structure and contents product links",
      "Compliance-reviewed referral tracking",
    ],
    implementationPriority: "P3",
    keywords: ["insurance", "home cover", "irdai", "partners"],
  },

  // ===========================================================================
  // CATEGORY 23 — PRODUCT INTELLIGENCE (8)
  // ===========================================================================
  {
    id: "adv-user-behavior-analytics",
    name: "User Behavior Analytics",
    shortName: "User Behavior",
    category: "product-intelligence",
    description:
      "A planned privacy-first product analytics console examining aggregate search, filter, and listing discovery journeys.",
    icon: "MousePointerClick",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Aggregated search filter usage metrics",
      "Zero-result search query diagnostics",
      "Privacy-safe anonymous journey summaries",
    ],
    implementationPriority: "P2",
    keywords: ["behavior", "product analytics", "usage", "events"],
  },
  {
    id: "adv-conversion-funnel-analysis",
    name: "Conversion Funnel Analysis",
    shortName: "Conversion Funnels",
    category: "product-intelligence",
    description:
      "A planned funnel diagnostics workspace measuring drop-offs across search, property details, enquiries, and posting wizards.",
    icon: "TrendingUp",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Search-to-detail-to-enquiry funnel metrics",
      "Post Property step completion diagnostics",
      "Desktop vs. mobile conversion comparisons",
    ],
    implementationPriority: "P1",
    keywords: ["funnel", "conversion", "drop-off", "cro"],
  },
  {
    id: "adv-session-replay",
    name: "Session Replay",
    category: "product-intelligence",
    description:
      "A planned strictly opt-in UX diagnostics capability with mandatory PII masking for resolving usability regressions.",
    icon: "Activity",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Consent-gated anonymous UI diagnostics",
      "Automatic masking of all forms and PII",
      "Short retention UX bug investigation clips",
    ],
    implementationPriority: "P3",
    keywords: ["session replay", "ux", "diagnostics", "usability"],
  },
  {
    id: "adv-ab-testing",
    name: "A/B Testing",
    category: "product-intelligence",
    description:
      "A planned experimentation platform governing controlled UI tests with statistical significance and guardrail checks.",
    icon: "FlaskConical",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Controlled variant allocation and targeting",
      "Primary conversion and guardrail metrics",
      "Audited experiment start and stop logs",
    ],
    implementationPriority: "P2",
    keywords: ["ab testing", "experiments", "variants", "cro"],
  },
  {
    id: "adv-feature-usage-analytics",
    name: "Feature Usage Analytics",
    shortName: "Feature Usage",
    category: "product-intelligence",
    description:
      "A planned adoption dashboard tracking engagement across calculators, saved searches, comparison tools, and dashboards.",
    icon: "BarChart3",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Module-by-module active adoption rates",
      "Role-segmented tool utilization trends",
      "Underutilized workflow identification",
    ],
    implementationPriority: "P2",
    keywords: ["feature usage", "adoption", "engagement", "tools"],
  },
  {
    id: "adv-customer-retention-analytics",
    name: "Customer Retention Analytics",
    shortName: "Retention Analytics",
    category: "product-intelligence",
    description:
      "A planned cohort workspace measuring repeat visits, owner renewal loyalty, and multi-month broker workspace retention.",
    icon: "Repeat",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Weekly and monthly returning cohort curves",
      "Broker and owner renewal retention tracking",
      "Churn signal early identification",
    ],
    implementationPriority: "P2",
    keywords: ["retention", "cohorts", "churn", "loyalty"],
  },
  {
    id: "adv-product-roadmap-management",
    name: "Product Roadmap Management",
    shortName: "Product Roadmap",
    category: "product-intelligence",
    description:
      "A planned internal planning workspace linking verified customer demand signals to prioritized platform delivery phases.",
    icon: "Map",
    requiredPermissions: ["admin:manage_system_settings"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Prioritized initiative tracking across roles",
      "Dependency and backend readiness mapping",
      "Release milestone documentation",
    ],
    implementationPriority: "P3",
    keywords: ["roadmap", "planning", "releases", "product"],
  },
  {
    id: "adv-customer-feedback-intelligence",
    name: "Customer Feedback Intelligence",
    shortName: "Feedback Intelligence",
    category: "product-intelligence",
    description:
      "A planned theme-clustering workspace synthesizing support tickets and user feedback into actionable product improvements.",
    icon: "MessageSquareText",
    requiredPermissions: ["admin:access_dashboard"],
    allowedRoles: SUPER_ADMIN_ONLY_ROLES,
    plannedCapabilities: [
      "Recurring issue and feature request grouping",
      "Role-based pain point prioritization",
      "Closed-loop ticket resolution tagging",
    ],
    implementationPriority: "P3",
    keywords: ["feedback intelligence", "voice of customer", "insights"],
  },
];

export const SUPER_ADMIN_ADVANCED_FEATURES: readonly AdminPanelDefinition[] =
  ADVANCED_SEEDS.map((seed, index) => ({
    ...seed,
    shortName: seed.shortName ?? seed.name,
    status: seed.status ?? "COMING_SOON",
    sectionKind: "ADVANCED" as const,
    displayOrder: 76 + index + 1,
  }));
