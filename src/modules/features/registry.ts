export type FeatureState =
  | "ACTIVE"
  | "LOCKED"
  | "IN_DEVELOPMENT"
  | "READY_TO_ENABLE";

export type FeatureReadiness =
  | "CORE_PROTECTED"
  | "VERIFIED"
  | "READY_TO_ENABLE"
  | "IN_DEVELOPMENT";

export type FeatureCategory =
  | "CORE_PUBLIC"
  | "SUPER_ADMIN_OPERATIONS"
  | "CMS_AND_SEO"
  | "USER_DASHBOARDS"
  | "CRM_AND_WORKFLOWS"
  | "MONETIZATION"
  | "AI_AND_AUTOMATION";

export type FeatureIconName =
  | "LayoutDashboard"
  | "Building2"
  | "Sparkles"
  | "MessageSquare"
  | "FolderTree"
  | "MapPin"
  | "Image"
  | "FileText"
  | "LayoutTemplate"
  | "ShieldCheck"
  | "Search"
  | "Settings"
  | "Lock"
  | "UserRound"
  | "Home"
  | "Briefcase"
  | "CreditCard"
  | "Megaphone"
  | "BarChart3"
  | "Bot"
  | "PhoneCall"
  | "MessageCircle";

export type FeatureKey =
  | "public_website_core"
  | "admin_dashboard_auth"
  | "admin_feature_management"
  | "admin_property_management"
  | "admin_enquiries_and_listing_requests"
  | "admin_categories_and_fields"
  | "admin_locations"
  | "admin_media_library"
  | "admin_website_cms"
  | "admin_blog_guides_and_faqs"
  | "admin_branding_and_seo"
  | "admin_contact_and_essential_settings"
  | "buyer_dashboard"
  | "tenant_dashboard"
  | "owner_dashboard"
  | "broker_agency_dashboard"
  | "builder_dashboard"
  | "advanced_crm_modules"
  | "public_account_registration"
  | "subscriptions_management"
  | "payments_and_checkout"
  | "advertisement_management"
  | "advanced_analytics"
  | "ai_property_matching"
  | "ai_chatbot"
  | "whatsapp_automation"
  | "ai_voice_calling";

export interface FeatureRegistryDefinition {
  featureKey: FeatureKey;
  displayName: string;
  shortLabel: string;
  description: string;
  category: FeatureCategory;
  categoryLabel: string;
  iconName: FeatureIconName;
  adminHref: string;
  routePatterns: readonly string[];
  apiScopes: readonly string[];
  defaultLaunchState: FeatureState;
  readiness: FeatureReadiness;
  isProtectedCore: boolean;
  showInLockedAdminSidebar: boolean;
  dependencies: readonly FeatureKey[];
  verificationEvidence: string;
}

export const FEATURE_CATEGORY_LABELS: Record<FeatureCategory, string> = {
  CORE_PUBLIC: "Public Website Core",
  SUPER_ADMIN_OPERATIONS: "Super Admin Operations",
  CMS_AND_SEO: "CMS, Media & SEO",
  USER_DASHBOARDS: "Role Dashboards",
  CRM_AND_WORKFLOWS: "Advanced CRM & Accounts",
  MONETIZATION: "Subscriptions, Payments & Ads",
  AI_AND_AUTOMATION: "AI & Communication Automation",
};

export const FEATURE_REGISTRY: readonly FeatureRegistryDefinition[] = [
  // =========================================================================
  // 1. ACTIVE FEATURES (CURRENT PUBLIC WEBSITE + SUPER ADMIN LAUNCH SCOPE)
  // =========================================================================
  {
    featureKey: "public_website_core",
    displayName: "Public Real Estate Website & Search",
    shortLabel: "Public Website",
    description:
      "Public homepage, advanced property search, filter facets, property detail pages, calculators, and interactive locality maps.",
    category: "CORE_PUBLIC",
    categoryLabel: FEATURE_CATEGORY_LABELS.CORE_PUBLIC,
    iconName: "Building2",
    adminHref: "/",
    routePatterns: ["/", "/properties/**", "/search/**", "/property/**", "/resources/**"],
    apiScopes: ["/api/properties", "/api/search/**"],
    defaultLaunchState: "ACTIVE",
    readiness: "CORE_PROTECTED",
    isProtectedCore: true,
    showInLockedAdminSidebar: false,
    dependencies: [],
    verificationEvidence: "Core public marketplace verified across 9 responsive viewports and E2E suite.",
  },
  {
    featureKey: "admin_dashboard_auth",
    displayName: "Admin Authentication & Super Admin Dashboard",
    shortLabel: "Admin Dashboard",
    description:
      "Super Admin login session security, RBAC enforcement, CSRF protection, and the main Super Admin operational workspace.",
    category: "SUPER_ADMIN_OPERATIONS",
    categoryLabel: FEATURE_CATEGORY_LABELS.SUPER_ADMIN_OPERATIONS,
    iconName: "LayoutDashboard",
    adminHref: "/admin",
    routePatterns: ["/login", "/admin"],
    apiScopes: ["/api/auth/login", "/api/auth/logout", "/api/auth/session"],
    defaultLaunchState: "ACTIVE",
    readiness: "CORE_PROTECTED",
    isProtectedCore: true,
    showInLockedAdminSidebar: false,
    dependencies: [],
    verificationEvidence: "Core administrator authentication and RBAC guard — protected against self-lockout.",
  },
  {
    featureKey: "admin_feature_management",
    displayName: "Feature Lock / Unlock Management System",
    shortLabel: "Feature Management",
    description:
      "Centralized Super Admin control panel to inspect, lock, verify readiness, and unlock platform modules with full audit logging.",
    category: "SUPER_ADMIN_OPERATIONS",
    categoryLabel: FEATURE_CATEGORY_LABELS.SUPER_ADMIN_OPERATIONS,
    iconName: "Lock",
    adminHref: "/admin/settings/features",
    routePatterns: ["/admin/settings/features"],
    apiScopes: ["/api/admin/settings/features"],
    defaultLaunchState: "ACTIVE",
    readiness: "CORE_PROTECTED",
    isProtectedCore: true,
    showInLockedAdminSidebar: false,
    dependencies: ["admin_dashboard_auth"],
    verificationEvidence: "Core feature governance console — protected against self-lockout.",
  },
  {
    featureKey: "admin_property_management",
    displayName: "Property Management & Add/Edit Property",
    shortLabel: "Property Management",
    description:
      "Direct Super Admin property inventory, creating new property listings (/admin/properties/new), editing details, photos, floor plans, videos, and publishing.",
    category: "SUPER_ADMIN_OPERATIONS",
    categoryLabel: FEATURE_CATEGORY_LABELS.SUPER_ADMIN_OPERATIONS,
    iconName: "Building2",
    adminHref: "/admin/properties",
    routePatterns: [
      "/admin/properties",
      "/admin/properties/new",
      "/admin/properties/[id]",
      "/admin/properties/[id]/edit",
    ],
    apiScopes: ["/api/properties/manage/**", "/api/admin/properties/**"],
    defaultLaunchState: "ACTIVE",
    readiness: "CORE_PROTECTED",
    isProtectedCore: true,
    showInLockedAdminSidebar: false,
    dependencies: ["admin_dashboard_auth", "public_website_core"],
    verificationEvidence: "Required property publishing and inventory management for public launch.",
  },
  {
    featureKey: "admin_media_library",
    displayName: "Media Library (Images, Videos & Brochures)",
    shortLabel: "Media Library",
    description:
      "Centralized media upload for property photos, walkthrough videos, floor plans, brochures, CMS banners, and Cloudinary CDN delivery.",
    category: "CMS_AND_SEO",
    categoryLabel: FEATURE_CATEGORY_LABELS.CMS_AND_SEO,
    iconName: "Image",
    adminHref: "/admin/media",
    routePatterns: ["/admin/media"],
    apiScopes: ["/api/media/**", "/api/admin/media/**"],
    defaultLaunchState: "ACTIVE",
    readiness: "CORE_PROTECTED",
    isProtectedCore: true,
    showInLockedAdminSidebar: false,
    dependencies: ["admin_dashboard_auth"],
    verificationEvidence: "Core image, video, and document media library required for content and property uploads.",
  },
  {
    featureKey: "admin_website_cms",
    displayName: "Website Text CMS, Pages & Branding",
    shortLabel: "Website CMS",
    description:
      "Edit homepage hero text, banners, showcases, dynamic pages (About, Contact, Legal), and website logos/favicons.",
    category: "CMS_AND_SEO",
    categoryLabel: FEATURE_CATEGORY_LABELS.CMS_AND_SEO,
    iconName: "LayoutTemplate",
    adminHref: "/admin/cms",
    routePatterns: [
      "/admin/cms",
      "/admin/website",
      "/admin/website/pages",
      "/admin/website/pages/**",
      "/admin/website/branding",
    ],
    apiScopes: ["/api/admin/cms/**", "/api/admin/website/**"],
    defaultLaunchState: "ACTIVE",
    readiness: "CORE_PROTECTED",
    isProtectedCore: true,
    showInLockedAdminSidebar: false,
    dependencies: ["admin_dashboard_auth"],
    verificationEvidence: "Core website text, pages, and branding studio required for live site content updates.",
  },
  {
    featureKey: "admin_enquiries_and_listing_requests",
    displayName: "Property Enquiries, Leads & Site Visits",
    shortLabel: "Enquiries & Leads",
    description:
      "Admin enquiry inbox, callback requests, lead tracker, site visits, and public 'List Your Property' intake queue.",
    category: "SUPER_ADMIN_OPERATIONS",
    categoryLabel: FEATURE_CATEGORY_LABELS.SUPER_ADMIN_OPERATIONS,
    iconName: "MessageSquare",
    adminHref: "/admin/enquiries",
    routePatterns: ["/admin/enquiries", "/admin/leads", "/admin/site-visits"],
    apiScopes: ["/api/enquiries", "/api/public/listing-requests", "/api/admin/crm"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["admin_dashboard_auth", "public_website_core"],
    verificationEvidence: "Verified enquiry, callback, and listing-request admin console — unlockable anytime from Feature Management.",
  },
  {
    featureKey: "admin_categories_and_fields",
    displayName: "Categories, Dynamic Fields & Search Filters",
    shortLabel: "Categories & Filters",
    description:
      "Property taxonomy governance for Residential, Commercial, Plots/Land, PG/Co-Living, dynamic field configs, and search filter presets.",
    category: "SUPER_ADMIN_OPERATIONS",
    categoryLabel: FEATURE_CATEGORY_LABELS.SUPER_ADMIN_OPERATIONS,
    iconName: "FolderTree",
    adminHref: "/admin/properties/categories",
    routePatterns: [
      "/admin/properties/categories",
      "/admin/properties/field-configurations",
      "/admin/search/filters",
    ],
    apiScopes: ["/api/admin/categories/**", "/api/admin/field-configurations/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["admin_property_management"],
    verificationEvidence: "Taxonomy and dynamic field validation engine verified — locked to keep admin focused on content/media uploads.",
  },
  {
    featureKey: "admin_locations",
    displayName: "India Locations & Geographic Hierarchy",
    shortLabel: "India Locations",
    description:
      "State/UT, city, locality, sub-locality, PIN code, and metro region directory management.",
    category: "SUPER_ADMIN_OPERATIONS",
    categoryLabel: FEATURE_CATEGORY_LABELS.SUPER_ADMIN_OPERATIONS,
    iconName: "MapPin",
    adminHref: "/admin/locations",
    routePatterns: ["/admin/locations"],
    apiScopes: ["/api/admin/locations/**", "/api/locations/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence: "Pan-India location hierarchy seeded and active on public search; admin editor locked until needed.",
  },
  {
    featureKey: "admin_blog_guides_and_faqs",
    displayName: "Blog, Real Estate Guides & FAQs CMS",
    shortLabel: "Blog, Guides & FAQs",
    description:
      "Editorial publishing studio for real estate articles, buyer/tenant guides, Help Center articles, categories, tags, and FAQs.",
    category: "CMS_AND_SEO",
    categoryLabel: FEATURE_CATEGORY_LABELS.CMS_AND_SEO,
    iconName: "FileText",
    adminHref: "/admin/content/blog",
    routePatterns: [
      "/admin/content/blog",
      "/admin/content/blog/**",
      "/admin/content/categories",
      "/admin/content/tags",
    ],
    apiScopes: ["/api/admin/content/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["admin_website_cms"],
    verificationEvidence: "Editorial studio verified — unlockable anytime from Feature Management.",
  },
  {
    featureKey: "admin_branding_and_seo",
    displayName: "Technical SEO & System Performance",
    shortLabel: "SEO & Performance",
    description:
      "Technical SEO audit, meta templates, redirects, XML sitemaps, robots.txt governance, and Core Web Vitals performance monitoring.",
    category: "CMS_AND_SEO",
    categoryLabel: FEATURE_CATEGORY_LABELS.CMS_AND_SEO,
    iconName: "Search",
    adminHref: "/admin/seo",
    routePatterns: [
      "/admin/seo",
      "/admin/website/seo",
      "/admin/system/performance",
    ],
    apiScopes: ["/api/admin/seo/**", "/api/admin/system/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence: "Technical SEO & telemetry verified — locked to keep admin focused on text, images, videos, and properties.",
  },
  {
    featureKey: "admin_contact_and_essential_settings",
    displayName: "Advanced Admin Settings, Notifications & Logs",
    shortLabel: "Advanced Settings & Logs",
    description:
      "CRM settings, notifications hub/templates/queues, support tickets, admin users, audit logs, posting/media settings, and secondary CMS templates.",
    category: "SUPER_ADMIN_OPERATIONS",
    categoryLabel: FEATURE_CATEGORY_LABELS.SUPER_ADMIN_OPERATIONS,
    iconName: "Settings",
    adminHref: "/admin/crm/settings",
    routePatterns: [
      "/admin/crm/settings",
      "/admin/notifications",
      "/admin/notifications/**",
      "/admin/settings/notifications",
      "/admin/settings/media",
      "/admin/properties/pending",
      "/admin/properties/settings",
      "/admin/website/notifications",
      "/admin/website/property-results",
      "/admin/website/search",
      "/admin/website/property-details",
      "/admin/website/post-property",
      "/admin/website/contact-advertiser",
      "/admin/website/enquiries",
      "/admin/website/site-visits",
      "/admin/support/tickets",
      "/admin/users",
      "/admin/audit-logs",
    ],
    apiScopes: [
      "/api/admin/settings/notifications",
      "/api/admin/notifications/**",
      "/api/admin/cms/audit-logs",
      "/api/admin/users",
    ],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["admin_dashboard_auth"],
    verificationEvidence: "Secondary operational settings, notifications, support, and audit screens — unlockable anytime from Feature Management.",
  },

  // =========================================================================
  // 2. LOCKED FEATURES — IMPLEMENTED IN REPO & ELIGIBLE WHEN UNLOCKED
  // =========================================================================
  {
    featureKey: "buyer_dashboard",
    displayName: "Buyer Dashboard",
    shortLabel: "Buyer Dashboard",
    description:
      "Dedicated homebuyer workspace for saved favorite properties, saved search alerts, enquiry history, and scheduled site visits.",
    category: "USER_DASHBOARDS",
    categoryLabel: FEATURE_CATEGORY_LABELS.USER_DASHBOARDS,
    iconName: "Home",
    adminHref: "/dashboard/buyer",
    routePatterns: [
      "/dashboard/buyer",
      "/dashboard/saved-properties",
      "/dashboard/saved-searches",
      "/dashboard/enquiries",
      "/dashboard/site-visits",
    ],
    apiScopes: ["/api/properties/saved/**", "/api/search/saved/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Buyer dashboard UI, saved properties API, and saved search alerts implemented and verified in unit tests; locked for initial Two-Surface launch.",
  },
  {
    featureKey: "tenant_dashboard",
    displayName: "Tenant Dashboard",
    shortLabel: "Tenant Dashboard",
    description:
      "Rental & PG/Co-Living seeker workspace for tracking rental shortlists, move-in preferences, deposit comparisons, and landlord enquiries.",
    category: "USER_DASHBOARDS",
    categoryLabel: FEATURE_CATEGORY_LABELS.USER_DASHBOARDS,
    iconName: "UserRound",
    adminHref: "/dashboard/tenant",
    routePatterns: ["/dashboard/tenant"],
    apiScopes: ["/api/properties/saved/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Tenant role workspace and rental shortlist views implemented in codebase; locked for initial Two-Surface launch.",
  },
  {
    featureKey: "owner_dashboard",
    displayName: "Owner Dashboard",
    shortLabel: "Owner Dashboard",
    description:
      "Self-service Property Owner & Landlord portal for managing own listings, reviewing buyer/tenant enquiries, and viewing listing analytics.",
    category: "USER_DASHBOARDS",
    categoryLabel: FEATURE_CATEGORY_LABELS.USER_DASHBOARDS,
    iconName: "Building2",
    adminHref: "/dashboard/owner",
    routePatterns: [
      "/dashboard/owner/**",
      "/admin/users/owners",
      "/admin/website/owner-dashboard",
    ],
    apiScopes: ["/api/owner/**", "/api/admin/owners/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Owner dashboard pages, owner enquiry inbox, and owner analytics service verified in tests/owner-dashboard.test.tsx; locked for initial launch.",
  },
  {
    featureKey: "broker_agency_dashboard",
    displayName: "Broker/Agency Dashboard",
    shortLabel: "Broker/Agency Dashboard",
    description:
      "Multi-agent Real Estate Brokerage & Channel Partner workspace with team management, RERA verification workflows, and assigned inventory.",
    category: "USER_DASHBOARDS",
    categoryLabel: FEATURE_CATEGORY_LABELS.USER_DASHBOARDS,
    iconName: "Briefcase",
    adminHref: "/dashboard/broker",
    routePatterns: [
      "/dashboard/broker/**",
      "/dashboard/agent/**",
      "/admin/users/brokers",
      "/admin/agencies",
      "/admin/verifications",
      "/admin/website/broker-dashboard",
    ],
    apiScopes: [
      "/api/broker/**",
      "/api/admin/brokers/**",
      "/api/admin/agencies/**",
      "/api/admin/verifications/**",
    ],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Broker & Agency multi-tenant RBAC, team invitations, and verification queue verified in tests/broker-agency-dashboard.test.tsx; locked for initial launch.",
  },
  {
    featureKey: "builder_dashboard",
    displayName: "Builder Dashboard",
    shortLabel: "Builder Dashboard",
    description:
      "Real Estate Developer & Builder portal for managing RERA-registered residential/commercial projects, tower inventory, and project leads.",
    category: "USER_DASHBOARDS",
    categoryLabel: FEATURE_CATEGORY_LABELS.USER_DASHBOARDS,
    iconName: "Building2",
    adminHref: "/dashboard/builder",
    routePatterns: ["/dashboard/builder/**"],
    apiScopes: ["/api/builder/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Builder role dashboard and corporate verification profile implemented in codebase; locked for initial Two-Surface launch.",
  },
  {
    featureKey: "advanced_crm_modules",
    displayName: "Advanced CRM Modules",
    shortLabel: "Advanced CRM Modules",
    description:
      "Multi-stage Broker Lead Pipeline, Kanban deal stages, team lead assignment rules, site-visit scheduling automation, and activity timelines.",
    category: "CRM_AND_WORKFLOWS",
    categoryLabel: FEATURE_CATEGORY_LABELS.CRM_AND_WORKFLOWS,
    iconName: "Briefcase",
    adminHref: "/admin/website/lead-dashboard",
    routePatterns: ["/dashboard/broker/leads/**", "/admin/website/lead-dashboard"],
    apiScopes: ["/api/crm/leads/**"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["broker_agency_dashboard"],
    verificationEvidence:
      "Lead pipeline stages, notes, reminders, and site visit transitions verified in tests/enquiries-crm.test.tsx; locked until Broker Dashboard launch.",
  },
  {
    featureKey: "public_account_registration",
    displayName: "Public User Self-Registration & Role Sign-In",
    shortLabel: "Public User Accounts",
    description:
      "Public self-registration (/register) and non-admin login for Buyers, Tenants, Owners, Brokers, and Builders.",
    category: "CRM_AND_WORKFLOWS",
    categoryLabel: FEATURE_CATEGORY_LABELS.CRM_AND_WORKFLOWS,
    iconName: "UserRound",
    adminHref: "/register",
    routePatterns: ["/register", "/dashboard"],
    apiScopes: ["/api/auth/register"],
    defaultLaunchState: "LOCKED",
    readiness: "READY_TO_ENABLE",
    isProtectedCore: false,
    showInLockedAdminSidebar: false,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Multi-role registration and email verification implemented and verified in tests/auth-rbac.test.ts; locked during public-only guest launch.",
  },

  // =========================================================================
  // 3. LOCKED FEATURES — IN DEVELOPMENT / FUTURE ROADMAP (CANNOT FORCE-ENABLE)
  // =========================================================================
  {
    featureKey: "subscriptions_management",
    displayName: "Subscriptions",
    shortLabel: "Subscriptions",
    description:
      "Tiered membership plans for Property Owners, Brokers, and Builders with active listing quotas, featured credits, and auto-renewal rules.",
    category: "MONETIZATION",
    categoryLabel: FEATURE_CATEGORY_LABELS.MONETIZATION,
    iconName: "CreditCard",
    adminHref: "/admin/subscriptions",
    routePatterns: ["/admin/subscriptions", "/dashboard/subscriptions"],
    apiScopes: ["/api/subscriptions/**", "/api/admin/subscriptions/**"],
    defaultLaunchState: "IN_DEVELOPMENT",
    readiness: "IN_DEVELOPMENT",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["payments_and_checkout", "public_account_registration"],
    verificationEvidence:
      "Prisma Subscription schema present; billing lifecycle UI and webhook reconciliation are in development.",
  },
  {
    featureKey: "payments_and_checkout",
    displayName: "Payments",
    shortLabel: "Payments",
    description:
      "Razorpay & Stripe checkout gateway integration, GST tax invoicing, payment webhook signature verification, and refund ledger.",
    category: "MONETIZATION",
    categoryLabel: FEATURE_CATEGORY_LABELS.MONETIZATION,
    iconName: "CreditCard",
    adminHref: "/admin/payments",
    routePatterns: ["/admin/payments", "/dashboard/payments", "/checkout/**"],
    apiScopes: ["/api/payments/**", "/api/webhooks/razorpay"],
    defaultLaunchState: "IN_DEVELOPMENT",
    readiness: "IN_DEVELOPMENT",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_account_registration"],
    verificationEvidence:
      "Prisma Payment schema present; live Razorpay merchant credentials and GST invoice PDF generator are pending integration.",
  },
  {
    featureKey: "advertisement_management",
    displayName: "Advertisement Management",
    shortLabel: "Advertisement Management",
    description:
      "Sponsored developer banners, locality spotlight placements, impression/click tracking, and campaign pacing controls.",
    category: "MONETIZATION",
    categoryLabel: FEATURE_CATEGORY_LABELS.MONETIZATION,
    iconName: "Megaphone",
    adminHref: "/admin/advertisements",
    routePatterns: ["/admin/advertisements"],
    apiScopes: ["/api/admin/advertisements/**", "/api/ads/**"],
    defaultLaunchState: "IN_DEVELOPMENT",
    readiness: "IN_DEVELOPMENT",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Planned monetization module — ad inventory slots and campaign scheduler are in development.",
  },
  {
    featureKey: "advanced_analytics",
    displayName: "Advanced Analytics",
    shortLabel: "Advanced Analytics",
    description:
      "Locality price trend forecasting, micro-market demand heatmaps, buyer cohort conversion funnels, and downloadable BI reports.",
    category: "AI_AND_AUTOMATION",
    categoryLabel: FEATURE_CATEGORY_LABELS.AI_AND_AUTOMATION,
    iconName: "BarChart3",
    adminHref: "/admin/analytics/market-intelligence",
    routePatterns: ["/admin/analytics/**"],
    apiScopes: ["/api/admin/analytics/predictive/**"],
    defaultLaunchState: "IN_DEVELOPMENT",
    readiness: "IN_DEVELOPMENT",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Planned market intelligence module — historical price index aggregation pipeline is in development.",
  },
  {
    featureKey: "ai_property_matching",
    displayName: "AI Property Matching",
    shortLabel: "AI Property Matching",
    description:
      "Vector-embedding recommendation engine matching buyer budget, commute, Vastu, and amenity preferences to verified property inventory.",
    category: "AI_AND_AUTOMATION",
    categoryLabel: FEATURE_CATEGORY_LABELS.AI_AND_AUTOMATION,
    iconName: "Sparkles",
    adminHref: "/admin/ai/property-matching",
    routePatterns: ["/admin/ai/property-matching"],
    apiScopes: ["/api/ai/matching/**"],
    defaultLaunchState: "IN_DEVELOPMENT",
    readiness: "IN_DEVELOPMENT",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Planned AI module — embedding pipeline and scoring worker are not yet enabled for production.",
  },
  {
    featureKey: "ai_chatbot",
    displayName: "AI Chatbot",
    shortLabel: "AI Chatbot",
    description:
      "24/7 conversational AI real estate concierge for natural-language property discovery, locality Q&A, and instant callback capture.",
    category: "AI_AND_AUTOMATION",
    categoryLabel: FEATURE_CATEGORY_LABELS.AI_AND_AUTOMATION,
    iconName: "Bot",
    adminHref: "/admin/ai/chatbot",
    routePatterns: ["/admin/ai/chatbot"],
    apiScopes: ["/api/ai/chatbot/**"],
    defaultLaunchState: "IN_DEVELOPMENT",
    readiness: "IN_DEVELOPMENT",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["public_website_core"],
    verificationEvidence:
      "Planned AI module — LLM guardrail policy and streaming widget are in development.",
  },
  {
    featureKey: "whatsapp_automation",
    displayName: "WhatsApp Automation",
    shortLabel: "WhatsApp Automation",
    description:
      "Official WhatsApp Business API drip campaigns, instant brochure delivery, site-visit reminders, and two-way webhook routing.",
    category: "AI_AND_AUTOMATION",
    categoryLabel: FEATURE_CATEGORY_LABELS.AI_AND_AUTOMATION,
    iconName: "MessageCircle",
    adminHref: "/admin/automation/whatsapp",
    routePatterns: ["/admin/automation/whatsapp"],
    apiScopes: ["/api/automation/whatsapp/**"],
    defaultLaunchState: "IN_DEVELOPMENT",
    readiness: "IN_DEVELOPMENT",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["admin_enquiries_and_listing_requests"],
    verificationEvidence:
      "Outbound WhatsApp template adapter exists; automated two-way conversational workflows and Meta webhook verification are in development.",
  },
  {
    featureKey: "ai_voice_calling",
    displayName: "AI Voice Calling",
    shortLabel: "AI Voice Calling",
    description:
      "Automated outbound AI voice qualification agent for instant lead callback, budget/timeline verification, and warm broker transfer.",
    category: "AI_AND_AUTOMATION",
    categoryLabel: FEATURE_CATEGORY_LABELS.AI_AND_AUTOMATION,
    iconName: "PhoneCall",
    adminHref: "/admin/automation/voice-calling",
    routePatterns: ["/admin/automation/voice-calling"],
    apiScopes: ["/api/automation/voice/**"],
    defaultLaunchState: "IN_DEVELOPMENT",
    readiness: "IN_DEVELOPMENT",
    isProtectedCore: false,
    showInLockedAdminSidebar: true,
    dependencies: ["admin_enquiries_and_listing_requests"],
    verificationEvidence:
      "Planned telephony AI module — SIP/telephony provider integration is in development.",
  },
] as const;

export const FEATURE_REGISTRY_MAP: ReadonlyMap<
  FeatureKey,
  FeatureRegistryDefinition
> = new Map(FEATURE_REGISTRY.map((item) => [item.featureKey, item]));

export const LOCKED_SIDEBAR_FEATURE_DEFINITIONS: readonly FeatureRegistryDefinition[] =
  FEATURE_REGISTRY.filter((item) => item.showInLockedAdminSidebar);

export function getFeatureDefinition(
  featureKey: string
): FeatureRegistryDefinition | undefined {
  return FEATURE_REGISTRY_MAP.get(featureKey as FeatureKey);
}

/**
 * Resolves which FeatureKey governs an `/admin/...` pathname so locked modules
 * render a consistent FeatureLockedScreen until unlocked in Feature Management.
 */
export function resolveFeatureKeyForAdminPath(
  pathname: string | null | undefined
): FeatureKey | null {
  if (!pathname || !pathname.startsWith("/admin")) return null;
  const clean = pathname.replace(/\/+$/, "") || "/admin";

  // Always-open core overview & feature governance
  if (clean === "/admin") return "admin_dashboard_auth";
  if (clean === "/admin/settings/features") return "admin_feature_management";

  // Media library (Images, Videos, Brochures)
  if (clean === "/admin/media") return "admin_media_library";

  // Website Text CMS, Pages & Branding
  if (
    clean === "/admin/cms" ||
    clean === "/admin/website" ||
    clean === "/admin/website/pages" ||
    clean.startsWith("/admin/website/pages/") ||
    clean === "/admin/website/branding"
  ) {
    return "admin_website_cms";
  }

  // Properties sub-routes: lock taxonomy/pending/settings, keep inventory & add/edit open
  if (
    clean === "/admin/properties/categories" ||
    clean === "/admin/properties/field-configurations" ||
    clean === "/admin/search/filters"
  ) {
    return "admin_categories_and_fields";
  }
  if (
    clean === "/admin/properties/pending" ||
    clean === "/admin/properties/settings"
  ) {
    return "admin_contact_and_essential_settings";
  }
  if (clean === "/admin/properties" || clean.startsWith("/admin/properties/")) {
    return "admin_property_management";
  }

  // Locked extra admin modules
  if (
    clean === "/admin/enquiries" ||
    clean === "/admin/leads" ||
    clean === "/admin/site-visits"
  ) {
    return "admin_enquiries_and_listing_requests";
  }
  if (clean === "/admin/locations") {
    return "admin_locations";
  }
  if (clean.startsWith("/admin/content/")) {
    return "admin_blog_guides_and_faqs";
  }
  if (
    clean === "/admin/seo" ||
    clean === "/admin/website/seo" ||
    clean === "/admin/system/performance"
  ) {
    return "admin_branding_and_seo";
  }
  if (
    clean === "/admin/users/owners" ||
    clean === "/admin/website/owner-dashboard"
  ) {
    return "owner_dashboard";
  }
  if (
    clean === "/admin/users/brokers" ||
    clean === "/admin/agencies" ||
    clean.startsWith("/admin/agencies/") ||
    clean === "/admin/verifications" ||
    clean === "/admin/website/broker-dashboard"
  ) {
    return "broker_agency_dashboard";
  }
  if (clean === "/admin/website/lead-dashboard") {
    return "advanced_crm_modules";
  }
  if (
    clean === "/admin/crm/settings" ||
    clean === "/admin/notifications" ||
    clean.startsWith("/admin/notifications/") ||
    clean === "/admin/settings/notifications" ||
    clean === "/admin/settings/media" ||
    clean === "/admin/support/tickets" ||
    clean === "/admin/users" ||
    clean.startsWith("/admin/users/") ||
    clean === "/admin/audit-logs" ||
    clean.startsWith("/admin/website/")
  ) {
    return "admin_contact_and_essential_settings";
  }

  return null;
}

/**
 * Locked feature modal copy required by Specification Section 2.
 */
export const LOCKED_FEATURE_MODAL_COPY = {
  title: "Feature Locked",
  description:
    "This module is not available in the current property25 release. It can be enabled after development and verification are complete.",
} as const;
