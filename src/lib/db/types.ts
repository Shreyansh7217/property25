// NATIVE MONGOOSE & TYPESCRIPT DOMAIN TYPES FOR BHUMISETU (ZERO @prisma/client DEPENDENCY)
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-namespace */

export const PlatformRole = {
  GUEST: "GUEST",
  BUYER: "BUYER",
  TENANT: "TENANT",
  OWNER: "OWNER",
  BROKER: "BROKER",
  ADMIN: "ADMIN",
  AGENCY_ADMIN: "AGENCY_ADMIN",
  BUILDER: "BUILDER",
  BUILDER_STAFF: "BUILDER_STAFF",
  SUPPORT_STAFF: "SUPPORT_STAFF",
  MODERATOR: "MODERATOR",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;
export type PlatformRole = (typeof PlatformRole)[keyof typeof PlatformRole];

export const AccountType = {
  BUYER: "BUYER",
  TENANT: "TENANT",
  OWNER: "OWNER",
  BROKER: "BROKER",
  BUILDER: "BUILDER",
} as const;
export type AccountType = (typeof AccountType)[keyof typeof AccountType];

export const RoleAssignmentStatus = {
  ACTIVE: "ACTIVE",
  PENDING_REVIEW: "PENDING_REVIEW",
  REVOKED: "REVOKED",
} as const;
export type RoleAssignmentStatus = (typeof RoleAssignmentStatus)[keyof typeof RoleAssignmentStatus];

export const BusinessVerificationType = {
  BROKER: "BROKER",
  BUILDER: "BUILDER",
} as const;
export type BusinessVerificationType = (typeof BusinessVerificationType)[keyof typeof BusinessVerificationType];

export const BusinessVerificationStatus = {
  NOT_SUBMITTED: "NOT_SUBMITTED",
  PENDING_REVIEW: "PENDING_REVIEW",
  VERIFIED: "VERIFIED",
  REJECTED: "REJECTED",
  SUSPENDED: "SUSPENDED",
} as const;
export type BusinessVerificationStatus = (typeof BusinessVerificationStatus)[keyof typeof BusinessVerificationStatus];

export const AuthTokenPurpose = {
  VERIFY_EMAIL: "VERIFY_EMAIL",
  RESET_PASSWORD: "RESET_PASSWORD",
  CHANGE_EMAIL: "CHANGE_EMAIL",
} as const;
export type AuthTokenPurpose = (typeof AuthTokenPurpose)[keyof typeof AuthTokenPurpose];

export const AccountStatus = {
  ACTIVE: "ACTIVE",
  PENDING_VERIFICATION: "PENDING_VERIFICATION",
  SUSPENDED: "SUSPENDED",
  DEACTIVATED: "DEACTIVATED",
} as const;
export type AccountStatus = (typeof AccountStatus)[keyof typeof AccountStatus];

export const OrganizationType = {
  BROKER_AGENCY: "BROKER_AGENCY",
  BUILDER_DEVELOPER: "BUILDER_DEVELOPER",
  PROPERTY_MANAGEMENT: "PROPERTY_MANAGEMENT",
} as const;
export type OrganizationType = (typeof OrganizationType)[keyof typeof OrganizationType];

export const OrganizationStatus = {
  PENDING_VERIFICATION: "PENDING_VERIFICATION",
  VERIFIED: "VERIFIED",
  SUSPENDED: "SUSPENDED",
  REJECTED: "REJECTED",
} as const;
export type OrganizationStatus = (typeof OrganizationStatus)[keyof typeof OrganizationStatus];

export const OrganizationRole = {
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  AGENT: "AGENT",
  STAFF: "STAFF",
} as const;
export type OrganizationRole = (typeof OrganizationRole)[keyof typeof OrganizationRole];

export const MembershipStatus = {
  INVITED: "INVITED",
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  REVOKED: "REVOKED",
} as const;
export type MembershipStatus = (typeof MembershipStatus)[keyof typeof MembershipStatus];

export const TransactionType = {
  BUY: "BUY",
  RENT: "RENT",
  COMMERCIAL: "COMMERCIAL",
  PG: "PG",
  PLOT: "PLOT",
} as const;
export type TransactionType = (typeof TransactionType)[keyof typeof TransactionType];

export const PropertyCategory = {
  RESIDENTIAL: "RESIDENTIAL",
  COMMERCIAL: "COMMERCIAL",
  PLOT_LAND: "PLOT_LAND",
  PG_COLIVING: "PG_COLIVING",
} as const;
export type PropertyCategory = (typeof PropertyCategory)[keyof typeof PropertyCategory];

export const PropertyType = {
  APARTMENT: "APARTMENT",
  INDEPENDENT_HOUSE: "INDEPENDENT_HOUSE",
  VILLA: "VILLA",
  FARMHOUSE: "FARMHOUSE",
  BUILDER_FLOOR: "BUILDER_FLOOR",
  PENTHOUSE: "PENTHOUSE",
  STUDIO: "STUDIO",
  RESIDENTIAL_PLOT: "RESIDENTIAL_PLOT",
  COMMERCIAL_OFFICE: "COMMERCIAL_OFFICE",
  RETAIL_SHOP: "RETAIL_SHOP",
  WAREHOUSE: "WAREHOUSE",
  CO_WORKING: "CO_WORKING",
  PG_ACCOMMODATION: "PG_ACCOMMODATION",
} as const;
export type PropertyType = (typeof PropertyType)[keyof typeof PropertyType];

export const ListingStatus = {
  DRAFT: "DRAFT",
  PENDING_MODERATION: "PENDING_MODERATION",
  CHANGES_REQUESTED: "CHANGES_REQUESTED",
  ACTIVE: "ACTIVE",
  PAUSED: "PAUSED",
  UNDER_OFFER: "UNDER_OFFER",
  SOLD: "SOLD",
  RENTED: "RENTED",
  EXPIRED: "EXPIRED",
  REJECTED: "REJECTED",
  ARCHIVED: "ARCHIVED",
} as const;
export type ListingStatus = (typeof ListingStatus)[keyof typeof ListingStatus];

export const FurnishingStatus = {
  UNFURNISHED: "UNFURNISHED",
  SEMI_FURNISHED: "SEMI_FURNISHED",
  FULLY_FURNISHED: "FULLY_FURNISHED",
} as const;
export type FurnishingStatus = (typeof FurnishingStatus)[keyof typeof FurnishingStatus];

export const FacingDirection = {
  NORTH: "NORTH",
  SOUTH: "SOUTH",
  EAST: "EAST",
  WEST: "WEST",
  NORTH_EAST: "NORTH_EAST",
  NORTH_WEST: "NORTH_WEST",
  SOUTH_EAST: "SOUTH_EAST",
  SOUTH_WEST: "SOUTH_WEST",
} as const;
export type FacingDirection = (typeof FacingDirection)[keyof typeof FacingDirection];

export const PossessionStatus = {
  READY_TO_MOVE: "READY_TO_MOVE",
  UNDER_CONSTRUCTION: "UNDER_CONSTRUCTION",
  NEW_LAUNCH: "NEW_LAUNCH",
} as const;
export type PossessionStatus = (typeof PossessionStatus)[keyof typeof PossessionStatus];

export const MediaType = {
  IMAGE: "IMAGE",
  FLOOR_PLAN: "FLOOR_PLAN",
  VIDEO: "VIDEO",
  VIRTUAL_TOUR: "VIRTUAL_TOUR",
  BROCHURE: "BROCHURE",
  SITE_PLAN: "SITE_PLAN",
} as const;
export type MediaType = (typeof MediaType)[keyof typeof MediaType];

export const ProjectStatus = {
  DRAFT: "DRAFT",
  UPCOMING: "UPCOMING",
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
  ARCHIVED: "ARCHIVED",
} as const;
export type ProjectStatus = (typeof ProjectStatus)[keyof typeof ProjectStatus];

export const UnitAvailabilityStatus = {
  AVAILABLE: "AVAILABLE",
  RESERVED: "RESERVED",
  BOOKED: "BOOKED",
  SOLD: "SOLD",
  BLOCKED: "BLOCKED",
} as const;
export type UnitAvailabilityStatus = (typeof UnitAvailabilityStatus)[keyof typeof UnitAvailabilityStatus];

export const EnquiryIntent = {
  BUY_ENQUIRY: "BUY_ENQUIRY",
  RENT_ENQUIRY: "RENT_ENQUIRY",
  SITE_VISIT_REQUEST: "SITE_VISIT_REQUEST",
  BROCHURE_REQUEST: "BROCHURE_REQUEST",
  CALLBACK_REQUEST: "CALLBACK_REQUEST",
} as const;
export type EnquiryIntent = (typeof EnquiryIntent)[keyof typeof EnquiryIntent];

export const EnquiryStatus = {
  NEW: "NEW",
  CONTACTED: "CONTACTED",
  QUALIFIED: "QUALIFIED",
  INTERESTED: "INTERESTED",
  SITE_VISIT_SCHEDULED: "SITE_VISIT_SCHEDULED",
  SITE_VISIT_COMPLETED: "SITE_VISIT_COMPLETED",
  NEGOTIATION: "NEGOTIATION",
  CLOSED_WON: "CLOSED_WON",
  CLOSED_LOST: "CLOSED_LOST",
  NOT_INTERESTED: "NOT_INTERESTED",
  SPAM: "SPAM",
} as const;
export type EnquiryStatus = (typeof EnquiryStatus)[keyof typeof EnquiryStatus];

export const SiteVisitStatus = {
  REQUESTED: "REQUESTED",
  PENDING_CONFIRMATION: "PENDING_CONFIRMATION",
  CONFIRMED: "CONFIRMED",
  RESCHEDULED: "RESCHEDULED",
  RESCHEDULE_REQUESTED: "RESCHEDULE_REQUESTED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  DECLINED: "DECLINED",
  NO_SHOW: "NO_SHOW",
} as const;
export type SiteVisitStatus = (typeof SiteVisitStatus)[keyof typeof SiteVisitStatus];

export const EnquiryContactMethod = {
  PHONE: "PHONE",
  EMAIL: "EMAIL",
  WHATSAPP: "WHATSAPP",
  ANY: "ANY",
} as const;
export type EnquiryContactMethod = (typeof EnquiryContactMethod)[keyof typeof EnquiryContactMethod];

export const LeadPriority = {
  HOT: "HOT",
  WARM: "WARM",
  COLD: "COLD",
} as const;
export type LeadPriority = (typeof LeadPriority)[keyof typeof LeadPriority];

export const LeadActivityType = {
  ENQUIRY_CREATED: "ENQUIRY_CREATED",
  LEAD_CREATED: "LEAD_CREATED",
  AGENT_ASSIGNED: "AGENT_ASSIGNED",
  AGENT_REASSIGNED: "AGENT_REASSIGNED",
  AGENT_UNASSIGNED: "AGENT_UNASSIGNED",
  STATUS_CHANGED: "STATUS_CHANGED",
  PRIORITY_CHANGED: "PRIORITY_CHANGED",
  NOTE_ADDED: "NOTE_ADDED",
  NOTE_UPDATED: "NOTE_UPDATED",
  FOLLOW_UP_SCHEDULED: "FOLLOW_UP_SCHEDULED",
  FOLLOW_UP_RESCHEDULED: "FOLLOW_UP_RESCHEDULED",
  FOLLOW_UP_COMPLETED: "FOLLOW_UP_COMPLETED",
  FOLLOW_UP_CANCELLED: "FOLLOW_UP_CANCELLED",
  SITE_VISIT_REQUESTED: "SITE_VISIT_REQUESTED",
  SITE_VISIT_CONFIRMED: "SITE_VISIT_CONFIRMED",
  SITE_VISIT_RESCHEDULED: "SITE_VISIT_RESCHEDULED",
  SITE_VISIT_COMPLETED: "SITE_VISIT_COMPLETED",
  SITE_VISIT_CANCELLED: "SITE_VISIT_CANCELLED",
  SITE_VISIT_DECLINED: "SITE_VISIT_DECLINED",
  SITE_VISIT_NO_SHOW: "SITE_VISIT_NO_SHOW",
  NOTIFICATION_DISPATCHED: "NOTIFICATION_DISPATCHED",
  CONTACT_REVEALED: "CONTACT_REVEALED",
  LEAD_CLOSED: "LEAD_CLOSED",
} as const;
export type LeadActivityType = (typeof LeadActivityType)[keyof typeof LeadActivityType];

export const FollowUpStatus = {
  PENDING: "PENDING",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  RESCHEDULED: "RESCHEDULED",
} as const;
export type FollowUpStatus = (typeof FollowUpStatus)[keyof typeof FollowUpStatus];

export const NotificationChannel = {
  IN_APP: "IN_APP",
  EMAIL: "EMAIL",
  SMS: "SMS",
  WHATSAPP: "WHATSAPP",
} as const;
export type NotificationChannel = (typeof NotificationChannel)[keyof typeof NotificationChannel];

export const OutboxDeliveryStatus = {
  PENDING: "PENDING",
  QUEUED: "QUEUED",
  PROCESSING: "PROCESSING",
  PROVIDER_ACCEPTED: "PROVIDER_ACCEPTED",
  SENT: "SENT",
  DELIVERED: "DELIVERED",
  DEV_CAPTURED: "DEV_CAPTURED",
  SIMULATED: "SIMULATED",
  NOT_CONFIGURED: "NOT_CONFIGURED",
  RETRY_SCHEDULED: "RETRY_SCHEDULED",
  FAILED: "FAILED",
  DEAD_LETTER: "DEAD_LETTER",
  SUPPRESSED: "SUPPRESSED",
  CANCELLED: "CANCELLED",
  SKIPPED_OPT_OUT: "SKIPPED_OPT_OUT",
} as const;
export type OutboxDeliveryStatus = (typeof OutboxDeliveryStatus)[keyof typeof OutboxDeliveryStatus];

export const NotificationCategory = {
  PROPERTIES: "PROPERTIES",
  ENQUIRIES: "ENQUIRIES",
  LEADS: "LEADS",
  AGENCY: "AGENCY",
  SITE_VISITS: "SITE_VISITS",
  FOLLOW_UPS: "FOLLOW_UPS",
  SAVED_SEARCHES: "SAVED_SEARCHES",
  ACCOUNT: "ACCOUNT",
  SUPPORT: "SUPPORT",
  SYSTEM: "SYSTEM",
} as const;
export type NotificationCategory = (typeof NotificationCategory)[keyof typeof NotificationCategory];

export const NotificationPriority = {
  LOW: "LOW",
  NORMAL: "NORMAL",
  HIGH: "HIGH",
  CRITICAL: "CRITICAL",
} as const;
export type NotificationPriority = (typeof NotificationPriority)[keyof typeof NotificationPriority];

export const SearchAlertFrequency = {
  INSTANT: "INSTANT",
  DAILY: "DAILY",
  WEEKLY: "WEEKLY",
  OFF: "OFF",
} as const;
export type SearchAlertFrequency = (typeof SearchAlertFrequency)[keyof typeof SearchAlertFrequency];

export const SubscriptionStatus = {
  TRIALING: "TRIALING",
  ACTIVE: "ACTIVE",
  PAST_DUE: "PAST_DUE",
  CANCELLED: "CANCELLED",
  EXPIRED: "EXPIRED",
} as const;
export type SubscriptionStatus = (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export const PaymentStatus = {
  INITIATED: "INITIATED",
  AUTHORIZED: "AUTHORIZED",
  CAPTURED: "CAPTURED",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentGateway = {
  RAZORPAY: "RAZORPAY",
  BANK_TRANSFER: "BANK_TRANSFER",
  MANUAL_INVOICE: "MANUAL_INVOICE",
} as const;
export type PaymentGateway = (typeof PaymentGateway)[keyof typeof PaymentGateway];

export const NotificationType = {
  ENQUIRY_RECEIVED: "ENQUIRY_RECEIVED",
  SITE_VISIT_UPDATE: "SITE_VISIT_UPDATE",
  LISTING_MODERATION: "LISTING_MODERATION",
  PRICE_ALERT: "PRICE_ALERT",
  SUBSCRIPTION_BILLING: "SUBSCRIPTION_BILLING",
  SYSTEM_ANNOUNCEMENT: "SYSTEM_ANNOUNCEMENT",
  LEAD_ASSIGNED: "LEAD_ASSIGNED",
  FOLLOW_UP_REMINDER: "FOLLOW_UP_REMINDER",
  SAVED_SEARCH_ALERT: "SAVED_SEARCH_ALERT",
  SUPPORT_UPDATE: "SUPPORT_UPDATE",
  AGENCY_UPDATE: "AGENCY_UPDATE",
  SECURITY_ALERT: "SECURITY_ALERT",
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const CmsPageStatus = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  UNPUBLISHED: "UNPUBLISHED",
  ARCHIVED: "ARCHIVED",
} as const;
export type CmsPageStatus = (typeof CmsPageStatus)[keyof typeof CmsPageStatus];

export const CmsSectionType = {
  HERO: "HERO",
  SPLIT_HERO: "SPLIT_HERO",
  TEXT: "TEXT",
  TEXT_IMAGE: "TEXT_IMAGE",
  CTA: "CTA",
  FEATURE_GRID: "FEATURE_GRID",
  PROCESS_STEPS: "PROCESS_STEPS",
  CALLOUT: "CALLOUT",
  IMAGE_GALLERY: "IMAGE_GALLERY",
  VIDEO_SECTION: "VIDEO_SECTION",
  ROLE_ECOSYSTEM: "ROLE_ECOSYSTEM",
  EDITORIAL_HIGHLIGHTS: "EDITORIAL_HIGHLIGHTS",
  CONTACT_SUPPORT_CTA: "CONTACT_SUPPORT_CTA",
  LEGAL_DOCUMENT: "LEGAL_DOCUMENT",
  DIVIDER_SPACER: "DIVIDER_SPACER",
  FAQ: "FAQ",
  IMAGE: "IMAGE",
  CATEGORY_SHOWCASE: "CATEGORY_SHOWCASE",
  LOCATION_SHOWCASE: "LOCATION_SHOWCASE",
  CATEGORY_BROWSE_CONFIG: "CATEGORY_BROWSE_CONFIG",
  SEARCH_PAGE_CONFIG: "SEARCH_PAGE_CONFIG",
  PROPERTY_DETAIL_CONFIG: "PROPERTY_DETAIL_CONFIG",
  POST_PROPERTY_CONFIG: "POST_PROPERTY_CONFIG",
  OWNER_DASHBOARD_CONFIG: "OWNER_DASHBOARD_CONFIG",
  BROKER_DASHBOARD_CONFIG: "BROKER_DASHBOARD_CONFIG",
  CONTACT_ADVERTISER_CONFIG: "CONTACT_ADVERTISER_CONFIG",
  CRM_PORTALS_CONFIG: "CRM_PORTALS_CONFIG",
  NOTIFICATIONS_CONFIG: "NOTIFICATIONS_CONFIG",
  SEO_CONFIG: "SEO_CONFIG",
} as const;
export type CmsSectionType = (typeof CmsSectionType)[keyof typeof CmsSectionType];

export const EditorialContentType = {
  BLOG: "BLOG",
  GUIDE: "GUIDE",
  HELP: "HELP",
} as const;
export type EditorialContentType = (typeof EditorialContentType)[keyof typeof EditorialContentType];

export const EditorialStatus = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  ARCHIVED: "ARCHIVED",
} as const;
export type EditorialStatus = (typeof EditorialStatus)[keyof typeof EditorialStatus];

export const SupportTicketStatus = {
  OPEN: "OPEN",
  IN_PROGRESS: "IN_PROGRESS",
  WAITING_FOR_CUSTOMER: "WAITING_FOR_CUSTOMER",
  RESOLVED: "RESOLVED",
  CLOSED: "CLOSED",
} as const;
export type SupportTicketStatus = (typeof SupportTicketStatus)[keyof typeof SupportTicketStatus];

export const SupportTicketPriority = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;
export type SupportTicketPriority = (typeof SupportTicketPriority)[keyof typeof SupportTicketPriority];

export const SupportTicketCategory = {
  GENERAL_ENQUIRY: "GENERAL_ENQUIRY",
  TECHNICAL_SUPPORT: "TECHNICAL_SUPPORT",
  PROPERTY_LISTING_HELP: "PROPERTY_LISTING_HELP",
  ACCOUNT_SUPPORT: "ACCOUNT_SUPPORT",
  BROKER_AGENCY_SUPPORT: "BROKER_AGENCY_SUPPORT",
  BUILDER_SUPPORT: "BUILDER_SUPPORT",
  BUSINESS_PARTNERSHIP: "BUSINESS_PARTNERSHIP",
  REPORT_LISTING: "REPORT_LISTING",
} as const;
export type SupportTicketCategory = (typeof SupportTicketCategory)[keyof typeof SupportTicketCategory];

export const SupportReplyVisibility = {
  PUBLIC_THREAD: "PUBLIC_THREAD",
  INTERNAL_ADMIN_NOTE: "INTERNAL_ADMIN_NOTE",
} as const;
export type SupportReplyVisibility = (typeof SupportReplyVisibility)[keyof typeof SupportReplyVisibility];

export const TaxonomyStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  ARCHIVED: "ARCHIVED",
} as const;
export type TaxonomyStatus = (typeof TaxonomyStatus)[keyof typeof TaxonomyStatus];

export const FieldDataType = {
  STRING: "STRING",
  NUMBER: "NUMBER",
  DECIMAL: "DECIMAL",
  BOOLEAN: "BOOLEAN",
  DATE: "DATE",
  ENUM: "ENUM",
  ENUM_ARRAY: "ENUM_ARRAY",
  RANGE: "RANGE",
  AREA: "AREA",
  CURRENCY: "CURRENCY",
} as const;
export type FieldDataType = (typeof FieldDataType)[keyof typeof FieldDataType];

export const FieldControlType = {
  TEXT: "TEXT",
  TEXTAREA: "TEXTAREA",
  NUMBER: "NUMBER",
  DECIMAL: "DECIMAL",
  SELECT: "SELECT",
  MULTI_SELECT: "MULTI_SELECT",
  BOOLEAN: "BOOLEAN",
  TOGGLE: "TOGGLE",
  DATE: "DATE",
  RANGE: "RANGE",
  AREA_MEASUREMENT: "AREA_MEASUREMENT",
  CURRENCY: "CURRENCY",
} as const;
export type FieldControlType = (typeof FieldControlType)[keyof typeof FieldControlType];

export const StateType = {
  STATE: "STATE",
  UNION_TERRITORY: "UNION_TERRITORY",
} as const;
export type StateType = (typeof StateType)[keyof typeof StateType];

export const SettlementType = {
  MUNICIPAL_CORPORATION: "MUNICIPAL_CORPORATION",
  MUNICIPALITY: "MUNICIPALITY",
  NOTIFIED_AREA_COUNCIL: "NOTIFIED_AREA_COUNCIL",
  TOWN_PANCHAYAT: "TOWN_PANCHAYAT",
  NCT_MUNICIPAL_COUNCIL: "NCT_MUNICIPAL_COUNCIL",
  CITY_MUNICIPAL_COUNCIL: "CITY_MUNICIPAL_COUNCIL",
  TOWN_MUNICIPAL_COUNCIL: "TOWN_MUNICIPAL_COUNCIL",
  CENSUS_TOWN: "CENSUS_TOWN",
  INDUSTRIAL_TOWNSHIP: "INDUSTRIAL_TOWNSHIP",
  METROPOLITAN_CITY: "METROPOLITAN_CITY",
  TOWN: "TOWN",
} as const;
export type SettlementType = (typeof SettlementType)[keyof typeof SettlementType];

export const SubLocalityType = {
  SECTOR: "SECTOR",
  NEIGHBORHOOD: "NEIGHBORHOOD",
  PHASE: "PHASE",
  CORRIDOR: "CORRIDOR",
  EXTENSION: "EXTENSION",
  BLOCK: "BLOCK",
} as const;
export type SubLocalityType = (typeof SubLocalityType)[keyof typeof SubLocalityType];

export const LocationAliasTargetType = {
  COUNTRY: "COUNTRY",
  STATE: "STATE",
  DISTRICT: "DISTRICT",
  CITY: "CITY",
  LOCALITY: "LOCALITY",
  SUB_LOCALITY: "SUB_LOCALITY",
  SEARCH_REGION: "SEARCH_REGION",
} as const;
export type LocationAliasTargetType = (typeof LocationAliasTargetType)[keyof typeof LocationAliasTargetType];

export const CmsMenuPlacement = {
  HEADER: "HEADER",
  FOOTER: "FOOTER",
} as const;
export type CmsMenuPlacement = (typeof CmsMenuPlacement)[keyof typeof CmsMenuPlacement];

export const CmsAssetType = {
  IMAGE: "IMAGE",
  VIDEO: "VIDEO",
  DOCUMENT: "DOCUMENT",
  LOGO: "LOGO",
  FAVICON: "FAVICON",
} as const;
export type CmsAssetType = (typeof CmsAssetType)[keyof typeof CmsAssetType];

export const CmsStorageProvider = {
  CLOUDINARY: "CLOUDINARY",
  S3: "S3",
  LOCAL_DEV: "LOCAL_DEV",
  SYSTEM_STATIC: "SYSTEM_STATIC",
} as const;
export type CmsStorageProvider = (typeof CmsStorageProvider)[keyof typeof CmsStorageProvider];

export const MediaUploadPurpose = {
  PROPERTY_PHOTO: "PROPERTY_PHOTO",
  PROPERTY_VIDEO: "PROPERTY_VIDEO",
  FLOOR_PLAN: "FLOOR_PLAN",
  BROCHURE: "BROCHURE",
  SITE_PLAN: "SITE_PLAN",
  HOMEPAGE_BANNER: "HOMEPAGE_BANNER",
  CATEGORY_IMAGE: "CATEGORY_IMAGE",
  CITY_IMAGE: "CITY_IMAGE",
  BLOG_COVER: "BLOG_COVER",
  GUIDE_IMAGE: "GUIDE_IMAGE",
  CMS_CONTENT_IMAGE: "CMS_CONTENT_IMAGE",
  USER_AVATAR: "USER_AVATAR",
  AGENCY_LOGO: "AGENCY_LOGO",
  BUILDER_LOGO: "BUILDER_LOGO",
  BRAND_LOGO: "BRAND_LOGO",
  FAVICON: "FAVICON",
  PRIVATE_VERIFICATION_DOC: "PRIVATE_VERIFICATION_DOC",
  OTHER_DOCUMENT: "OTHER_DOCUMENT",
} as const;
export type MediaUploadPurpose = (typeof MediaUploadPurpose)[keyof typeof MediaUploadPurpose];

export const MediaVisibility = {
  PUBLIC: "PUBLIC",
  PRIVATE: "PRIVATE",
  AUTHENTICATED: "AUTHENTICATED",
  ORGANIZATION: "ORGANIZATION",
} as const;
export type MediaVisibility = (typeof MediaVisibility)[keyof typeof MediaVisibility];

export const MediaAssetStatus = {
  PENDING_UPLOAD: "PENDING_UPLOAD",
  PROCESSING: "PROCESSING",
  AVAILABLE: "AVAILABLE",
  FAILED: "FAILED",
  QUARANTINED: "QUARANTINED",
  DELETION_PENDING: "DELETION_PENDING",
  ARCHIVED: "ARCHIVED",
} as const;
export type MediaAssetStatus = (typeof MediaAssetStatus)[keyof typeof MediaAssetStatus];

export const MediaFolderScope = {
  GLOBAL_CMS: "GLOBAL_CMS",
  PROPERTY: "PROPERTY",
  USER: "USER",
  AGENCY: "AGENCY",
  PRIVATE_VERIFICATION: "PRIVATE_VERIFICATION",
} as const;
export type MediaFolderScope = (typeof MediaFolderScope)[keyof typeof MediaFolderScope];

export const MediaReferenceEntityType = {
  PROPERTY_MEDIA: "PROPERTY_MEDIA",
  CMS_SECTION: "CMS_SECTION",
  CMS_PAGE_SEO: "CMS_PAGE_SEO",
  EDITORIAL_ARTICLE_COVER: "EDITORIAL_ARTICLE_COVER",
  EDITORIAL_ARTICLE_BLOCK: "EDITORIAL_ARTICLE_BLOCK",
  TAXONOMY_CATEGORY: "TAXONOMY_CATEGORY",
  TAXONOMY_PROPERTY_TYPE: "TAXONOMY_PROPERTY_TYPE",
  USER_AVATAR: "USER_AVATAR",
  ORGANIZATION_LOGO: "ORGANIZATION_LOGO",
  BRANDING_CONFIG: "BRANDING_CONFIG",
  VERIFICATION_DOCUMENT: "VERIFICATION_DOCUMENT",
} as const;
export type MediaReferenceEntityType = (typeof MediaReferenceEntityType)[keyof typeof MediaReferenceEntityType];

export class Decimal {
  private readonly val: number;
  constructor(value: number | string | Decimal) {
    if (value instanceof Decimal) {
      this.val = value.val;
    } else {
      const n = Number(value);
      this.val = Number.isFinite(n) ? n : 0;
    }
  }
  toNumber(): number {
    return this.val;
  }
  toString(): string {
    return String(this.val);
  }
  toFixed(fractionDigits?: number): string {
    return this.val.toFixed(fractionDigits);
  }
  valueOf(): number {
    return this.val;
  }
  toJSON(): number {
    return this.val;
  }
  [Symbol.toPrimitive](hint: string): number | string {
    return hint === "string" ? this.toString() : this.val;
  }
}

export class PrismaClientKnownRequestError extends Error {
  code: string;
  clientVersion: string;
  meta?: Record<string, unknown>;

  constructor(
    message: string,
    options: { code: string; clientVersion?: string; meta?: Record<string, unknown> }
  ) {
    super(message);
    this.name = "PrismaClientKnownRequestError";
    this.code = options.code;
    this.clientVersion = options.clientVersion ?? "mongoose-8.0.0";
    this.meta = options.meta;
  }
}

export class PrismaClientValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PrismaClientValidationError";
  }
}

export class PrismaClientInitializationError extends Error {
  clientVersion: string;
  errorCode?: string;
  constructor(message: string, clientVersion = "mongoose-8.0.0", errorCode?: string) {
    super(message);
    this.name = "PrismaClientInitializationError";
    this.clientVersion = clientVersion;
    this.errorCode = errorCode;
  }
}

export type LooseRecord = Record<string, any>;

export interface UserRecord {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  passwordHash: string | null;
  roles: PlatformRole[];
  status: AccountStatus;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  kycVerifiedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  memberships: OrganizationMembershipRecord[];
  ownedProperties: PropertyRecord[];
  listedProperties: PropertyRecord[];
  sentEnquiries: EnquiryRecord[];
  receivedEnquiries: EnquiryRecord[];
  visitorSiteVisits: SiteVisitRecord[];
  agentSiteVisits: SiteVisitRecord[];
  savedProperties: SavedPropertyRecord[];
  savedSearches: SavedSearchRecord[];
  subscriptions: SubscriptionRecord[];
  payments: PaymentRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  cmsPagesCreated: CmsPageRecord[];
  cmsPagesUpdated: CmsPageRecord[];
  cmsRevisions: CmsRevisionRecord[];
  cmsAssets: CmsAssetRecord[];
  cmsSettingsUpdates: CmsSiteSettingsRecord[];
  cmsMenuUpdates: CmsNavigationMenuRecord[];
  searchConfigRevisions: SearchConfigRevisionRecord[];
  roleAssignments: RoleAssignmentRecord[];
  roleGrants: RoleAssignmentRecord[];
  profile: UserProfileRecord | null;
  ownerProfile: any;
  brokerProfile: any;
  builderProfile: any;
  businessReviews: BusinessVerificationRecord[];
  businessVerification: BusinessVerificationRecord[];
  authSessions: AuthenticationSessionRecord[];
  authTokens: AuthTokenRecord[];
  notificationPreferences: any;
  propertyModerationActions: PropertyModerationHistoryRecord[];
  propertyStatusChanges: PropertyStatusHistoryRecord[];
  agenciesCreated: OrganizationRecord[];
  agenciesReviewed: OrganizationRecord[];
  agencyInvitationsSent: OrganizationInvitationRecord[];
  propertyAssignmentsReceived: PropertyAssignmentRecord[];
  propertyAssignmentsGranted: PropertyAssignmentRecord[];
  enquiryAssignmentsReceived: EnquiryAssignmentRecord[];
  enquiryAssignmentsGranted: EnquiryAssignmentRecord[];
  leadsAsAdvertiser: LeadRecord[];
  leadsAssigned: LeadRecord[];
  leadActivities: LeadActivityRecord[];
  leadNotesAuthored: LeadNoteRecord[];
  leadFollowUpsAssigned: LeadFollowUpRecord[];
  leadFollowUpsCreated: LeadFollowUpRecord[];
  siteVisitsResponded: SiteVisitRecord[];
  contactConsents: ContactConsentRecordRecord[];
  contactReveals: ContactRevealLogRecord[];
  crmSettingsUpdates: CrmPlatformSettingsRecord[];
  editorialArticlesAuthored: EditorialArticleRecord[];
  editorialRevisionsCreated: EditorialRevisionRecord[];
  supportTicketsSubmitted: SupportTicketRecord[];
  supportTicketsAssigned: SupportTicketRecord[];
  supportTicketRepliesAuthored: SupportTicketReplyRecord[];
  cmsRedirectsCreated: CmsRedirectRecord[];
  ownedCmsAssets: CmsAssetRecord[];
  mediaFoldersOwned: MediaFolderRecord[];
  mediaSettingsUpdates: MediaPlatformSettingsRecord[];
  brandingConfigUpdates: BrandingConfigurationRecord[];
  _count: any;
  [key: string]: any;
}
export type User = UserRecord;

export interface RoleAssignmentRecord {
  id: string;
  userId: string;
  role: PlatformRole;
  status: RoleAssignmentStatus;
  assignedById: string | null;
  assignedAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  assignedBy: any;
  _count: any;
  [key: string]: any;
}
export type RoleAssignment = RoleAssignmentRecord;

export interface UserProfileRecord {
  id: string;
  userId: string;
  accountType: AccountType;
  preferredCity: string | null;
  termsAcceptedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  _count: any;
  [key: string]: any;
}
export type UserProfile = UserProfileRecord;

export interface OwnerProfileRecord {
  id: string;
  userId: string;
  preferredCity: string | null;
  ownershipType: string | null;
  publicIdentifier: string | null;
  displayName: string | null;
  bio: string | null;
  publicContactPreference: string | null;
  showPublicProfile: boolean;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  _count: any;
  [key: string]: any;
}
export type OwnerProfile = OwnerProfileRecord;

export interface BrokerProfileRecord {
  id: string;
  userId: string;
  agencyName: string | null;
  businessEmail: string | null;
  businessPhone: string | null;
  city: string | null;
  reraRegistrationNo: string | null;
  displayName: string | null;
  publicIdentifier: string | null;
  bio: string | null;
  operatingAreas: string[];
  publicContactPreference: string | null;
  showPublicProfile: boolean;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  _count: any;
  [key: string]: any;
}
export type BrokerProfile = BrokerProfileRecord;

export interface BuilderProfileRecord {
  id: string;
  userId: string;
  companyName: string | null;
  authorizedRepresentative: string | null;
  companyEmail: string | null;
  contactPhone: string | null;
  registeredBusinessName: string | null;
  operatingCities: any;
  reraRegistrationNo: string | null;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  _count: any;
  [key: string]: any;
}
export type BuilderProfile = BuilderProfileRecord;

export interface BusinessVerificationRecord {
  id: string;
  userId: string;
  type: BusinessVerificationType;
  status: BusinessVerificationStatus;
  details: any;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  reviewedById: string | null;
  decisionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  reviewedBy: any;
  _count: any;
  [key: string]: any;
}
export type BusinessVerification = BusinessVerificationRecord;

export interface AuthenticationSessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  activeRole: PlatformRole;
  persistent: boolean;
  expiresAt: Date;
  lastSeenAt: Date;
  userAgent: string | null;
  revokedAt: Date | null;
  createdAt: Date;
  user: { roleAssignments: Array<{ role: PlatformRole; [key: string]: any }>; memberships: any[]; [key: string]: any };
  _count: any;
  [key: string]: any;
}
export type AuthenticationSession = AuthenticationSessionRecord;

export interface AuthTokenRecord {
  id: string;
  userId: string;
  purpose: AuthTokenPurpose;
  tokenHash: string;
  targetValue: string | null;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
  user: any;
  _count: any;
  [key: string]: any;
}
export type AuthToken = AuthTokenRecord;

export interface AuthRateLimitBucketRecord {
  key: string;
  windowStartedAt: Date;
  attempts: number;
  blockedUntil: Date | null;
  updatedAt: Date;
  _count: any;
  [key: string]: any;
}
export type AuthRateLimitBucket = AuthRateLimitBucketRecord;

export interface UserNotificationPreferenceRecord {
  id: string;
  userId: string;
  emailEnquiries: boolean;
  emailSavedSearches: boolean;
  productUpdates: boolean;
  securityAlerts: boolean;
  inAppProperties: boolean;
  emailProperties: boolean;
  smsProperties: boolean;
  whatsappProperties: boolean;
  inAppEnquiriesLeads: boolean;
  smsEnquiriesLeads: boolean;
  whatsappEnquiriesLeads: boolean;
  inAppSiteVisits: boolean;
  emailSiteVisits: boolean;
  smsSiteVisits: boolean;
  whatsappSiteVisits: boolean;
  inAppFollowUps: boolean;
  emailFollowUps: boolean;
  smsFollowUps: boolean;
  whatsappFollowUps: boolean;
  inAppSavedSearches: boolean;
  smsSavedSearches: boolean;
  whatsappSavedSearches: boolean;
  inAppSupport: boolean;
  emailSupport: boolean;
  inAppAgency: boolean;
  emailAgency: boolean;
  digestFrequency: SearchAlertFrequency;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  timezone: string;
  preferredLocale: string;
  marketingOptIn: boolean;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  _count: any;
  [key: string]: any;
}
export type UserNotificationPreference = UserNotificationPreferenceRecord;

export interface OrganizationRecord {
  id: string;
  name: string;
  slug: string;
  publicIdentifier: string | null;
  legalName: string | null;
  type: OrganizationType;
  status: OrganizationStatus;
  description: string | null;
  logoUrl: string | null;
  logoAssetId: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  reraRegistrationNo: string | null;
  gstin: string | null;
  panNumber: string | null;
  headquartersCity: string | null;
  address: string | null;
  establishedYear: number | null;
  createdByUserId: string | null;
  reviewedById: string | null;
  reviewedAt: Date | null;
  verificationReason: string | null;
  verifiedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  createdBy: any;
  reviewedBy: any;
  memberships: OrganizationMembershipRecord[];
  invitations: OrganizationInvitationRecord[];
  properties: PropertyRecord[];
  propertyAssignments: PropertyAssignmentRecord[];
  projects: ProjectRecord[];
  enquiries: EnquiryRecord[];
  enquiryAssignments: EnquiryAssignmentRecord[];
  leads: LeadRecord[];
  subscriptions: SubscriptionRecord[];
  payments: PaymentRecord[];
  auditLogs: AuditLogRecord[];
  mediaAssets: CmsAssetRecord[];
  mediaFolders: MediaFolderRecord[];
  _count: any;
  [key: string]: any;
}
export type Organization = OrganizationRecord;

export interface OrganizationMembershipRecord {
  id: string;
  userId: string;
  organizationId: string;
  role: OrganizationRole;
  status: MembershipStatus;
  title: string | null;
  reraAgentNo: string | null;
  joinedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  organization: { memberships: any[]; [key: string]: any };
  _count: any;
  [key: string]: any;
}
export type OrganizationMembership = OrganizationMembershipRecord;

export interface OrganizationInvitationRecord {
  id: string;
  organizationId: string;
  inviteeEmail: string;
  invitedByUserId: string;
  intendedRole: OrganizationRole;
  tokenHash: string;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  deliveryStatus: string | null;
  createdAt: Date;
  updatedAt: Date;
  organization: any;
  invitedBy: any;
  _count: any;
  [key: string]: any;
}
export type OrganizationInvitation = OrganizationInvitationRecord;

export interface PropertyAssignmentRecord {
  id: string;
  propertyId: string;
  organizationId: string;
  assignedToUserId: string;
  assignedByUserId: string;
  isActive: boolean;
  note: string | null;
  unassignedAt: Date | null;
  unassignedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  property: any;
  organization: any;
  assignedTo: any;
  assignedBy: any;
  _count: any;
  [key: string]: any;
}
export type PropertyAssignment = PropertyAssignmentRecord;

export interface EnquiryAssignmentRecord {
  id: string;
  enquiryId: string;
  organizationId: string;
  assignedToUserId: string;
  assignedByUserId: string;
  isActive: boolean;
  note: string | null;
  unassignedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  enquiry: any;
  organization: any;
  assignedTo: any;
  assignedBy: any;
  _count: any;
  [key: string]: any;
}
export type EnquiryAssignment = EnquiryAssignmentRecord;

export interface LocationRecord {
  id: string;
  slug: string;
  country: string;
  state: string;
  city: string;
  locality: string;
  subLocality: string | null;
  pincode: string | null;
  latitude: any;
  longitude: any;
  boundaryGeoJson: any;
  isPopular: boolean;
  cityRefId: string | null;
  localityRefId: string | null;
  subLocalityRefId: string | null;
  createdAt: Date;
  updatedAt: Date;
  cityRef: any;
  localityRef: any;
  subLocalityRef: any;
  properties: PropertyRecord[];
  projects: ProjectRecord[];
  _count: any;
  [key: string]: any;
}
export type Location = LocationRecord;

export interface ProjectRecord {
  id: string;
  slug: string;
  name: string;
  organizationId: string;
  locationId: string;
  status: ProjectStatus;
  possessionStatus: PossessionStatus;
  reraRegistrationNo: string | null;
  description: string;
  totalAreaAcres: any;
  totalTowers: number | null;
  totalUnits: number | null;
  priceRangeMin: any;
  priceRangeMax: any;
  launchDate: Date | null;
  possessionDate: Date | null;
  brochureUrl: string | null;
  coverImageUrl: string | null;
  isFeatured: boolean;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  organization: any;
  location: any;
  towers: TowerRecord[];
  units: UnitRecord[];
  properties: PropertyRecord[];
  enquiries: EnquiryRecord[];
  siteVisits: SiteVisitRecord[];
  _count: any;
  [key: string]: any;
}
export type Project = ProjectRecord;

export interface TowerRecord {
  id: string;
  projectId: string;
  name: string;
  totalFloors: number;
  totalUnits: number | null;
  possessionStatus: PossessionStatus;
  possessionDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  project: any;
  units: UnitRecord[];
  _count: any;
  [key: string]: any;
}
export type Tower = TowerRecord;

export interface UnitRecord {
  id: string;
  projectId: string;
  towerId: string | null;
  unitNumber: string;
  bhkConfig: number | null;
  carpetAreaSqft: any;
  builtUpAreaSqft: any;
  superBuiltUpSqft: any;
  basePrice: any;
  floorNumber: number | null;
  facing: FacingDirection | null;
  availabilityStatus: UnitAvailabilityStatus;
  floorPlanUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  project: any;
  tower: any;
  _count: any;
  [key: string]: any;
}
export type Unit = UnitRecord;

export interface PropertyRecord {
  id: string;
  slug: string;
  referenceCode: string;
  title: string;
  description: string;
  transactionType: TransactionType;
  category: PropertyCategory;
  propertyType: PropertyType;
  status: ListingStatus;
  ownerId: string;
  listedById: string;
  organizationId: string | null;
  projectId: string | null;
  locationId: string;
  categoryDefinitionId: string | null;
  propertyTypeDefinitionId: string | null;
  listingPurposeCode: string | null;
  fieldSchemaVersion: number | null;
  dynamicAttributes: any;
  price: any;
  pricePerSqft: any;
  securityDeposit: any;
  maintenanceMonthly: any;
  isPriceNegotiable: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  carpetAreaSqft: any;
  builtUpAreaSqft: any;
  superBuiltUpAreaSqft: any;
  plotAreaSqft: any;
  floorNumber: number | null;
  totalFloors: number | null;
  coveredParkingCount: number;
  openParkingCount: number;
  furnishingStatus: FurnishingStatus | null;
  facing: FacingDirection | null;
  possessionStatus: PossessionStatus;
  availableFrom: Date | null;
  propertyAgeYears: number | null;
  reraRegistrationNo: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  isExclusive: boolean;
  publishedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  moderationReason: string | null;
  moderatedAt: Date | null;
  societyName: string | null;
  privateAddress: string | null;
  publicLocationSummary: string | null;
  priceFrequency: string | null;
  contactPreference: string | null;
  advertiserDisplayName: string | null;
  highlightsText: string[];
  version: number;
  submittedAt: Date | null;
  pausedAt: Date | null;
  pendingRevision: any;
  pendingRevisionSubmittedAt: Date | null;
  pendingRevisionNote: string | null;
  viewsTotal: number;
  uniqueViewsTotal: number;
  owner: any;
  listedBy: any;
  organization: any;
  project: any;
  location: any;
  categoryDefinition: any;
  propertyTypeDefinition: any;
  media: any[];
  amenities: any[];
  enquiries: EnquiryRecord[];
  siteVisits: SiteVisitRecord[];
  savedBy: SavedPropertyRecord[];
  moderationHistory: PropertyModerationHistoryRecord[];
  statusHistory: PropertyStatusHistoryRecord[];
  analyticsDaily: PropertyAnalyticsDailyRecord[];
  viewDeduplications: PropertyViewDeduplicationRecord[];
  assignments: PropertyAssignmentRecord[];
  leads: LeadRecord[];
  contactReveals: ContactRevealLogRecord[];
  _count: any;
  [key: string]: any;
}
export type Property = PropertyRecord;

export interface PropertyMediaRecord {
  id: string;
  propertyId: string;
  assetId: string | null;
  url: string;
  altText: string | null;
  caption: string | null;
  mediaType: MediaType;
  mimeType: string | null;
  sizeBytes: number | null;
  sortOrder: number;
  isPrimary: boolean;
  width: number | null;
  height: number | null;
  mediaCategory: string | null;
  floorPlanTitle: string | null;
  floorPlanAreaSqft: number | null;
  moderationStatus: string;
  moderationNote: string | null;
  createdAt: Date;
  property: any;
  asset: any;
  _count: any;
  [key: string]: any;
}
export type PropertyMedia = PropertyMediaRecord;

export interface PropertyModerationHistoryRecord {
  id: string;
  propertyId: string;
  actorId: string | null;
  action: string;
  fromStatus: ListingStatus | null;
  toStatus: ListingStatus;
  reason: string | null;
  notes: string | null;
  createdAt: Date;
  property: any;
  actor: any;
  _count: any;
  [key: string]: any;
}
export type PropertyModerationHistory = PropertyModerationHistoryRecord;

export interface PropertyStatusHistoryRecord {
  id: string;
  propertyId: string;
  changedById: string | null;
  fromStatus: ListingStatus | null;
  toStatus: ListingStatus;
  reason: string | null;
  createdAt: Date;
  property: any;
  changedBy: any;
  _count: any;
  [key: string]: any;
}
export type PropertyStatusHistory = PropertyStatusHistoryRecord;

export interface PropertyPostingSettingsRecord {
  id: string;
  maxImages: number;
  maxFloorPlans: number;
  maxVideos: number;
  maxBrochures: number;
  maxImageSizeMb: number;
  maxVideoSizeMb: number;
  maxDocumentSizeMb: number;
  requireCoverImage: boolean;
  requireModeration: boolean;
  reReviewOnCriticalEdit: boolean;
  allowPausePublished: boolean;
  allowedPurposes: string[];
  allowedRoles: string[];
  submissionGuidance: string | null;
  showOwnerAnalytics: boolean;
  ownerMaxActiveListings: number;
  ownerMaxDraftListings: number;
  allowAgencyCreation: boolean;
  agencyInvitationExpiryDays: number;
  maxAgencyMembers: number;
  requireAgencyVerificationForPosting: boolean;
  showBrokerAnalytics: boolean;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: any;
  [key: string]: any;
}
export type PropertyPostingSettings = PropertyPostingSettingsRecord;

export interface PropertyAnalyticsDailyRecord {
  id: string;
  propertyId: string;
  date: Date;
  viewsCount: number;
  uniqueViewsCount: number;
  createdAt: Date;
  updatedAt: Date;
  property: any;
  _count: any;
  [key: string]: any;
}
export type PropertyAnalyticsDaily = PropertyAnalyticsDailyRecord;

export interface PropertyViewDeduplicationRecord {
  id: string;
  propertyId: string;
  visitorHash: string;
  viewDate: Date;
  expiresAt: Date;
  createdAt: Date;
  property: any;
  _count: any;
  [key: string]: any;
}
export type PropertyViewDeduplication = PropertyViewDeduplicationRecord;

export interface PropertyAmenityRecord {
  id: string;
  code: string;
  name: string;
  category: string;
  iconName: string | null;
  createdAt: Date;
  properties: PropertyRecord[];
  _count: any;
  [key: string]: any;
}
export type PropertyAmenity = PropertyAmenityRecord;

export interface EnquiryRecord {
  id: string;
  propertyId: string | null;
  projectId: string | null;
  senderId: string | null;
  recipientUserId: string | null;
  organizationId: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  message: string | null;
  intent: EnquiryIntent;
  status: EnquiryStatus;
  preferredContactMethod: EnquiryContactMethod;
  preferredCallbackTime: string | null;
  idempotencyKey: string | null;
  dedupeFingerprint: string | null;
  consentAccepted: boolean;
  consentVersion: string | null;
  whatsappOptIn: boolean;
  budgetMinInr: any;
  budgetMaxInr: any;
  timelineNote: string | null;
  buyerStatusSummary: string | null;
  source: string;
  respondedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  property: any;
  project: any;
  sender: any;
  recipientUser: any;
  organization: any;
  siteVisits: SiteVisitRecord[];
  assignments: EnquiryAssignmentRecord[];
  lead: any;
  consents: ContactConsentRecordRecord[];
  _count: any;
  [key: string]: any;
}
export type Enquiry = EnquiryRecord;

export interface SiteVisitRecord {
  id: string;
  propertyId: string | null;
  projectId: string | null;
  enquiryId: string | null;
  leadId: string | null;
  visitorId: string | null;
  assignedAgentId: string | null;
  respondedById: string | null;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  scheduledAt: Date;
  scheduledEndAt: Date | null;
  requestedWindow: string | null;
  timezone: string;
  status: SiteVisitStatus;
  visitorNotes: string | null;
  agentNotes: string | null;
  cancellationReason: string | null;
  outcomeNote: string | null;
  respondedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  property: any;
  project: any;
  enquiry: any;
  lead: any;
  visitor: any;
  assignedAgent: any;
  respondedBy: any;
  _count: any;
  [key: string]: any;
}
export type SiteVisit = SiteVisitRecord;

export interface LeadRecord {
  id: string;
  enquiryId: string;
  propertyId: string | null;
  projectId: string | null;
  advertiserUserId: string | null;
  organizationId: string | null;
  assignedAgentId: string | null;
  status: EnquiryStatus;
  priority: LeadPriority;
  source: string;
  qualificationNote: string | null;
  budgetNote: string | null;
  preferredLocality: string | null;
  timelineNote: string | null;
  financingStatus: string | null;
  nextFollowUpAt: Date | null;
  lastActivityAt: Date;
  closedAt: Date | null;
  closeReason: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  enquiry: { assignments: any[]; [key: string]: any };
  property: any;
  advertiserUser: any;
  organization: any;
  assignedAgent: any;
  activities: LeadActivityRecord[];
  notes: LeadNoteRecord[];
  followUps: LeadFollowUpRecord[];
  siteVisits: SiteVisitRecord[];
  _count: any;
  [key: string]: any;
}
export type Lead = LeadRecord;

export interface LeadActivityRecord {
  id: string;
  leadId: string;
  actorId: string | null;
  activityType: LeadActivityType;
  summary: string;
  metadata: any;
  isBuyerVisible: boolean;
  createdAt: Date;
  lead: any;
  actor: any;
  _count: any;
  [key: string]: any;
}
export type LeadActivity = LeadActivityRecord;

export interface LeadNoteRecord {
  id: string;
  leadId: string;
  authorId: string;
  content: string;
  isInternal: boolean;
  editedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lead: any;
  author: any;
  _count: any;
  [key: string]: any;
}
export type LeadNote = LeadNoteRecord;

export interface LeadFollowUpRecord {
  id: string;
  leadId: string;
  assignedToUserId: string;
  createdByUserId: string;
  dueAt: Date;
  timezone: string;
  status: FollowUpStatus;
  note: string | null;
  outcome: string | null;
  reminderSentAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lead: any;
  assignedTo: any;
  createdBy: any;
  _count: any;
  [key: string]: any;
}
export type LeadFollowUp = LeadFollowUpRecord;

export interface ContactConsentRecordRecord {
  id: string;
  enquiryId: string;
  userId: string | null;
  purpose: string;
  granted: boolean;
  consentTextVersion: string;
  consentTextSnapshot: string;
  capturedAt: Date;
  enquiry: any;
  user: any;
  _count: any;
  [key: string]: any;
}
export type ContactConsentRecord = ContactConsentRecordRecord;

export interface ContactRevealLogRecord {
  id: string;
  propertyId: string;
  viewerUserId: string | null;
  channel: string;
  revealedAt: Date;
  property: any;
  viewerUser: any;
  _count: any;
  [key: string]: any;
}
export type ContactRevealLog = ContactRevealLogRecord;

export interface NotificationOutboxEventRecord {
  id: string;
  idempotencyKey: string;
  notificationId: string | null;
  channel: NotificationChannel;
  category: NotificationCategory;
  priority: NotificationPriority;
  eventType: string;
  recipientEmail: string | null;
  recipientPhone: string | null;
  recipientUserId: string | null;
  entityType: string;
  entityId: string;
  templateCode: string | null;
  templateVersion: number;
  payload: any;
  status: OutboxDeliveryStatus;
  attemptCount: number;
  maxAttempts: number;
  scheduledAt: Date;
  nextAttemptAt: Date;
  lockedAt: Date | null;
  lockedByWorker: string | null;
  providerName: string | null;
  providerMessageId: string | null;
  providerResponse: any;
  failureCode: string | null;
  lastError: string | null;
  sentAt: Date | null;
  deliveredAt: Date | null;
  processedAt: Date | null;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: any;
  [key: string]: any;
}
export type NotificationOutboxEvent = NotificationOutboxEventRecord;

export interface CrmPlatformSettingsRecord {
  id: string;
  supportedEnquiryTypes: string[];
  statusLabels: any;
  priorityLabels: any;
  defaultFollowUpHours: number;
  duplicateWindowMinutes: number;
  maxEnquiriesPerHourPerIp: number;
  siteVisitMinLeadHours: number;
  allowGuestEnquiries: boolean;
  allowGuestSiteVisits: boolean;
  allowOwnerFollowUps: boolean;
  allowContactReveal: boolean;
  enableEmailNotifications: boolean;
  enableWhatsappNotifications: boolean;
  retentionDays: number;
  consentTextVersion: string;
  consentTextBody: string;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: any;
  _count: any;
  [key: string]: any;
}
export type CrmPlatformSettings = CrmPlatformSettingsRecord;

export interface SavedPropertyRecord {
  id: string;
  userId: string;
  propertyId: string;
  notes: string | null;
  createdAt: Date;
  user: any;
  property: any;
  _count: any;
  [key: string]: any;
}
export type SavedProperty = SavedPropertyRecord;

export interface SavedSearchRecord {
  id: string;
  userId: string;
  name: string;
  transactionType: TransactionType;
  purposeCode: string | null;
  categorySlug: string | null;
  propertyTypeSlug: string | null;
  locationSlug: string | null;
  serializedQuery: string | null;
  filters: any;
  alertFrequency: SearchAlertFrequency;
  isActive: boolean;
  lastNotifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  _count: any;
  [key: string]: any;
}
export type SavedSearch = SavedSearchRecord;

export interface SubscriptionRecord {
  id: string;
  userId: string | null;
  organizationId: string | null;
  planCode: string;
  planName: string;
  status: SubscriptionStatus;
  activeListingsLimit: number;
  featuredListingsLimit: number;
  startsAt: Date;
  endsAt: Date;
  autoRenew: boolean;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  organization: any;
  payments: PaymentRecord[];
  _count: any;
  [key: string]: any;
}
export type Subscription = SubscriptionRecord;

export interface PaymentRecord {
  id: string;
  subscriptionId: string | null;
  userId: string;
  organizationId: string | null;
  amount: any;
  taxAmount: any;
  totalAmount: any;
  currency: string;
  gateway: PaymentGateway;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  invoiceNumber: string | null;
  status: PaymentStatus;
  failureReason: string | null;
  metadata: any;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  subscription: any;
  user: any;
  organization: any;
  _count: any;
  [key: string]: any;
}
export type Payment = PaymentRecord;

export interface NotificationRecord {
  id: string;
  userId: string;
  type: NotificationType;
  eventKey: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  body: string;
  actionUrl: string | null;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  organizationId: string | null;
  idempotencyKey: string | null;
  metadata: any;
  isDemo: boolean;
  readAt: Date | null;
  archivedAt: Date | null;
  createdAt: Date;
  user: any;
  _count: any;
  [key: string]: any;
}
export type Notification = NotificationRecord;

export interface NotificationTemplateRecord {
  id: string;
  templateKey: string;
  channel: NotificationChannel;
  locale: string;
  name: string;
  category: NotificationCategory;
  eventKey: string;
  subject: string | null;
  heading: string | null;
  bodyTemplate: string;
  ctaLabel: string | null;
  ctaUrlTemplate: string | null;
  supportedVariables: string[];
  externalTemplateName: string | null;
  externalApprovalStatus: string;
  status: string;
  draftPayload: any;
  version: number;
  publishedVersion: number;
  publishedAt: Date;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  revisions: NotificationTemplateRevisionRecord[];
  _count: any;
  [key: string]: any;
}
export type NotificationTemplate = NotificationTemplateRecord;

export interface NotificationTemplateRevisionRecord {
  id: string;
  templateId: string;
  version: number;
  event: string;
  snapshot: any;
  createdById: string | null;
  createdAt: Date;
  template: any;
  _count: any;
  [key: string]: any;
}
export type NotificationTemplateRevision = NotificationTemplateRevisionRecord;

export interface ScheduledReminderRecord {
  id: string;
  idempotencyKey: string;
  reminderType: string;
  recipientUserId: string;
  relatedEntityType: string;
  relatedEntityId: string;
  scheduledAt: Date;
  timezone: string;
  status: string;
  payload: any;
  processedAt: Date | null;
  cancelledAt: Date | null;
  cancellationReason: string | null;
  lastError: string | null;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: any;
  [key: string]: any;
}
export type ScheduledReminder = ScheduledReminderRecord;

export interface SavedSearchAlertMatchRecord {
  id: string;
  savedSearchId: string;
  userId: string;
  propertyId: string;
  matchedPrice: any;
  notifiedAt: Date;
  _count: any;
  [key: string]: any;
}
export type SavedSearchAlertMatch = SavedSearchAlertMatchRecord;

export interface NotificationPlatformSettingsRecord {
  id: string;
  enableInApp: boolean;
  enableEmail: boolean;
  enableSms: boolean;
  enableWhatsapp: boolean;
  activeEmailProvider: string;
  activeSmsProvider: string;
  activeWhatsappProvider: string;
  siteVisitReminderHoursBefore: number;
  siteVisitDayOfReminderHourIst: number;
  followUpReminderMinutesBefore: number;
  overdueFollowUpEscalationHours: number;
  listingExpiryReminderDaysBefore: number;
  maxOutboxRetries: number;
  retryBaseDelaySeconds: number;
  workerBatchSize: number;
  workerLeaseSeconds: number;
  pollingIntervalSeconds: number;
  retentionDays: number;
  blockDemoExternalDelivery: boolean;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: any;
  [key: string]: any;
}
export type NotificationPlatformSettings = NotificationPlatformSettingsRecord;

export interface AuditLogRecord {
  id: string;
  actorId: string | null;
  organizationId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  previousState: any;
  nextState: any;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
  actor: any;
  organization: any;
  _count: any;
  [key: string]: any;
}
export type AuditLog = AuditLogRecord;

export interface CmsPageRecord {
  id: string;
  slug: string;
  publishedSlug: string | null;
  title: string;
  summary: string | null;
  status: CmsPageStatus;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  draftVersion: number;
  publishedVersion: number | null;
  publishedAt: Date | null;
  publishedContent: any;
  createdById: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  sections: CmsSectionRecord[];
  revisions: CmsRevisionRecord[];
  createdBy: any;
  updatedBy: any;
  _count: any;
  [key: string]: any;
}
export type CmsPage = CmsPageRecord;

export interface CmsSectionRecord {
  id: string;
  pageId: string;
  key: string;
  type: CmsSectionType;
  heading: string | null;
  payload: any;
  sortOrder: number;
  isEnabled: boolean;
  assetId: string | null;
  createdAt: Date;
  updatedAt: Date;
  page: any;
  asset: any;
  _count: any;
  [key: string]: any;
}
export type CmsSection = CmsSectionRecord;

export interface CmsRevisionRecord {
  id: string;
  pageId: string;
  revisionNumber: number;
  event: string;
  snapshot: any;
  createdById: string | null;
  createdAt: Date;
  page: any;
  createdBy: any;
  _count: any;
  [key: string]: any;
}
export type CmsRevision = CmsRevisionRecord;

export interface CmsSiteSettingsRecord {
  id: string;
  draftSettings: any;
  publishedSettings: any;
  version: number;
  publishedVersion: number | null;
  updatedById: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: any;
  _count: any;
  [key: string]: any;
}
export type CmsSiteSettings = CmsSiteSettingsRecord;

export interface CmsNavigationMenuRecord {
  id: string;
  placement: CmsMenuPlacement;
  draftItems: any;
  publishedItems: any;
  version: number;
  publishedVersion: number | null;
  updatedById: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: any;
  _count: any;
  [key: string]: any;
}
export type CmsNavigationMenu = CmsNavigationMenuRecord;

export interface CmsAssetRecord {
  id: string;
  type: CmsAssetType;
  provider: CmsStorageProvider;
  storageKey: string;
  providerAssetId: string | null;
  providerPublicId: string | null;
  publicUrl: string;
  thumbnailUrl: string | null;
  originalName: string;
  displayName: string | null;
  mimeType: string;
  format: string | null;
  sizeBytes: any;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  altText: string | null;
  caption: string | null;
  description: string | null;
  checksumSha256: string | null;
  purpose: MediaUploadPurpose;
  visibility: MediaVisibility;
  status: MediaAssetStatus;
  folderId: string | null;
  uploadedById: string | null;
  ownerUserId: string | null;
  agencyId: string | null;
  transformations: any;
  licenseSource: string | null;
  isDemoAsset: boolean;
  failureReason: string | null;
  archivedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  uploadedBy: any;
  ownerUser: any;
  agency: any;
  folder: any;
  tags: MediaAssetTagRecord[];
  references: MediaReferenceRecord[];
  sections: CmsSectionRecord[];
  taxonomyCategories: PropertyCategoryDefinitionRecord[];
  taxonomyTypes: PropertyTypeDefinitionRecord[];
  propertyMedia: PropertyMediaRecord[];
  editorialArticles: EditorialArticleRecord[];
  _count: any;
  [key: string]: any;
}
export type CmsAsset = CmsAssetRecord;

export interface MediaFolderRecord {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  scope: MediaFolderScope;
  ownerUserId: string | null;
  agencyId: string | null;
  description: string | null;
  sortOrder: number;
  isSystem: boolean;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  parent: any;
  children: MediaFolderRecord[];
  ownerUser: any;
  agency: any;
  assets: CmsAssetRecord[];
  _count: any;
  [key: string]: any;
}
export type MediaFolder = MediaFolderRecord;

export interface MediaTagRecord {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
  assets: MediaAssetTagRecord[];
  _count: any;
  [key: string]: any;
}
export type MediaTag = MediaTagRecord;

export interface MediaAssetTagRecord {
  assetId: string;
  tagId: string;
  asset: any;
  tag: any;
  _count: any;
  [key: string]: any;
}
export type MediaAssetTag = MediaAssetTagRecord;

export interface MediaReferenceRecord {
  id: string;
  assetId: string;
  entityType: MediaReferenceEntityType;
  entityId: string;
  fieldKey: string;
  label: string | null;
  href: string | null;
  isPublished: boolean;
  transformationOverride: any;
  createdAt: Date;
  updatedAt: Date;
  asset: any;
  _count: any;
  [key: string]: any;
}
export type MediaReference = MediaReferenceRecord;

export interface MediaPlatformSettingsRecord {
  id: string;
  allowedImageMimes: string[];
  allowedVideoMimes: string[];
  allowedDocMimes: string[];
  maxImageSizeMb: number;
  maxVideoSizeMb: number;
  maxDocSizeMb: number;
  defaultImageQuality: number;
  thumbnailWidthPx: number;
  cardWidthPx: number;
  galleryWidthPx: number;
  heroWidthPx: number;
  maxConcurrentUploads: number;
  orphanRetentionDays: number;
  userUploadQuotaMb: number;
  agencyUploadQuotaMb: number;
  uploadGuidanceText: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: any;
  _count: any;
  [key: string]: any;
}
export type MediaPlatformSettings = MediaPlatformSettingsRecord;

export interface BrandingConfigurationRecord {
  id: string;
  primaryLogoAssetId: string | null;
  primaryLogoUrl: string;
  darkLogoAssetId: string | null;
  darkLogoUrl: string | null;
  headerLogoAssetId: string | null;
  headerLogoUrl: string;
  footerLogoAssetId: string | null;
  footerLogoUrl: string;
  faviconAssetId: string | null;
  faviconUrl: string;
  appleTouchIconAssetId: string | null;
  appleTouchIconUrl: string;
  ogShareImageAssetId: string | null;
  ogShareImageUrl: string;
  defaultPropertyCoverUrl: string;
  defaultAvatarUrl: string | null;
  draftPayload: any;
  version: number;
  publishedVersion: number;
  publishedAt: Date;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: any;
  _count: any;
  [key: string]: any;
}
export type BrandingConfiguration = BrandingConfigurationRecord;

export interface ListingPurposeRecord {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  categoryPurposes: PropertyCategoryPurposeRecord[];
  typePurposes: PropertyTypePurposeRecord[];
  searchFilterConfigs: SearchFilterConfigurationRecord[];
  _count: any;
  [key: string]: any;
}
export type ListingPurpose = ListingPurposeRecord;

export interface PropertyCategoryDefinitionRecord {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  imageAssetId: string | null;
  imageUrl: string | null;
  legacyCategory: PropertyCategory | null;
  supportsNewProjects: boolean;
  displayOrder: number;
  status: TaxonomyStatus;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
  imageAsset: any;
  propertyTypes: PropertyTypeDefinitionRecord[];
  contextTypes: PropertyTypeCategoryContextRecord[];
  allowedPurposes: PropertyCategoryPurposeRecord[];
  properties: PropertyRecord[];
  searchFilterConfigs: SearchFilterConfigurationRecord[];
  _count: any;
  [key: string]: any;
}
export type PropertyCategoryDefinition = PropertyCategoryDefinitionRecord;

export interface PropertyCategoryPurposeRecord {
  id: string;
  categoryId: string;
  purposeId: string;
  isDefault: boolean;
  enabled: boolean;
  displayOrder: number;
  category: any;
  purpose: any;
  _count: any;
  [key: string]: any;
}
export type PropertyCategoryPurpose = PropertyCategoryPurposeRecord;

export interface PropertyTypeDefinitionRecord {
  id: string;
  categoryId: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  imageAssetId: string | null;
  imageUrl: string | null;
  legacyPropertyType: PropertyType | null;
  supportsNewProjects: boolean;
  schemaVersion: number;
  displayOrder: number;
  status: TaxonomyStatus;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
  category: any;
  imageAsset: any;
  displayContexts: PropertyTypeCategoryContextRecord[];
  purposes: PropertyTypePurposeRecord[];
  fields: PropertyTypeFieldRecord[];
  properties: PropertyRecord[];
  searchFilterConfigs: SearchFilterConfigurationRecord[];
  _count: any;
  [key: string]: any;
}
export type PropertyTypeDefinition = PropertyTypeDefinitionRecord;

export interface PropertyTypeCategoryContextRecord {
  id: string;
  propertyTypeId: string;
  categoryId: string;
  displayOrder: number;
  propertyType: any;
  category: any;
  _count: any;
  [key: string]: any;
}
export type PropertyTypeCategoryContext = PropertyTypeCategoryContextRecord;

export interface PropertyTypePurposeRecord {
  id: string;
  propertyTypeId: string;
  purposeId: string;
  enabled: boolean;
  isDefault: boolean;
  displayOrder: number;
  propertyType: any;
  purpose: any;
  _count: any;
  [key: string]: any;
}
export type PropertyTypePurpose = PropertyTypePurposeRecord;

export interface PropertyFieldDefinitionRecord {
  id: string;
  key: string;
  label: string;
  description: string | null;
  groupKey: string;
  dataType: FieldDataType;
  controlType: FieldControlType;
  validationSchema: any;
  unitType: string | null;
  placeholder: string | null;
  helpText: string | null;
  isFilterable: boolean;
  isCore: boolean;
  displayOrder: number;
  status: TaxonomyStatus;
  createdAt: Date;
  updatedAt: Date;
  options: PropertyFieldOptionRecord[];
  typeMappings: PropertyTypeFieldRecord[];
  searchFilterConfigs: SearchFilterConfigurationRecord[];
  _count: any;
  [key: string]: any;
}
export type PropertyFieldDefinition = PropertyFieldDefinitionRecord;

export interface PropertyFieldOptionRecord {
  id: string;
  fieldDefinitionId: string;
  value: string;
  label: string;
  displayOrder: number;
  enabled: boolean;
  fieldDefinition: any;
  _count: any;
  [key: string]: any;
}
export type PropertyFieldOption = PropertyFieldOptionRecord;

export interface PropertyTypeFieldRecord {
  id: string;
  propertyTypeId: string;
  fieldDefinitionId: string;
  applicablePurposeCodes: string[];
  labelOverride: string | null;
  sectionName: string | null;
  isRequired: boolean;
  isVisible: boolean;
  isSearchable: boolean;
  isFilterable: boolean;
  displayOrder: number;
  defaultValue: any;
  allowedOptionValues: string[];
  visibilityCondition: any;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  propertyType: any;
  fieldDefinition: PropertyFieldDefinitionRecord;
  _count: any;
  [key: string]: any;
}
export type PropertyTypeField = PropertyTypeFieldRecord;

export interface CountryRecord {
  id: string;
  code: string;
  name: string;
  slug: string;
  phoneCode: string | null;
  currencyCode: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  states: StateRecord[];
  searchRegions: SearchRegionRecord[];
  aliases: LocationAliasRecord[];
  _count: any;
  [key: string]: any;
}
export type Country = CountryRecord;

export interface StateRecord {
  id: string;
  countryId: string;
  code: string;
  name: string;
  slug: string;
  type: StateType;
  lgdCode?: string | null;
  census2011Code?: string | null;
  normalizedName?: string | null;
  sourceName?: string | null;
  sourceVersion?: string | null;
  lastVerifiedAt?: Date | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  country: any;
  districts?: DistrictRecord[];
  cities: CityRecord[];
  aliases: LocationAliasRecord[];
  _count: any;
  [key: string]: any;
}
export type State = StateRecord;

export interface DistrictRecord {
  id: string;
  stateId: string;
  name: string;
  slug: string;
  normalizedName?: string | null;
  lgdCode?: string | null;
  census2011Code?: string | null;
  isActive: boolean;
  displayOrder: number;
  sourceName?: string | null;
  sourceVersion?: string | null;
  lastVerifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  state: any;
  cities: CityRecord[];
  aliases: LocationAliasRecord[];
  _count: any;
  [key: string]: any;
}
export type District = DistrictRecord;

export interface CityRecord {
  id: string;
  stateId: string;
  districtId?: string | null;
  name: string;
  slug: string;
  administrativeDistrict: string | null;
  lgdCode?: string | null;
  alternateLgdCodes?: string[];
  census2011Code?: string | null;
  settlementType?: SettlementType | null;
  normalizedName?: string | null;
  pincodes?: string[];
  sourceName?: string | null;
  sourceVersion?: string | null;
  lastVerifiedAt?: Date | null;
  latitude: any;
  longitude: any;
  seoTitle: string | null;
  seoDescription: string | null;
  isActive: boolean;
  isPopular: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  state: any;
  district?: any;
  localities: LocalityRecord[];
  regionLinks: SearchRegionCityRecord[];
  aliases: LocationAliasRecord[];
  legacyLocations: LocationRecord[];
  _count: any;
  [key: string]: any;
}
export type City = CityRecord;

export interface LocationImportRunRecord {
  id: string;
  datasetName: string;
  sourceUrl: string;
  sourceVersion: string;
  mode: string;
  status: string;
  statesCount: number;
  unionTerritoriesCount: number;
  districtsCount: number;
  citiesCount: number;
  aliasesCount: number;
  insertedCount: number;
  updatedCount: number;
  preservedCount: number;
  mergedDuplicatesCount: number;
  errorCount: number;
  summaryJson: any;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  [key: string]: any;
}
export type LocationImportRun = LocationImportRunRecord;

export interface LocalityRecord {
  id: string;
  cityId: string;
  name: string;
  slug: string;
  district: string | null;
  pincode: string | null;
  latitude: any;
  longitude: any;
  isActive: boolean;
  isPopular: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  city: any;
  subLocalities: SubLocalityRecord[];
  aliases: LocationAliasRecord[];
  legacyLocations: LocationRecord[];
  _count: any;
  [key: string]: any;
}
export type Locality = LocalityRecord;

export interface SubLocalityRecord {
  id: string;
  localityId: string;
  name: string;
  slug: string;
  type: SubLocalityType;
  pincode: string | null;
  latitude: any;
  longitude: any;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  locality: any;
  aliases: LocationAliasRecord[];
  legacyLocations: LocationRecord[];
  _count: any;
  [key: string]: any;
}
export type SubLocality = SubLocalityRecord;

export interface SearchRegionRecord {
  id: string;
  countryId: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  isPopular: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  country: any;
  cities: SearchRegionCityRecord[];
  aliases: LocationAliasRecord[];
  _count: any;
  [key: string]: any;
}
export type SearchRegion = SearchRegionRecord;

export interface SearchRegionCityRecord {
  id: string;
  regionId: string;
  cityId: string;
  displayOrder: number;
  region: any;
  city: any;
  _count: any;
  [key: string]: any;
}
export type SearchRegionCity = SearchRegionCityRecord;

export interface LocationAliasRecord {
  id: string;
  targetType: LocationAliasTargetType;
  targetId: string;
  alias: string;
  normalizedAlias: string;
  countryId: string | null;
  stateId: string | null;
  districtId?: string | null;
  cityId: string | null;
  localityId: string | null;
  subLocalityId: string | null;
  searchRegionId: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  country: any;
  state: any;
  district?: any;
  city: any;
  locality: any;
  subLocality: any;
  searchRegion: SearchRegionRecord | null;
  _count: any;
  [key: string]: any;
}
export type LocationAlias = LocationAliasRecord;

export interface SearchFilterConfigurationRecord {
  id: string;
  scopeKey: string;
  filterKey: string;
  purposeId: string | null;
  categoryId: string | null;
  propertyTypeId: string | null;
  fieldDefinitionId: string | null;
  groupKey: string;
  displayLabel: string;
  helpText: string | null;
  controlType: string;
  displayOrder: number;
  isEnabled: boolean;
  isVisibleInBasic: boolean;
  isDefaultExpanded: boolean;
  defaultValueJson: any;
  quickSelectRangesJson: any;
  allowedOptionValues: string[];
  draftConfigJson: any;
  hasUnpublishedDraft: boolean;
  configVersion: number;
  isPublished: boolean;
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  purpose: any;
  category: any;
  propertyType: any;
  fieldDefinition: any;
  _count: any;
  [key: string]: any;
}
export type SearchFilterConfiguration = SearchFilterConfigurationRecord;

export interface SearchConfigRevisionRecord {
  id: string;
  scopeKey: string;
  revisionNumber: number;
  event: string;
  snapshot: any;
  actorId: string | null;
  createdAt: Date;
  actor: any;
  _count: any;
  [key: string]: any;
}
export type SearchConfigRevision = SearchConfigRevisionRecord;

export interface SearchPresetRecord {
  id: string;
  slug: string;
  label: string;
  description: string | null;
  purposeCode: string;
  categorySlug: string | null;
  propertyTypeSlug: string | null;
  citySlug: string | null;
  icon: string | null;
  filterParamsJson: any;
  displayOrder: number;
  isEnabled: boolean;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: any;
  [key: string]: any;
}
export type SearchPreset = SearchPresetRecord;

export interface ContentCategoryRecord {
  id: string;
  contentType: EditorialContentType;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  displayOrder: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
  articles: EditorialArticleRecord[];
  _count: any;
  [key: string]: any;
}
export type ContentCategory = ContentCategoryRecord;

export interface ContentTagRecord {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
  articles: EditorialArticleTagRecord[];
  _count: any;
  [key: string]: any;
}
export type ContentTag = ContentTagRecord;

export interface EditorialArticleRecord {
  id: string;
  contentType: EditorialContentType;
  slug: string;
  title: string;
  excerpt: string;
  summary: string | null;
  structuredBlocks: any;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  coverAssetId: string | null;
  readingTimeMinutes: number;
  categoryId: string;
  authorName: string | null;
  authorRole: string | null;
  authorId: string | null;
  status: EditorialStatus;
  isFeatured: boolean;
  isDemoContent: boolean;
  helpfulCount: number;
  notHelpfulCount: number;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  ogImageUrl: string | null;
  noIndex: boolean;
  version: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  category: any;
  coverAsset: any;
  author: any;
  tags: EditorialArticleTagRecord[];
  revisions: EditorialRevisionRecord[];
  _count: any;
  [key: string]: any;
}
export type EditorialArticle = EditorialArticleRecord;

export interface EditorialArticleTagRecord {
  articleId: string;
  tagId: string;
  article: any;
  tag: any;
  _count: any;
  [key: string]: any;
}
export type EditorialArticleTag = EditorialArticleTagRecord;

export interface EditorialRevisionRecord {
  id: string;
  articleId: string;
  revisionNumber: number;
  event: string;
  snapshot: any;
  createdById: string | null;
  createdAt: Date;
  article: any;
  createdBy: any;
  _count: any;
  [key: string]: any;
}
export type EditorialRevision = EditorialRevisionRecord;

export interface FaqCategoryRecord {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
  items: FaqItemRecord[];
  _count: any;
  [key: string]: any;
}
export type FaqCategory = FaqCategoryRecord;

export interface FaqItemRecord {
  id: string;
  categoryId: string;
  question: string;
  answer: string;
  displayOrder: number;
  isPublished: boolean;
  isFeatured: boolean;
  pageScopes: string[];
  createdAt: Date;
  updatedAt: Date;
  category: any;
  _count: any;
  [key: string]: any;
}
export type FaqItem = FaqItemRecord;

export interface SupportTicketRecord {
  id: string;
  reference: string;
  userId: string | null;
  name: string;
  email: string;
  phone: string | null;
  category: SupportTicketCategory;
  subject: string;
  message: string;
  reportedPropertyRef: string | null;
  consentAccepted: boolean;
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  assignedAdminId: string | null;
  resolvedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: any;
  assignedAdmin: any;
  replies: SupportTicketReplyRecord[];
  _count: any;
  [key: string]: any;
}
export type SupportTicket = SupportTicketRecord;

export interface SupportTicketReplyRecord {
  id: string;
  ticketId: string;
  authorId: string | null;
  authorName: string;
  authorRoleLabel: string;
  message: string;
  visibility: SupportReplyVisibility;
  createdAt: Date;
  ticket: any;
  author: any;
  _count: any;
  [key: string]: any;
}
export type SupportTicketReply = SupportTicketReplyRecord;

export interface CmsRedirectRecord {
  id: string;
  sourcePath: string;
  destinationPath: string;
  statusCode: number;
  isActive: boolean;
  reason: string | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy: any;
  _count: any;
  [key: string]: any;
}
export type CmsRedirect = CmsRedirectRecord;

export interface SeoGlobalConfigRecord {
  id: string;
  siteName: string;
  defaultTitleTemplate: string;
  defaultMetaDescription: string;
  canonicalDomain: string;
  defaultOgImageUrl: string;
  twitterHandle: string | null;
  organizationLegalName: string;
  organizationLogoUrl: string;
  organizationContactEmail: string;
  organizationSupportPhone: string;
  socialProfiles: any;
  allowSearchIndexing: boolean;
  noindexStagingAndDemo: boolean;
  excludeDemoPropertiesFromSitemap: boolean;
  minInventoryForLocationIndex: number;
  propertyTitleTemplate: string;
  propertyDescriptionTemplate: string;
  categoryTitleTemplate: string;
  categoryDescriptionTemplate: string;
  cityTitleTemplate: string;
  cityDescriptionTemplate: string;
  localityTitleTemplate: string;
  localityDescriptionTemplate: string;
  draftPayload: any;
  version: number;
  publishedVersion: number;
  publishedAt: Date;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: any;
  [key: string]: any;
}
export type SeoGlobalConfig = SeoGlobalConfigRecord;

export interface SeoLocationMetadataRecord {
  id: string;
  targetType: string;
  targetSlug: string;
  targetLabel: string;
  seoTitle: string | null;
  metaDescription: string | null;
  h1Heading: string | null;
  introContent: string | null;
  featuredImageUrl: string | null;
  featuredImageAlt: string | null;
  faqsJson: any;
  relatedLinksJson: any;
  isIndexable: boolean;
  status: string;
  draftPayload: any;
  version: number;
  publishedVersion: number;
  publishedAt: Date;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: any;
  [key: string]: any;
}
export type SeoLocationMetadata = SeoLocationMetadataRecord;

export interface SeoConfigRevisionRecord {
  id: string;
  scopeType: string;
  scopeKey: string;
  version: number;
  event: string;
  snapshot: any;
  changeNote: string | null;
  createdById: string | null;
  createdAt: Date;
  _count: any;
  [key: string]: any;
}
export type SeoConfigRevision = SeoConfigRevisionRecord;

export interface SystemTelemetryEventRecord {
  id: string;
  kind: string;
  routeOrOperation: string;
  method: string | null;
  statusCode: number | null;
  durationMs: number | null;
  metricName: string | null;
  metricValue: number | null;
  metricRating: string | null;
  errorCode: string | null;
  sanitizedMessage: string | null;
  metadata: any;
  createdAt: Date;
  _count: any;
  [key: string]: any;
}
export type SystemTelemetryEvent = SystemTelemetryEventRecord;


export interface TypedModelDelegate<TRecord = LooseRecord> {
  findUnique(args?: LooseRecord): Promise<TRecord | null>;
  findUniqueOrThrow(args?: LooseRecord): Promise<TRecord>;
  findFirst(args?: LooseRecord): Promise<TRecord | null>;
  findFirstOrThrow(args?: LooseRecord): Promise<TRecord>;
  findMany(args?: LooseRecord): Promise<TRecord[]>;
  count(args?: LooseRecord): Promise<number>;
  create(args: LooseRecord): Promise<TRecord>;
  createMany(args: LooseRecord): Promise<{ count: number }>;
  update(args: LooseRecord): Promise<TRecord>;
  updateMany(args: LooseRecord): Promise<{ count: number }>;
  upsert(args: LooseRecord): Promise<TRecord>;
  delete(args: LooseRecord): Promise<TRecord>;
  deleteMany(args?: LooseRecord): Promise<{ count: number }>;
  aggregate(args?: LooseRecord): Promise<LooseRecord>;
  groupBy(args: LooseRecord): Promise<LooseRecord[]>;
}

export interface PrismaClientInstance {
  $transaction<T extends readonly unknown[]>(
    ops: [...T],
    options?: LooseRecord
  ): Promise<{ [K in keyof T]: Awaited<T[K]> }>;
  $transaction<T>(
    fn: (tx: PrismaClientInstance) => Promise<T>,
    options?: LooseRecord
  ): Promise<T>;
  $queryRaw<T = any>(strings: TemplateStringsArray | LooseRecord, ...values: unknown[]): Promise<T>;
  $executeRaw(strings: TemplateStringsArray | LooseRecord, ...values: unknown[]): Promise<number>;
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
  [key: string]: any;

  user: TypedModelDelegate<UserRecord>;
  roleAssignment: TypedModelDelegate<RoleAssignmentRecord>;
  userProfile: TypedModelDelegate<UserProfileRecord>;
  ownerProfile: TypedModelDelegate<OwnerProfileRecord>;
  brokerProfile: TypedModelDelegate<BrokerProfileRecord>;
  builderProfile: TypedModelDelegate<BuilderProfileRecord>;
  businessVerification: TypedModelDelegate<BusinessVerificationRecord>;
  authenticationSession: TypedModelDelegate<AuthenticationSessionRecord>;
  authToken: TypedModelDelegate<AuthTokenRecord>;
  authRateLimitBucket: TypedModelDelegate<AuthRateLimitBucketRecord>;
  userNotificationPreference: TypedModelDelegate<UserNotificationPreferenceRecord>;
  organization: TypedModelDelegate<OrganizationRecord>;
  organizationMembership: TypedModelDelegate<OrganizationMembershipRecord>;
  organizationInvitation: TypedModelDelegate<OrganizationInvitationRecord>;
  propertyAssignment: TypedModelDelegate<PropertyAssignmentRecord>;
  enquiryAssignment: TypedModelDelegate<EnquiryAssignmentRecord>;
  location: TypedModelDelegate<LocationRecord>;
  project: TypedModelDelegate<ProjectRecord>;
  tower: TypedModelDelegate<TowerRecord>;
  unit: TypedModelDelegate<UnitRecord>;
  property: TypedModelDelegate<PropertyRecord>;
  propertyMedia: TypedModelDelegate<PropertyMediaRecord>;
  propertyModerationHistory: TypedModelDelegate<PropertyModerationHistoryRecord>;
  propertyStatusHistory: TypedModelDelegate<PropertyStatusHistoryRecord>;
  propertyPostingSettings: TypedModelDelegate<PropertyPostingSettingsRecord>;
  propertyAnalyticsDaily: TypedModelDelegate<PropertyAnalyticsDailyRecord>;
  propertyViewDeduplication: TypedModelDelegate<PropertyViewDeduplicationRecord>;
  propertyAmenity: TypedModelDelegate<PropertyAmenityRecord>;
  enquiry: TypedModelDelegate<EnquiryRecord>;
  siteVisit: TypedModelDelegate<SiteVisitRecord>;
  lead: TypedModelDelegate<LeadRecord>;
  leadActivity: TypedModelDelegate<LeadActivityRecord>;
  leadNote: TypedModelDelegate<LeadNoteRecord>;
  leadFollowUp: TypedModelDelegate<LeadFollowUpRecord>;
  contactConsentRecord: TypedModelDelegate<ContactConsentRecordRecord>;
  contactRevealLog: TypedModelDelegate<ContactRevealLogRecord>;
  notificationOutboxEvent: TypedModelDelegate<NotificationOutboxEventRecord>;
  crmPlatformSettings: TypedModelDelegate<CrmPlatformSettingsRecord>;
  savedProperty: TypedModelDelegate<SavedPropertyRecord>;
  savedSearch: TypedModelDelegate<SavedSearchRecord>;
  subscription: TypedModelDelegate<SubscriptionRecord>;
  payment: TypedModelDelegate<PaymentRecord>;
  notification: TypedModelDelegate<NotificationRecord>;
  notificationTemplate: TypedModelDelegate<NotificationTemplateRecord>;
  notificationTemplateRevision: TypedModelDelegate<NotificationTemplateRevisionRecord>;
  scheduledReminder: TypedModelDelegate<ScheduledReminderRecord>;
  savedSearchAlertMatch: TypedModelDelegate<SavedSearchAlertMatchRecord>;
  notificationPlatformSettings: TypedModelDelegate<NotificationPlatformSettingsRecord>;
  auditLog: TypedModelDelegate<AuditLogRecord>;
  cmsPage: TypedModelDelegate<CmsPageRecord>;
  cmsSection: TypedModelDelegate<CmsSectionRecord>;
  cmsRevision: TypedModelDelegate<CmsRevisionRecord>;
  cmsSiteSettings: TypedModelDelegate<CmsSiteSettingsRecord>;
  cmsNavigationMenu: TypedModelDelegate<CmsNavigationMenuRecord>;
  cmsAsset: TypedModelDelegate<CmsAssetRecord>;
  mediaFolder: TypedModelDelegate<MediaFolderRecord>;
  mediaTag: TypedModelDelegate<MediaTagRecord>;
  mediaAssetTag: TypedModelDelegate<MediaAssetTagRecord>;
  mediaReference: TypedModelDelegate<MediaReferenceRecord>;
  mediaPlatformSettings: TypedModelDelegate<MediaPlatformSettingsRecord>;
  brandingConfiguration: TypedModelDelegate<BrandingConfigurationRecord>;
  listingPurpose: TypedModelDelegate<ListingPurposeRecord>;
  propertyCategoryDefinition: TypedModelDelegate<PropertyCategoryDefinitionRecord>;
  propertyCategoryPurpose: TypedModelDelegate<PropertyCategoryPurposeRecord>;
  propertyTypeDefinition: TypedModelDelegate<PropertyTypeDefinitionRecord>;
  propertyTypeCategoryContext: TypedModelDelegate<PropertyTypeCategoryContextRecord>;
  propertyTypePurpose: TypedModelDelegate<PropertyTypePurposeRecord>;
  propertyFieldDefinition: TypedModelDelegate<PropertyFieldDefinitionRecord>;
  propertyFieldOption: TypedModelDelegate<PropertyFieldOptionRecord>;
  propertyTypeField: TypedModelDelegate<PropertyTypeFieldRecord>;
  country: TypedModelDelegate<CountryRecord>;
  state: TypedModelDelegate<StateRecord>;
  district: TypedModelDelegate<DistrictRecord>;
  city: TypedModelDelegate<CityRecord>;
  locality: TypedModelDelegate<LocalityRecord>;
  subLocality: TypedModelDelegate<SubLocalityRecord>;
  searchRegion: TypedModelDelegate<SearchRegionRecord>;
  searchRegionCity: TypedModelDelegate<SearchRegionCityRecord>;
  locationAlias: TypedModelDelegate<LocationAliasRecord>;
  locationImportRun: TypedModelDelegate<LocationImportRunRecord>;
  searchFilterConfiguration: TypedModelDelegate<SearchFilterConfigurationRecord>;
  searchConfigRevision: TypedModelDelegate<SearchConfigRevisionRecord>;
  searchPreset: TypedModelDelegate<SearchPresetRecord>;
  contentCategory: TypedModelDelegate<ContentCategoryRecord>;
  contentTag: TypedModelDelegate<ContentTagRecord>;
  editorialArticle: TypedModelDelegate<EditorialArticleRecord>;
  editorialArticleTag: TypedModelDelegate<EditorialArticleTagRecord>;
  editorialRevision: TypedModelDelegate<EditorialRevisionRecord>;
  faqCategory: TypedModelDelegate<FaqCategoryRecord>;
  faqItem: TypedModelDelegate<FaqItemRecord>;
  supportTicket: TypedModelDelegate<SupportTicketRecord>;
  supportTicketReply: TypedModelDelegate<SupportTicketReplyRecord>;
  cmsRedirect: TypedModelDelegate<CmsRedirectRecord>;
  seoGlobalConfig: TypedModelDelegate<SeoGlobalConfigRecord>;
  seoLocationMetadata: TypedModelDelegate<SeoLocationMetadataRecord>;
  seoConfigRevision: TypedModelDelegate<SeoConfigRevisionRecord>;
  systemTelemetryEvent: TypedModelDelegate<SystemTelemetryEventRecord>;
}

export type PrismaClient = PrismaClientInstance;

const _DecimalRef = Decimal;
const _KnownErrRef = PrismaClientKnownRequestError;
const _ValErrRef = PrismaClientValidationError;
const _InitErrRef = PrismaClientInitializationError;

export namespace Prisma {
  export const Decimal = _DecimalRef;
  export type Decimal = InstanceType<typeof _DecimalRef>;
  export const PrismaClientKnownRequestError = _KnownErrRef;
  export type PrismaClientKnownRequestError = InstanceType<typeof _KnownErrRef>;
  export const PrismaClientValidationError = _ValErrRef;
  export type PrismaClientValidationError = InstanceType<typeof _ValErrRef>;
  export const PrismaClientInitializationError = _InitErrRef;
  export type PrismaClientInitializationError = InstanceType<typeof _InitErrRef>;

  export const DbNull = null;
  export const JsonNull = null;
  export const AnyNull = null;

  export function sql(strings: TemplateStringsArray, ...values: unknown[]) {
    return { strings, values };
  }

  export const TransactionIsolationLevel = {
    ReadUncommitted: "ReadUncommitted",
    ReadCommitted: "ReadCommitted",
    RepeatableRead: "RepeatableRead",
    Serializable: "Serializable",
  } as const;
  export type TransactionIsolationLevel =
    (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel];

  export const SortOrder = {
    asc: "asc",
    desc: "desc",
  } as const;
  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

  export const QueryMode = {
    default: "default",
    insensitive: "insensitive",
  } as const;
  export type QueryMode = (typeof QueryMode)[keyof typeof QueryMode];

  export type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
  export type JsonObject = { [Key in string]?: JsonValue };
  export type JsonArray = JsonValue[];
  export type InputJsonValue = any;
  export type InputJsonObject = Record<string, any>;
  export type InputJsonArray = any[];
  export type TransactionClient = PrismaClientInstance;
  export type DateTimeFilter = LooseRecord;
  export type DateTimeNullableFilter = LooseRecord;
  export type DecimalFilter = LooseRecord;
  export type DecimalNullableFilter = LooseRecord;
  export type IntFilter = LooseRecord;
  export type IntNullableFilter = LooseRecord;
  export type StringFilter = LooseRecord;
  export type StringNullableFilter = LooseRecord;
  export type BoolFilter = LooseRecord;

  export type UserWhereInput = LooseRecord;
  export type UserWhereUniqueInput = LooseRecord;
  export type UserOrderByWithRelationInput = LooseRecord;
  export type UserSelect = LooseRecord;
  export type UserInclude = LooseRecord;
  export type UserCreateInput = LooseRecord;
  export type UserUncheckedCreateInput = LooseRecord;
  export type UserUpdateInput = LooseRecord;
  export type UserUncheckedUpdateInput = LooseRecord;
  export type UserGetPayload<T = LooseRecord> = UserRecord & { _type?: T };
  export type RoleAssignmentWhereInput = LooseRecord;
  export type RoleAssignmentWhereUniqueInput = LooseRecord;
  export type RoleAssignmentOrderByWithRelationInput = LooseRecord;
  export type RoleAssignmentSelect = LooseRecord;
  export type RoleAssignmentInclude = LooseRecord;
  export type RoleAssignmentCreateInput = LooseRecord;
  export type RoleAssignmentUncheckedCreateInput = LooseRecord;
  export type RoleAssignmentUpdateInput = LooseRecord;
  export type RoleAssignmentUncheckedUpdateInput = LooseRecord;
  export type RoleAssignmentGetPayload<T = LooseRecord> = RoleAssignmentRecord & { _type?: T };
  export type UserProfileWhereInput = LooseRecord;
  export type UserProfileWhereUniqueInput = LooseRecord;
  export type UserProfileOrderByWithRelationInput = LooseRecord;
  export type UserProfileSelect = LooseRecord;
  export type UserProfileInclude = LooseRecord;
  export type UserProfileCreateInput = LooseRecord;
  export type UserProfileUncheckedCreateInput = LooseRecord;
  export type UserProfileUpdateInput = LooseRecord;
  export type UserProfileUncheckedUpdateInput = LooseRecord;
  export type UserProfileGetPayload<T = LooseRecord> = UserProfileRecord & { _type?: T };
  export type OwnerProfileWhereInput = LooseRecord;
  export type OwnerProfileWhereUniqueInput = LooseRecord;
  export type OwnerProfileOrderByWithRelationInput = LooseRecord;
  export type OwnerProfileSelect = LooseRecord;
  export type OwnerProfileInclude = LooseRecord;
  export type OwnerProfileCreateInput = LooseRecord;
  export type OwnerProfileUncheckedCreateInput = LooseRecord;
  export type OwnerProfileUpdateInput = LooseRecord;
  export type OwnerProfileUncheckedUpdateInput = LooseRecord;
  export type OwnerProfileGetPayload<T = LooseRecord> = OwnerProfileRecord & { _type?: T };
  export type BrokerProfileWhereInput = LooseRecord;
  export type BrokerProfileWhereUniqueInput = LooseRecord;
  export type BrokerProfileOrderByWithRelationInput = LooseRecord;
  export type BrokerProfileSelect = LooseRecord;
  export type BrokerProfileInclude = LooseRecord;
  export type BrokerProfileCreateInput = LooseRecord;
  export type BrokerProfileUncheckedCreateInput = LooseRecord;
  export type BrokerProfileUpdateInput = LooseRecord;
  export type BrokerProfileUncheckedUpdateInput = LooseRecord;
  export type BrokerProfileGetPayload<T = LooseRecord> = BrokerProfileRecord & { _type?: T };
  export type BuilderProfileWhereInput = LooseRecord;
  export type BuilderProfileWhereUniqueInput = LooseRecord;
  export type BuilderProfileOrderByWithRelationInput = LooseRecord;
  export type BuilderProfileSelect = LooseRecord;
  export type BuilderProfileInclude = LooseRecord;
  export type BuilderProfileCreateInput = LooseRecord;
  export type BuilderProfileUncheckedCreateInput = LooseRecord;
  export type BuilderProfileUpdateInput = LooseRecord;
  export type BuilderProfileUncheckedUpdateInput = LooseRecord;
  export type BuilderProfileGetPayload<T = LooseRecord> = BuilderProfileRecord & { _type?: T };
  export type BusinessVerificationWhereInput = LooseRecord;
  export type BusinessVerificationWhereUniqueInput = LooseRecord;
  export type BusinessVerificationOrderByWithRelationInput = LooseRecord;
  export type BusinessVerificationSelect = LooseRecord;
  export type BusinessVerificationInclude = LooseRecord;
  export type BusinessVerificationCreateInput = LooseRecord;
  export type BusinessVerificationUncheckedCreateInput = LooseRecord;
  export type BusinessVerificationUpdateInput = LooseRecord;
  export type BusinessVerificationUncheckedUpdateInput = LooseRecord;
  export type BusinessVerificationGetPayload<T = LooseRecord> = BusinessVerificationRecord & { _type?: T };
  export type AuthenticationSessionWhereInput = LooseRecord;
  export type AuthenticationSessionWhereUniqueInput = LooseRecord;
  export type AuthenticationSessionOrderByWithRelationInput = LooseRecord;
  export type AuthenticationSessionSelect = LooseRecord;
  export type AuthenticationSessionInclude = LooseRecord;
  export type AuthenticationSessionCreateInput = LooseRecord;
  export type AuthenticationSessionUncheckedCreateInput = LooseRecord;
  export type AuthenticationSessionUpdateInput = LooseRecord;
  export type AuthenticationSessionUncheckedUpdateInput = LooseRecord;
  export type AuthenticationSessionGetPayload<T = LooseRecord> = AuthenticationSessionRecord & { _type?: T };
  export type AuthTokenWhereInput = LooseRecord;
  export type AuthTokenWhereUniqueInput = LooseRecord;
  export type AuthTokenOrderByWithRelationInput = LooseRecord;
  export type AuthTokenSelect = LooseRecord;
  export type AuthTokenInclude = LooseRecord;
  export type AuthTokenCreateInput = LooseRecord;
  export type AuthTokenUncheckedCreateInput = LooseRecord;
  export type AuthTokenUpdateInput = LooseRecord;
  export type AuthTokenUncheckedUpdateInput = LooseRecord;
  export type AuthTokenGetPayload<T = LooseRecord> = AuthTokenRecord & { _type?: T };
  export type AuthRateLimitBucketWhereInput = LooseRecord;
  export type AuthRateLimitBucketWhereUniqueInput = LooseRecord;
  export type AuthRateLimitBucketOrderByWithRelationInput = LooseRecord;
  export type AuthRateLimitBucketSelect = LooseRecord;
  export type AuthRateLimitBucketInclude = LooseRecord;
  export type AuthRateLimitBucketCreateInput = LooseRecord;
  export type AuthRateLimitBucketUncheckedCreateInput = LooseRecord;
  export type AuthRateLimitBucketUpdateInput = LooseRecord;
  export type AuthRateLimitBucketUncheckedUpdateInput = LooseRecord;
  export type AuthRateLimitBucketGetPayload<T = LooseRecord> = AuthRateLimitBucketRecord & { _type?: T };
  export type UserNotificationPreferenceWhereInput = LooseRecord;
  export type UserNotificationPreferenceWhereUniqueInput = LooseRecord;
  export type UserNotificationPreferenceOrderByWithRelationInput = LooseRecord;
  export type UserNotificationPreferenceSelect = LooseRecord;
  export type UserNotificationPreferenceInclude = LooseRecord;
  export type UserNotificationPreferenceCreateInput = LooseRecord;
  export type UserNotificationPreferenceUncheckedCreateInput = LooseRecord;
  export type UserNotificationPreferenceUpdateInput = LooseRecord;
  export type UserNotificationPreferenceUncheckedUpdateInput = LooseRecord;
  export type UserNotificationPreferenceGetPayload<T = LooseRecord> = UserNotificationPreferenceRecord & { _type?: T };
  export type OrganizationWhereInput = LooseRecord;
  export type OrganizationWhereUniqueInput = LooseRecord;
  export type OrganizationOrderByWithRelationInput = LooseRecord;
  export type OrganizationSelect = LooseRecord;
  export type OrganizationInclude = LooseRecord;
  export type OrganizationCreateInput = LooseRecord;
  export type OrganizationUncheckedCreateInput = LooseRecord;
  export type OrganizationUpdateInput = LooseRecord;
  export type OrganizationUncheckedUpdateInput = LooseRecord;
  export type OrganizationGetPayload<T = LooseRecord> = OrganizationRecord & { _type?: T };
  export type OrganizationMembershipWhereInput = LooseRecord;
  export type OrganizationMembershipWhereUniqueInput = LooseRecord;
  export type OrganizationMembershipOrderByWithRelationInput = LooseRecord;
  export type OrganizationMembershipSelect = LooseRecord;
  export type OrganizationMembershipInclude = LooseRecord;
  export type OrganizationMembershipCreateInput = LooseRecord;
  export type OrganizationMembershipUncheckedCreateInput = LooseRecord;
  export type OrganizationMembershipUpdateInput = LooseRecord;
  export type OrganizationMembershipUncheckedUpdateInput = LooseRecord;
  export type OrganizationMembershipGetPayload<T = LooseRecord> = OrganizationMembershipRecord & { _type?: T };
  export type OrganizationInvitationWhereInput = LooseRecord;
  export type OrganizationInvitationWhereUniqueInput = LooseRecord;
  export type OrganizationInvitationOrderByWithRelationInput = LooseRecord;
  export type OrganizationInvitationSelect = LooseRecord;
  export type OrganizationInvitationInclude = LooseRecord;
  export type OrganizationInvitationCreateInput = LooseRecord;
  export type OrganizationInvitationUncheckedCreateInput = LooseRecord;
  export type OrganizationInvitationUpdateInput = LooseRecord;
  export type OrganizationInvitationUncheckedUpdateInput = LooseRecord;
  export type OrganizationInvitationGetPayload<T = LooseRecord> = OrganizationInvitationRecord & { _type?: T };
  export type PropertyAssignmentWhereInput = LooseRecord;
  export type PropertyAssignmentWhereUniqueInput = LooseRecord;
  export type PropertyAssignmentOrderByWithRelationInput = LooseRecord;
  export type PropertyAssignmentSelect = LooseRecord;
  export type PropertyAssignmentInclude = LooseRecord;
  export type PropertyAssignmentCreateInput = LooseRecord;
  export type PropertyAssignmentUncheckedCreateInput = LooseRecord;
  export type PropertyAssignmentUpdateInput = LooseRecord;
  export type PropertyAssignmentUncheckedUpdateInput = LooseRecord;
  export type PropertyAssignmentGetPayload<T = LooseRecord> = PropertyAssignmentRecord & { _type?: T };
  export type EnquiryAssignmentWhereInput = LooseRecord;
  export type EnquiryAssignmentWhereUniqueInput = LooseRecord;
  export type EnquiryAssignmentOrderByWithRelationInput = LooseRecord;
  export type EnquiryAssignmentSelect = LooseRecord;
  export type EnquiryAssignmentInclude = LooseRecord;
  export type EnquiryAssignmentCreateInput = LooseRecord;
  export type EnquiryAssignmentUncheckedCreateInput = LooseRecord;
  export type EnquiryAssignmentUpdateInput = LooseRecord;
  export type EnquiryAssignmentUncheckedUpdateInput = LooseRecord;
  export type EnquiryAssignmentGetPayload<T = LooseRecord> = EnquiryAssignmentRecord & { _type?: T };
  export type LocationWhereInput = LooseRecord;
  export type LocationWhereUniqueInput = LooseRecord;
  export type LocationOrderByWithRelationInput = LooseRecord;
  export type LocationSelect = LooseRecord;
  export type LocationInclude = LooseRecord;
  export type LocationCreateInput = LooseRecord;
  export type LocationUncheckedCreateInput = LooseRecord;
  export type LocationUpdateInput = LooseRecord;
  export type LocationUncheckedUpdateInput = LooseRecord;
  export type LocationGetPayload<T = LooseRecord> = LocationRecord & { _type?: T };
  export type ProjectWhereInput = LooseRecord;
  export type ProjectWhereUniqueInput = LooseRecord;
  export type ProjectOrderByWithRelationInput = LooseRecord;
  export type ProjectSelect = LooseRecord;
  export type ProjectInclude = LooseRecord;
  export type ProjectCreateInput = LooseRecord;
  export type ProjectUncheckedCreateInput = LooseRecord;
  export type ProjectUpdateInput = LooseRecord;
  export type ProjectUncheckedUpdateInput = LooseRecord;
  export type ProjectGetPayload<T = LooseRecord> = ProjectRecord & { _type?: T };
  export type TowerWhereInput = LooseRecord;
  export type TowerWhereUniqueInput = LooseRecord;
  export type TowerOrderByWithRelationInput = LooseRecord;
  export type TowerSelect = LooseRecord;
  export type TowerInclude = LooseRecord;
  export type TowerCreateInput = LooseRecord;
  export type TowerUncheckedCreateInput = LooseRecord;
  export type TowerUpdateInput = LooseRecord;
  export type TowerUncheckedUpdateInput = LooseRecord;
  export type TowerGetPayload<T = LooseRecord> = TowerRecord & { _type?: T };
  export type UnitWhereInput = LooseRecord;
  export type UnitWhereUniqueInput = LooseRecord;
  export type UnitOrderByWithRelationInput = LooseRecord;
  export type UnitSelect = LooseRecord;
  export type UnitInclude = LooseRecord;
  export type UnitCreateInput = LooseRecord;
  export type UnitUncheckedCreateInput = LooseRecord;
  export type UnitUpdateInput = LooseRecord;
  export type UnitUncheckedUpdateInput = LooseRecord;
  export type UnitGetPayload<T = LooseRecord> = UnitRecord & { _type?: T };
  export type PropertyWhereInput = LooseRecord;
  export type PropertyWhereUniqueInput = LooseRecord;
  export type PropertyOrderByWithRelationInput = LooseRecord;
  export type PropertySelect = LooseRecord;
  export type PropertyInclude = LooseRecord;
  export type PropertyCreateInput = LooseRecord;
  export type PropertyUncheckedCreateInput = LooseRecord;
  export type PropertyUpdateInput = LooseRecord;
  export type PropertyUncheckedUpdateInput = LooseRecord;
  export type PropertyGetPayload<T = LooseRecord> = {
    media: any[];
    amenities: any[];
    [key: string]: any;
    _type?: T;
  };
  export type PropertyMediaWhereInput = LooseRecord;
  export type PropertyMediaWhereUniqueInput = LooseRecord;
  export type PropertyMediaOrderByWithRelationInput = LooseRecord;
  export type PropertyMediaSelect = LooseRecord;
  export type PropertyMediaInclude = LooseRecord;
  export type PropertyMediaCreateInput = LooseRecord;
  export type PropertyMediaUncheckedCreateInput = LooseRecord;
  export type PropertyMediaUpdateInput = LooseRecord;
  export type PropertyMediaUncheckedUpdateInput = LooseRecord;
  export type PropertyMediaGetPayload<T = LooseRecord> = PropertyMediaRecord & { _type?: T };
  export type PropertyModerationHistoryWhereInput = LooseRecord;
  export type PropertyModerationHistoryWhereUniqueInput = LooseRecord;
  export type PropertyModerationHistoryOrderByWithRelationInput = LooseRecord;
  export type PropertyModerationHistorySelect = LooseRecord;
  export type PropertyModerationHistoryInclude = LooseRecord;
  export type PropertyModerationHistoryCreateInput = LooseRecord;
  export type PropertyModerationHistoryUncheckedCreateInput = LooseRecord;
  export type PropertyModerationHistoryUpdateInput = LooseRecord;
  export type PropertyModerationHistoryUncheckedUpdateInput = LooseRecord;
  export type PropertyModerationHistoryGetPayload<T = LooseRecord> = PropertyModerationHistoryRecord & { _type?: T };
  export type PropertyStatusHistoryWhereInput = LooseRecord;
  export type PropertyStatusHistoryWhereUniqueInput = LooseRecord;
  export type PropertyStatusHistoryOrderByWithRelationInput = LooseRecord;
  export type PropertyStatusHistorySelect = LooseRecord;
  export type PropertyStatusHistoryInclude = LooseRecord;
  export type PropertyStatusHistoryCreateInput = LooseRecord;
  export type PropertyStatusHistoryUncheckedCreateInput = LooseRecord;
  export type PropertyStatusHistoryUpdateInput = LooseRecord;
  export type PropertyStatusHistoryUncheckedUpdateInput = LooseRecord;
  export type PropertyStatusHistoryGetPayload<T = LooseRecord> = PropertyStatusHistoryRecord & { _type?: T };
  export type PropertyPostingSettingsWhereInput = LooseRecord;
  export type PropertyPostingSettingsWhereUniqueInput = LooseRecord;
  export type PropertyPostingSettingsOrderByWithRelationInput = LooseRecord;
  export type PropertyPostingSettingsSelect = LooseRecord;
  export type PropertyPostingSettingsInclude = LooseRecord;
  export type PropertyPostingSettingsCreateInput = LooseRecord;
  export type PropertyPostingSettingsUncheckedCreateInput = LooseRecord;
  export type PropertyPostingSettingsUpdateInput = LooseRecord;
  export type PropertyPostingSettingsUncheckedUpdateInput = LooseRecord;
  export type PropertyPostingSettingsGetPayload<T = LooseRecord> = PropertyPostingSettingsRecord & { _type?: T };
  export type PropertyAnalyticsDailyWhereInput = LooseRecord;
  export type PropertyAnalyticsDailyWhereUniqueInput = LooseRecord;
  export type PropertyAnalyticsDailyOrderByWithRelationInput = LooseRecord;
  export type PropertyAnalyticsDailySelect = LooseRecord;
  export type PropertyAnalyticsDailyInclude = LooseRecord;
  export type PropertyAnalyticsDailyCreateInput = LooseRecord;
  export type PropertyAnalyticsDailyUncheckedCreateInput = LooseRecord;
  export type PropertyAnalyticsDailyUpdateInput = LooseRecord;
  export type PropertyAnalyticsDailyUncheckedUpdateInput = LooseRecord;
  export type PropertyAnalyticsDailyGetPayload<T = LooseRecord> = PropertyAnalyticsDailyRecord & { _type?: T };
  export type PropertyViewDeduplicationWhereInput = LooseRecord;
  export type PropertyViewDeduplicationWhereUniqueInput = LooseRecord;
  export type PropertyViewDeduplicationOrderByWithRelationInput = LooseRecord;
  export type PropertyViewDeduplicationSelect = LooseRecord;
  export type PropertyViewDeduplicationInclude = LooseRecord;
  export type PropertyViewDeduplicationCreateInput = LooseRecord;
  export type PropertyViewDeduplicationUncheckedCreateInput = LooseRecord;
  export type PropertyViewDeduplicationUpdateInput = LooseRecord;
  export type PropertyViewDeduplicationUncheckedUpdateInput = LooseRecord;
  export type PropertyViewDeduplicationGetPayload<T = LooseRecord> = PropertyViewDeduplicationRecord & { _type?: T };
  export type PropertyAmenityWhereInput = LooseRecord;
  export type PropertyAmenityWhereUniqueInput = LooseRecord;
  export type PropertyAmenityOrderByWithRelationInput = LooseRecord;
  export type PropertyAmenitySelect = LooseRecord;
  export type PropertyAmenityInclude = LooseRecord;
  export type PropertyAmenityCreateInput = LooseRecord;
  export type PropertyAmenityUncheckedCreateInput = LooseRecord;
  export type PropertyAmenityUpdateInput = LooseRecord;
  export type PropertyAmenityUncheckedUpdateInput = LooseRecord;
  export type PropertyAmenityGetPayload<T = LooseRecord> = PropertyAmenityRecord & { _type?: T };
  export type EnquiryWhereInput = LooseRecord;
  export type EnquiryWhereUniqueInput = LooseRecord;
  export type EnquiryOrderByWithRelationInput = LooseRecord;
  export type EnquirySelect = LooseRecord;
  export type EnquiryInclude = LooseRecord;
  export type EnquiryCreateInput = LooseRecord;
  export type EnquiryUncheckedCreateInput = LooseRecord;
  export type EnquiryUpdateInput = LooseRecord;
  export type EnquiryUncheckedUpdateInput = LooseRecord;
  export type EnquiryGetPayload<T = LooseRecord> = EnquiryRecord & { _type?: T };
  export type SiteVisitWhereInput = LooseRecord;
  export type SiteVisitWhereUniqueInput = LooseRecord;
  export type SiteVisitOrderByWithRelationInput = LooseRecord;
  export type SiteVisitSelect = LooseRecord;
  export type SiteVisitInclude = LooseRecord;
  export type SiteVisitCreateInput = LooseRecord;
  export type SiteVisitUncheckedCreateInput = LooseRecord;
  export type SiteVisitUpdateInput = LooseRecord;
  export type SiteVisitUncheckedUpdateInput = LooseRecord;
  export type SiteVisitGetPayload<T = LooseRecord> = SiteVisitRecord & { _type?: T };
  export type LeadWhereInput = LooseRecord;
  export type LeadWhereUniqueInput = LooseRecord;
  export type LeadOrderByWithRelationInput = LooseRecord;
  export type LeadSelect = LooseRecord;
  export type LeadInclude = LooseRecord;
  export type LeadCreateInput = LooseRecord;
  export type LeadUncheckedCreateInput = LooseRecord;
  export type LeadUpdateInput = LooseRecord;
  export type LeadUncheckedUpdateInput = LooseRecord;
  export type LeadGetPayload<T = LooseRecord> = LeadRecord & { _type?: T };
  export type LeadActivityWhereInput = LooseRecord;
  export type LeadActivityWhereUniqueInput = LooseRecord;
  export type LeadActivityOrderByWithRelationInput = LooseRecord;
  export type LeadActivitySelect = LooseRecord;
  export type LeadActivityInclude = LooseRecord;
  export type LeadActivityCreateInput = LooseRecord;
  export type LeadActivityUncheckedCreateInput = LooseRecord;
  export type LeadActivityUpdateInput = LooseRecord;
  export type LeadActivityUncheckedUpdateInput = LooseRecord;
  export type LeadActivityGetPayload<T = LooseRecord> = LeadActivityRecord & { _type?: T };
  export type LeadNoteWhereInput = LooseRecord;
  export type LeadNoteWhereUniqueInput = LooseRecord;
  export type LeadNoteOrderByWithRelationInput = LooseRecord;
  export type LeadNoteSelect = LooseRecord;
  export type LeadNoteInclude = LooseRecord;
  export type LeadNoteCreateInput = LooseRecord;
  export type LeadNoteUncheckedCreateInput = LooseRecord;
  export type LeadNoteUpdateInput = LooseRecord;
  export type LeadNoteUncheckedUpdateInput = LooseRecord;
  export type LeadNoteGetPayload<T = LooseRecord> = LeadNoteRecord & { _type?: T };
  export type LeadFollowUpWhereInput = LooseRecord;
  export type LeadFollowUpWhereUniqueInput = LooseRecord;
  export type LeadFollowUpOrderByWithRelationInput = LooseRecord;
  export type LeadFollowUpSelect = LooseRecord;
  export type LeadFollowUpInclude = LooseRecord;
  export type LeadFollowUpCreateInput = LooseRecord;
  export type LeadFollowUpUncheckedCreateInput = LooseRecord;
  export type LeadFollowUpUpdateInput = LooseRecord;
  export type LeadFollowUpUncheckedUpdateInput = LooseRecord;
  export type LeadFollowUpGetPayload<T = LooseRecord> = LeadFollowUpRecord & { _type?: T };
  export type ContactConsentRecordWhereInput = LooseRecord;
  export type ContactConsentRecordWhereUniqueInput = LooseRecord;
  export type ContactConsentRecordOrderByWithRelationInput = LooseRecord;
  export type ContactConsentRecordSelect = LooseRecord;
  export type ContactConsentRecordInclude = LooseRecord;
  export type ContactConsentRecordCreateInput = LooseRecord;
  export type ContactConsentRecordUncheckedCreateInput = LooseRecord;
  export type ContactConsentRecordUpdateInput = LooseRecord;
  export type ContactConsentRecordUncheckedUpdateInput = LooseRecord;
  export type ContactConsentRecordGetPayload<T = LooseRecord> = ContactConsentRecordRecord & { _type?: T };
  export type ContactRevealLogWhereInput = LooseRecord;
  export type ContactRevealLogWhereUniqueInput = LooseRecord;
  export type ContactRevealLogOrderByWithRelationInput = LooseRecord;
  export type ContactRevealLogSelect = LooseRecord;
  export type ContactRevealLogInclude = LooseRecord;
  export type ContactRevealLogCreateInput = LooseRecord;
  export type ContactRevealLogUncheckedCreateInput = LooseRecord;
  export type ContactRevealLogUpdateInput = LooseRecord;
  export type ContactRevealLogUncheckedUpdateInput = LooseRecord;
  export type ContactRevealLogGetPayload<T = LooseRecord> = ContactRevealLogRecord & { _type?: T };
  export type NotificationOutboxEventWhereInput = LooseRecord;
  export type NotificationOutboxEventWhereUniqueInput = LooseRecord;
  export type NotificationOutboxEventOrderByWithRelationInput = LooseRecord;
  export type NotificationOutboxEventSelect = LooseRecord;
  export type NotificationOutboxEventInclude = LooseRecord;
  export type NotificationOutboxEventCreateInput = LooseRecord;
  export type NotificationOutboxEventUncheckedCreateInput = LooseRecord;
  export type NotificationOutboxEventUpdateInput = LooseRecord;
  export type NotificationOutboxEventUncheckedUpdateInput = LooseRecord;
  export type NotificationOutboxEventGetPayload<T = LooseRecord> = NotificationOutboxEventRecord & { _type?: T };
  export type CrmPlatformSettingsWhereInput = LooseRecord;
  export type CrmPlatformSettingsWhereUniqueInput = LooseRecord;
  export type CrmPlatformSettingsOrderByWithRelationInput = LooseRecord;
  export type CrmPlatformSettingsSelect = LooseRecord;
  export type CrmPlatformSettingsInclude = LooseRecord;
  export type CrmPlatformSettingsCreateInput = LooseRecord;
  export type CrmPlatformSettingsUncheckedCreateInput = LooseRecord;
  export type CrmPlatformSettingsUpdateInput = LooseRecord;
  export type CrmPlatformSettingsUncheckedUpdateInput = LooseRecord;
  export type CrmPlatformSettingsGetPayload<T = LooseRecord> = CrmPlatformSettingsRecord & { _type?: T };
  export type SavedPropertyWhereInput = LooseRecord;
  export type SavedPropertyWhereUniqueInput = LooseRecord;
  export type SavedPropertyOrderByWithRelationInput = LooseRecord;
  export type SavedPropertySelect = LooseRecord;
  export type SavedPropertyInclude = LooseRecord;
  export type SavedPropertyCreateInput = LooseRecord;
  export type SavedPropertyUncheckedCreateInput = LooseRecord;
  export type SavedPropertyUpdateInput = LooseRecord;
  export type SavedPropertyUncheckedUpdateInput = LooseRecord;
  export type SavedPropertyGetPayload<T = LooseRecord> = SavedPropertyRecord & { _type?: T };
  export type SavedSearchWhereInput = LooseRecord;
  export type SavedSearchWhereUniqueInput = LooseRecord;
  export type SavedSearchOrderByWithRelationInput = LooseRecord;
  export type SavedSearchSelect = LooseRecord;
  export type SavedSearchInclude = LooseRecord;
  export type SavedSearchCreateInput = LooseRecord;
  export type SavedSearchUncheckedCreateInput = LooseRecord;
  export type SavedSearchUpdateInput = LooseRecord;
  export type SavedSearchUncheckedUpdateInput = LooseRecord;
  export type SavedSearchGetPayload<T = LooseRecord> = SavedSearchRecord & { _type?: T };
  export type SubscriptionWhereInput = LooseRecord;
  export type SubscriptionWhereUniqueInput = LooseRecord;
  export type SubscriptionOrderByWithRelationInput = LooseRecord;
  export type SubscriptionSelect = LooseRecord;
  export type SubscriptionInclude = LooseRecord;
  export type SubscriptionCreateInput = LooseRecord;
  export type SubscriptionUncheckedCreateInput = LooseRecord;
  export type SubscriptionUpdateInput = LooseRecord;
  export type SubscriptionUncheckedUpdateInput = LooseRecord;
  export type SubscriptionGetPayload<T = LooseRecord> = SubscriptionRecord & { _type?: T };
  export type PaymentWhereInput = LooseRecord;
  export type PaymentWhereUniqueInput = LooseRecord;
  export type PaymentOrderByWithRelationInput = LooseRecord;
  export type PaymentSelect = LooseRecord;
  export type PaymentInclude = LooseRecord;
  export type PaymentCreateInput = LooseRecord;
  export type PaymentUncheckedCreateInput = LooseRecord;
  export type PaymentUpdateInput = LooseRecord;
  export type PaymentUncheckedUpdateInput = LooseRecord;
  export type PaymentGetPayload<T = LooseRecord> = PaymentRecord & { _type?: T };
  export type NotificationWhereInput = LooseRecord;
  export type NotificationWhereUniqueInput = LooseRecord;
  export type NotificationOrderByWithRelationInput = LooseRecord;
  export type NotificationSelect = LooseRecord;
  export type NotificationInclude = LooseRecord;
  export type NotificationCreateInput = LooseRecord;
  export type NotificationUncheckedCreateInput = LooseRecord;
  export type NotificationUpdateInput = LooseRecord;
  export type NotificationUncheckedUpdateInput = LooseRecord;
  export type NotificationGetPayload<T = LooseRecord> = NotificationRecord & { _type?: T };
  export type NotificationTemplateWhereInput = LooseRecord;
  export type NotificationTemplateWhereUniqueInput = LooseRecord;
  export type NotificationTemplateOrderByWithRelationInput = LooseRecord;
  export type NotificationTemplateSelect = LooseRecord;
  export type NotificationTemplateInclude = LooseRecord;
  export type NotificationTemplateCreateInput = LooseRecord;
  export type NotificationTemplateUncheckedCreateInput = LooseRecord;
  export type NotificationTemplateUpdateInput = LooseRecord;
  export type NotificationTemplateUncheckedUpdateInput = LooseRecord;
  export type NotificationTemplateGetPayload<T = LooseRecord> = NotificationTemplateRecord & { _type?: T };
  export type NotificationTemplateRevisionWhereInput = LooseRecord;
  export type NotificationTemplateRevisionWhereUniqueInput = LooseRecord;
  export type NotificationTemplateRevisionOrderByWithRelationInput = LooseRecord;
  export type NotificationTemplateRevisionSelect = LooseRecord;
  export type NotificationTemplateRevisionInclude = LooseRecord;
  export type NotificationTemplateRevisionCreateInput = LooseRecord;
  export type NotificationTemplateRevisionUncheckedCreateInput = LooseRecord;
  export type NotificationTemplateRevisionUpdateInput = LooseRecord;
  export type NotificationTemplateRevisionUncheckedUpdateInput = LooseRecord;
  export type NotificationTemplateRevisionGetPayload<T = LooseRecord> = NotificationTemplateRevisionRecord & { _type?: T };
  export type ScheduledReminderWhereInput = LooseRecord;
  export type ScheduledReminderWhereUniqueInput = LooseRecord;
  export type ScheduledReminderOrderByWithRelationInput = LooseRecord;
  export type ScheduledReminderSelect = LooseRecord;
  export type ScheduledReminderInclude = LooseRecord;
  export type ScheduledReminderCreateInput = LooseRecord;
  export type ScheduledReminderUncheckedCreateInput = LooseRecord;
  export type ScheduledReminderUpdateInput = LooseRecord;
  export type ScheduledReminderUncheckedUpdateInput = LooseRecord;
  export type ScheduledReminderGetPayload<T = LooseRecord> = ScheduledReminderRecord & { _type?: T };
  export type SavedSearchAlertMatchWhereInput = LooseRecord;
  export type SavedSearchAlertMatchWhereUniqueInput = LooseRecord;
  export type SavedSearchAlertMatchOrderByWithRelationInput = LooseRecord;
  export type SavedSearchAlertMatchSelect = LooseRecord;
  export type SavedSearchAlertMatchInclude = LooseRecord;
  export type SavedSearchAlertMatchCreateInput = LooseRecord;
  export type SavedSearchAlertMatchUncheckedCreateInput = LooseRecord;
  export type SavedSearchAlertMatchUpdateInput = LooseRecord;
  export type SavedSearchAlertMatchUncheckedUpdateInput = LooseRecord;
  export type SavedSearchAlertMatchGetPayload<T = LooseRecord> = SavedSearchAlertMatchRecord & { _type?: T };
  export type NotificationPlatformSettingsWhereInput = LooseRecord;
  export type NotificationPlatformSettingsWhereUniqueInput = LooseRecord;
  export type NotificationPlatformSettingsOrderByWithRelationInput = LooseRecord;
  export type NotificationPlatformSettingsSelect = LooseRecord;
  export type NotificationPlatformSettingsInclude = LooseRecord;
  export type NotificationPlatformSettingsCreateInput = LooseRecord;
  export type NotificationPlatformSettingsUncheckedCreateInput = LooseRecord;
  export type NotificationPlatformSettingsUpdateInput = LooseRecord;
  export type NotificationPlatformSettingsUncheckedUpdateInput = LooseRecord;
  export type NotificationPlatformSettingsGetPayload<T = LooseRecord> = NotificationPlatformSettingsRecord & { _type?: T };
  export type AuditLogWhereInput = LooseRecord;
  export type AuditLogWhereUniqueInput = LooseRecord;
  export type AuditLogOrderByWithRelationInput = LooseRecord;
  export type AuditLogSelect = LooseRecord;
  export type AuditLogInclude = LooseRecord;
  export type AuditLogCreateInput = LooseRecord;
  export type AuditLogUncheckedCreateInput = LooseRecord;
  export type AuditLogUpdateInput = LooseRecord;
  export type AuditLogUncheckedUpdateInput = LooseRecord;
  export type AuditLogGetPayload<T = LooseRecord> = AuditLogRecord & { _type?: T };
  export type CmsPageWhereInput = LooseRecord;
  export type CmsPageWhereUniqueInput = LooseRecord;
  export type CmsPageOrderByWithRelationInput = LooseRecord;
  export type CmsPageSelect = LooseRecord;
  export type CmsPageInclude = LooseRecord;
  export type CmsPageCreateInput = LooseRecord;
  export type CmsPageUncheckedCreateInput = LooseRecord;
  export type CmsPageUpdateInput = LooseRecord;
  export type CmsPageUncheckedUpdateInput = LooseRecord;
  export type CmsPageGetPayload<T = LooseRecord> = CmsPageRecord & { _type?: T };
  export type CmsSectionWhereInput = LooseRecord;
  export type CmsSectionWhereUniqueInput = LooseRecord;
  export type CmsSectionOrderByWithRelationInput = LooseRecord;
  export type CmsSectionSelect = LooseRecord;
  export type CmsSectionInclude = LooseRecord;
  export type CmsSectionCreateInput = LooseRecord;
  export type CmsSectionUncheckedCreateInput = LooseRecord;
  export type CmsSectionUpdateInput = LooseRecord;
  export type CmsSectionUncheckedUpdateInput = LooseRecord;
  export type CmsSectionGetPayload<T = LooseRecord> = CmsSectionRecord & { _type?: T };
  export type CmsRevisionWhereInput = LooseRecord;
  export type CmsRevisionWhereUniqueInput = LooseRecord;
  export type CmsRevisionOrderByWithRelationInput = LooseRecord;
  export type CmsRevisionSelect = LooseRecord;
  export type CmsRevisionInclude = LooseRecord;
  export type CmsRevisionCreateInput = LooseRecord;
  export type CmsRevisionUncheckedCreateInput = LooseRecord;
  export type CmsRevisionUpdateInput = LooseRecord;
  export type CmsRevisionUncheckedUpdateInput = LooseRecord;
  export type CmsRevisionGetPayload<T = LooseRecord> = CmsRevisionRecord & { _type?: T };
  export type CmsSiteSettingsWhereInput = LooseRecord;
  export type CmsSiteSettingsWhereUniqueInput = LooseRecord;
  export type CmsSiteSettingsOrderByWithRelationInput = LooseRecord;
  export type CmsSiteSettingsSelect = LooseRecord;
  export type CmsSiteSettingsInclude = LooseRecord;
  export type CmsSiteSettingsCreateInput = LooseRecord;
  export type CmsSiteSettingsUncheckedCreateInput = LooseRecord;
  export type CmsSiteSettingsUpdateInput = LooseRecord;
  export type CmsSiteSettingsUncheckedUpdateInput = LooseRecord;
  export type CmsSiteSettingsGetPayload<T = LooseRecord> = CmsSiteSettingsRecord & { _type?: T };
  export type CmsNavigationMenuWhereInput = LooseRecord;
  export type CmsNavigationMenuWhereUniqueInput = LooseRecord;
  export type CmsNavigationMenuOrderByWithRelationInput = LooseRecord;
  export type CmsNavigationMenuSelect = LooseRecord;
  export type CmsNavigationMenuInclude = LooseRecord;
  export type CmsNavigationMenuCreateInput = LooseRecord;
  export type CmsNavigationMenuUncheckedCreateInput = LooseRecord;
  export type CmsNavigationMenuUpdateInput = LooseRecord;
  export type CmsNavigationMenuUncheckedUpdateInput = LooseRecord;
  export type CmsNavigationMenuGetPayload<T = LooseRecord> = CmsNavigationMenuRecord & { _type?: T };
  export type CmsAssetWhereInput = LooseRecord;
  export type CmsAssetWhereUniqueInput = LooseRecord;
  export type CmsAssetOrderByWithRelationInput = LooseRecord;
  export type CmsAssetSelect = LooseRecord;
  export type CmsAssetInclude = LooseRecord;
  export type CmsAssetCreateInput = LooseRecord;
  export type CmsAssetUncheckedCreateInput = LooseRecord;
  export type CmsAssetUpdateInput = LooseRecord;
  export type CmsAssetUncheckedUpdateInput = LooseRecord;
  export type CmsAssetGetPayload<T = LooseRecord> = CmsAssetRecord & { _type?: T };
  export type MediaFolderWhereInput = LooseRecord;
  export type MediaFolderWhereUniqueInput = LooseRecord;
  export type MediaFolderOrderByWithRelationInput = LooseRecord;
  export type MediaFolderSelect = LooseRecord;
  export type MediaFolderInclude = LooseRecord;
  export type MediaFolderCreateInput = LooseRecord;
  export type MediaFolderUncheckedCreateInput = LooseRecord;
  export type MediaFolderUpdateInput = LooseRecord;
  export type MediaFolderUncheckedUpdateInput = LooseRecord;
  export type MediaFolderGetPayload<T = LooseRecord> = MediaFolderRecord & { _type?: T };
  export type MediaTagWhereInput = LooseRecord;
  export type MediaTagWhereUniqueInput = LooseRecord;
  export type MediaTagOrderByWithRelationInput = LooseRecord;
  export type MediaTagSelect = LooseRecord;
  export type MediaTagInclude = LooseRecord;
  export type MediaTagCreateInput = LooseRecord;
  export type MediaTagUncheckedCreateInput = LooseRecord;
  export type MediaTagUpdateInput = LooseRecord;
  export type MediaTagUncheckedUpdateInput = LooseRecord;
  export type MediaTagGetPayload<T = LooseRecord> = MediaTagRecord & { _type?: T };
  export type MediaAssetTagWhereInput = LooseRecord;
  export type MediaAssetTagWhereUniqueInput = LooseRecord;
  export type MediaAssetTagOrderByWithRelationInput = LooseRecord;
  export type MediaAssetTagSelect = LooseRecord;
  export type MediaAssetTagInclude = LooseRecord;
  export type MediaAssetTagCreateInput = LooseRecord;
  export type MediaAssetTagUncheckedCreateInput = LooseRecord;
  export type MediaAssetTagUpdateInput = LooseRecord;
  export type MediaAssetTagUncheckedUpdateInput = LooseRecord;
  export type MediaAssetTagGetPayload<T = LooseRecord> = MediaAssetTagRecord & { _type?: T };
  export type MediaReferenceWhereInput = LooseRecord;
  export type MediaReferenceWhereUniqueInput = LooseRecord;
  export type MediaReferenceOrderByWithRelationInput = LooseRecord;
  export type MediaReferenceSelect = LooseRecord;
  export type MediaReferenceInclude = LooseRecord;
  export type MediaReferenceCreateInput = LooseRecord;
  export type MediaReferenceUncheckedCreateInput = LooseRecord;
  export type MediaReferenceUpdateInput = LooseRecord;
  export type MediaReferenceUncheckedUpdateInput = LooseRecord;
  export type MediaReferenceGetPayload<T = LooseRecord> = MediaReferenceRecord & { _type?: T };
  export type MediaPlatformSettingsWhereInput = LooseRecord;
  export type MediaPlatformSettingsWhereUniqueInput = LooseRecord;
  export type MediaPlatformSettingsOrderByWithRelationInput = LooseRecord;
  export type MediaPlatformSettingsSelect = LooseRecord;
  export type MediaPlatformSettingsInclude = LooseRecord;
  export type MediaPlatformSettingsCreateInput = LooseRecord;
  export type MediaPlatformSettingsUncheckedCreateInput = LooseRecord;
  export type MediaPlatformSettingsUpdateInput = LooseRecord;
  export type MediaPlatformSettingsUncheckedUpdateInput = LooseRecord;
  export type MediaPlatformSettingsGetPayload<T = LooseRecord> = MediaPlatformSettingsRecord & { _type?: T };
  export type BrandingConfigurationWhereInput = LooseRecord;
  export type BrandingConfigurationWhereUniqueInput = LooseRecord;
  export type BrandingConfigurationOrderByWithRelationInput = LooseRecord;
  export type BrandingConfigurationSelect = LooseRecord;
  export type BrandingConfigurationInclude = LooseRecord;
  export type BrandingConfigurationCreateInput = LooseRecord;
  export type BrandingConfigurationUncheckedCreateInput = LooseRecord;
  export type BrandingConfigurationUpdateInput = LooseRecord;
  export type BrandingConfigurationUncheckedUpdateInput = LooseRecord;
  export type BrandingConfigurationGetPayload<T = LooseRecord> = BrandingConfigurationRecord & { _type?: T };
  export type ListingPurposeWhereInput = LooseRecord;
  export type ListingPurposeWhereUniqueInput = LooseRecord;
  export type ListingPurposeOrderByWithRelationInput = LooseRecord;
  export type ListingPurposeSelect = LooseRecord;
  export type ListingPurposeInclude = LooseRecord;
  export type ListingPurposeCreateInput = LooseRecord;
  export type ListingPurposeUncheckedCreateInput = LooseRecord;
  export type ListingPurposeUpdateInput = LooseRecord;
  export type ListingPurposeUncheckedUpdateInput = LooseRecord;
  export type ListingPurposeGetPayload<T = LooseRecord> = ListingPurposeRecord & { _type?: T };
  export type PropertyCategoryDefinitionWhereInput = LooseRecord;
  export type PropertyCategoryDefinitionWhereUniqueInput = LooseRecord;
  export type PropertyCategoryDefinitionOrderByWithRelationInput = LooseRecord;
  export type PropertyCategoryDefinitionSelect = LooseRecord;
  export type PropertyCategoryDefinitionInclude = LooseRecord;
  export type PropertyCategoryDefinitionCreateInput = LooseRecord;
  export type PropertyCategoryDefinitionUncheckedCreateInput = LooseRecord;
  export type PropertyCategoryDefinitionUpdateInput = LooseRecord;
  export type PropertyCategoryDefinitionUncheckedUpdateInput = LooseRecord;
  export type PropertyCategoryDefinitionGetPayload<T = LooseRecord> = PropertyCategoryDefinitionRecord & { _type?: T };
  export type PropertyCategoryPurposeWhereInput = LooseRecord;
  export type PropertyCategoryPurposeWhereUniqueInput = LooseRecord;
  export type PropertyCategoryPurposeOrderByWithRelationInput = LooseRecord;
  export type PropertyCategoryPurposeSelect = LooseRecord;
  export type PropertyCategoryPurposeInclude = LooseRecord;
  export type PropertyCategoryPurposeCreateInput = LooseRecord;
  export type PropertyCategoryPurposeUncheckedCreateInput = LooseRecord;
  export type PropertyCategoryPurposeUpdateInput = LooseRecord;
  export type PropertyCategoryPurposeUncheckedUpdateInput = LooseRecord;
  export type PropertyCategoryPurposeGetPayload<T = LooseRecord> = PropertyCategoryPurposeRecord & { _type?: T };
  export type PropertyTypeDefinitionWhereInput = LooseRecord;
  export type PropertyTypeDefinitionWhereUniqueInput = LooseRecord;
  export type PropertyTypeDefinitionOrderByWithRelationInput = LooseRecord;
  export type PropertyTypeDefinitionSelect = LooseRecord;
  export type PropertyTypeDefinitionInclude = LooseRecord;
  export type PropertyTypeDefinitionCreateInput = LooseRecord;
  export type PropertyTypeDefinitionUncheckedCreateInput = LooseRecord;
  export type PropertyTypeDefinitionUpdateInput = LooseRecord;
  export type PropertyTypeDefinitionUncheckedUpdateInput = LooseRecord;
  export type PropertyTypeDefinitionGetPayload<T = LooseRecord> = PropertyTypeDefinitionRecord & { _type?: T };
  export type PropertyTypeCategoryContextWhereInput = LooseRecord;
  export type PropertyTypeCategoryContextWhereUniqueInput = LooseRecord;
  export type PropertyTypeCategoryContextOrderByWithRelationInput = LooseRecord;
  export type PropertyTypeCategoryContextSelect = LooseRecord;
  export type PropertyTypeCategoryContextInclude = LooseRecord;
  export type PropertyTypeCategoryContextCreateInput = LooseRecord;
  export type PropertyTypeCategoryContextUncheckedCreateInput = LooseRecord;
  export type PropertyTypeCategoryContextUpdateInput = LooseRecord;
  export type PropertyTypeCategoryContextUncheckedUpdateInput = LooseRecord;
  export type PropertyTypeCategoryContextGetPayload<T = LooseRecord> = PropertyTypeCategoryContextRecord & { _type?: T };
  export type PropertyTypePurposeWhereInput = LooseRecord;
  export type PropertyTypePurposeWhereUniqueInput = LooseRecord;
  export type PropertyTypePurposeOrderByWithRelationInput = LooseRecord;
  export type PropertyTypePurposeSelect = LooseRecord;
  export type PropertyTypePurposeInclude = LooseRecord;
  export type PropertyTypePurposeCreateInput = LooseRecord;
  export type PropertyTypePurposeUncheckedCreateInput = LooseRecord;
  export type PropertyTypePurposeUpdateInput = LooseRecord;
  export type PropertyTypePurposeUncheckedUpdateInput = LooseRecord;
  export type PropertyTypePurposeGetPayload<T = LooseRecord> = PropertyTypePurposeRecord & { _type?: T };
  export type PropertyFieldDefinitionWhereInput = LooseRecord;
  export type PropertyFieldDefinitionWhereUniqueInput = LooseRecord;
  export type PropertyFieldDefinitionOrderByWithRelationInput = LooseRecord;
  export type PropertyFieldDefinitionSelect = LooseRecord;
  export type PropertyFieldDefinitionInclude = LooseRecord;
  export type PropertyFieldDefinitionCreateInput = LooseRecord;
  export type PropertyFieldDefinitionUncheckedCreateInput = LooseRecord;
  export type PropertyFieldDefinitionUpdateInput = LooseRecord;
  export type PropertyFieldDefinitionUncheckedUpdateInput = LooseRecord;
  export type PropertyFieldDefinitionGetPayload<T = LooseRecord> = PropertyFieldDefinitionRecord & { _type?: T };
  export type PropertyFieldOptionWhereInput = LooseRecord;
  export type PropertyFieldOptionWhereUniqueInput = LooseRecord;
  export type PropertyFieldOptionOrderByWithRelationInput = LooseRecord;
  export type PropertyFieldOptionSelect = LooseRecord;
  export type PropertyFieldOptionInclude = LooseRecord;
  export type PropertyFieldOptionCreateInput = LooseRecord;
  export type PropertyFieldOptionUncheckedCreateInput = LooseRecord;
  export type PropertyFieldOptionUpdateInput = LooseRecord;
  export type PropertyFieldOptionUncheckedUpdateInput = LooseRecord;
  export type PropertyFieldOptionGetPayload<T = LooseRecord> = PropertyFieldOptionRecord & { _type?: T };
  export type PropertyTypeFieldWhereInput = LooseRecord;
  export type PropertyTypeFieldWhereUniqueInput = LooseRecord;
  export type PropertyTypeFieldOrderByWithRelationInput = LooseRecord;
  export type PropertyTypeFieldSelect = LooseRecord;
  export type PropertyTypeFieldInclude = LooseRecord;
  export type PropertyTypeFieldCreateInput = LooseRecord;
  export type PropertyTypeFieldUncheckedCreateInput = LooseRecord;
  export type PropertyTypeFieldUpdateInput = LooseRecord;
  export type PropertyTypeFieldUncheckedUpdateInput = LooseRecord;
  export type PropertyTypeFieldGetPayload<T = LooseRecord> = PropertyTypeFieldRecord & { _type?: T };
  export type CountryWhereInput = LooseRecord;
  export type CountryWhereUniqueInput = LooseRecord;
  export type CountryOrderByWithRelationInput = LooseRecord;
  export type CountrySelect = LooseRecord;
  export type CountryInclude = LooseRecord;
  export type CountryCreateInput = LooseRecord;
  export type CountryUncheckedCreateInput = LooseRecord;
  export type CountryUpdateInput = LooseRecord;
  export type CountryUncheckedUpdateInput = LooseRecord;
  export type CountryGetPayload<T = LooseRecord> = CountryRecord & { _type?: T };
  export type StateWhereInput = LooseRecord;
  export type StateWhereUniqueInput = LooseRecord;
  export type StateOrderByWithRelationInput = LooseRecord;
  export type StateSelect = LooseRecord;
  export type StateInclude = LooseRecord;
  export type StateCreateInput = LooseRecord;
  export type StateUncheckedCreateInput = LooseRecord;
  export type StateUpdateInput = LooseRecord;
  export type StateUncheckedUpdateInput = LooseRecord;
  export type StateGetPayload<T = LooseRecord> = StateRecord & { _type?: T };
  export type DistrictWhereInput = LooseRecord;
  export type DistrictWhereUniqueInput = LooseRecord;
  export type DistrictOrderByWithRelationInput = LooseRecord;
  export type DistrictSelect = LooseRecord;
  export type DistrictInclude = LooseRecord;
  export type DistrictCreateInput = LooseRecord;
  export type DistrictUncheckedCreateInput = LooseRecord;
  export type DistrictUpdateInput = LooseRecord;
  export type DistrictUncheckedUpdateInput = LooseRecord;
  export type DistrictGetPayload<T = LooseRecord> = DistrictRecord & { _type?: T };
  export type CityWhereInput = LooseRecord;
  export type CityWhereUniqueInput = LooseRecord;
  export type CityOrderByWithRelationInput = LooseRecord;
  export type CitySelect = LooseRecord;
  export type CityInclude = LooseRecord;
  export type CityCreateInput = LooseRecord;
  export type CityUncheckedCreateInput = LooseRecord;
  export type CityUpdateInput = LooseRecord;
  export type CityUncheckedUpdateInput = LooseRecord;
  export type CityGetPayload<T = LooseRecord> = CityRecord & { _type?: T };
  export type LocalityWhereInput = LooseRecord;
  export type LocalityWhereUniqueInput = LooseRecord;
  export type LocalityOrderByWithRelationInput = LooseRecord;
  export type LocalitySelect = LooseRecord;
  export type LocalityInclude = LooseRecord;
  export type LocalityCreateInput = LooseRecord;
  export type LocalityUncheckedCreateInput = LooseRecord;
  export type LocalityUpdateInput = LooseRecord;
  export type LocalityUncheckedUpdateInput = LooseRecord;
  export type LocalityGetPayload<T = LooseRecord> = LocalityRecord & { _type?: T };
  export type SubLocalityWhereInput = LooseRecord;
  export type SubLocalityWhereUniqueInput = LooseRecord;
  export type SubLocalityOrderByWithRelationInput = LooseRecord;
  export type SubLocalitySelect = LooseRecord;
  export type SubLocalityInclude = LooseRecord;
  export type SubLocalityCreateInput = LooseRecord;
  export type SubLocalityUncheckedCreateInput = LooseRecord;
  export type SubLocalityUpdateInput = LooseRecord;
  export type SubLocalityUncheckedUpdateInput = LooseRecord;
  export type SubLocalityGetPayload<T = LooseRecord> = SubLocalityRecord & { _type?: T };
  export type SearchRegionWhereInput = LooseRecord;
  export type SearchRegionWhereUniqueInput = LooseRecord;
  export type SearchRegionOrderByWithRelationInput = LooseRecord;
  export type SearchRegionSelect = LooseRecord;
  export type SearchRegionInclude = LooseRecord;
  export type SearchRegionCreateInput = LooseRecord;
  export type SearchRegionUncheckedCreateInput = LooseRecord;
  export type SearchRegionUpdateInput = LooseRecord;
  export type SearchRegionUncheckedUpdateInput = LooseRecord;
  export type SearchRegionGetPayload<T = LooseRecord> = SearchRegionRecord & { _type?: T };
  export type SearchRegionCityWhereInput = LooseRecord;
  export type SearchRegionCityWhereUniqueInput = LooseRecord;
  export type SearchRegionCityOrderByWithRelationInput = LooseRecord;
  export type SearchRegionCitySelect = LooseRecord;
  export type SearchRegionCityInclude = LooseRecord;
  export type SearchRegionCityCreateInput = LooseRecord;
  export type SearchRegionCityUncheckedCreateInput = LooseRecord;
  export type SearchRegionCityUpdateInput = LooseRecord;
  export type SearchRegionCityUncheckedUpdateInput = LooseRecord;
  export type SearchRegionCityGetPayload<T = LooseRecord> = SearchRegionCityRecord & { _type?: T };
  export type LocationAliasWhereInput = LooseRecord;
  export type LocationAliasWhereUniqueInput = LooseRecord;
  export type LocationAliasOrderByWithRelationInput = LooseRecord;
  export type LocationAliasSelect = LooseRecord;
  export type LocationAliasInclude = LooseRecord;
  export type LocationAliasCreateInput = LooseRecord;
  export type LocationAliasUncheckedCreateInput = LooseRecord;
  export type LocationAliasUpdateInput = LooseRecord;
  export type LocationAliasUncheckedUpdateInput = LooseRecord;
  export type LocationAliasGetPayload<T = LooseRecord> = LocationAliasRecord & { _type?: T };
  export type SearchFilterConfigurationWhereInput = LooseRecord;
  export type SearchFilterConfigurationWhereUniqueInput = LooseRecord;
  export type SearchFilterConfigurationOrderByWithRelationInput = LooseRecord;
  export type SearchFilterConfigurationSelect = LooseRecord;
  export type SearchFilterConfigurationInclude = LooseRecord;
  export type SearchFilterConfigurationCreateInput = LooseRecord;
  export type SearchFilterConfigurationUncheckedCreateInput = LooseRecord;
  export type SearchFilterConfigurationUpdateInput = LooseRecord;
  export type SearchFilterConfigurationUncheckedUpdateInput = LooseRecord;
  export type SearchFilterConfigurationGetPayload<T = LooseRecord> = SearchFilterConfigurationRecord & { _type?: T };
  export type SearchConfigRevisionWhereInput = LooseRecord;
  export type SearchConfigRevisionWhereUniqueInput = LooseRecord;
  export type SearchConfigRevisionOrderByWithRelationInput = LooseRecord;
  export type SearchConfigRevisionSelect = LooseRecord;
  export type SearchConfigRevisionInclude = LooseRecord;
  export type SearchConfigRevisionCreateInput = LooseRecord;
  export type SearchConfigRevisionUncheckedCreateInput = LooseRecord;
  export type SearchConfigRevisionUpdateInput = LooseRecord;
  export type SearchConfigRevisionUncheckedUpdateInput = LooseRecord;
  export type SearchConfigRevisionGetPayload<T = LooseRecord> = SearchConfigRevisionRecord & { _type?: T };
  export type SearchPresetWhereInput = LooseRecord;
  export type SearchPresetWhereUniqueInput = LooseRecord;
  export type SearchPresetOrderByWithRelationInput = LooseRecord;
  export type SearchPresetSelect = LooseRecord;
  export type SearchPresetInclude = LooseRecord;
  export type SearchPresetCreateInput = LooseRecord;
  export type SearchPresetUncheckedCreateInput = LooseRecord;
  export type SearchPresetUpdateInput = LooseRecord;
  export type SearchPresetUncheckedUpdateInput = LooseRecord;
  export type SearchPresetGetPayload<T = LooseRecord> = SearchPresetRecord & { _type?: T };
  export type ContentCategoryWhereInput = LooseRecord;
  export type ContentCategoryWhereUniqueInput = LooseRecord;
  export type ContentCategoryOrderByWithRelationInput = LooseRecord;
  export type ContentCategorySelect = LooseRecord;
  export type ContentCategoryInclude = LooseRecord;
  export type ContentCategoryCreateInput = LooseRecord;
  export type ContentCategoryUncheckedCreateInput = LooseRecord;
  export type ContentCategoryUpdateInput = LooseRecord;
  export type ContentCategoryUncheckedUpdateInput = LooseRecord;
  export type ContentCategoryGetPayload<T = LooseRecord> = ContentCategoryRecord & { _type?: T };
  export type ContentTagWhereInput = LooseRecord;
  export type ContentTagWhereUniqueInput = LooseRecord;
  export type ContentTagOrderByWithRelationInput = LooseRecord;
  export type ContentTagSelect = LooseRecord;
  export type ContentTagInclude = LooseRecord;
  export type ContentTagCreateInput = LooseRecord;
  export type ContentTagUncheckedCreateInput = LooseRecord;
  export type ContentTagUpdateInput = LooseRecord;
  export type ContentTagUncheckedUpdateInput = LooseRecord;
  export type ContentTagGetPayload<T = LooseRecord> = ContentTagRecord & { _type?: T };
  export type EditorialArticleWhereInput = LooseRecord;
  export type EditorialArticleWhereUniqueInput = LooseRecord;
  export type EditorialArticleOrderByWithRelationInput = LooseRecord;
  export type EditorialArticleSelect = LooseRecord;
  export type EditorialArticleInclude = LooseRecord;
  export type EditorialArticleCreateInput = LooseRecord;
  export type EditorialArticleUncheckedCreateInput = LooseRecord;
  export type EditorialArticleUpdateInput = LooseRecord;
  export type EditorialArticleUncheckedUpdateInput = LooseRecord;
  export type EditorialArticleGetPayload<T = LooseRecord> = EditorialArticleRecord & { _type?: T };
  export type EditorialArticleTagWhereInput = LooseRecord;
  export type EditorialArticleTagWhereUniqueInput = LooseRecord;
  export type EditorialArticleTagOrderByWithRelationInput = LooseRecord;
  export type EditorialArticleTagSelect = LooseRecord;
  export type EditorialArticleTagInclude = LooseRecord;
  export type EditorialArticleTagCreateInput = LooseRecord;
  export type EditorialArticleTagUncheckedCreateInput = LooseRecord;
  export type EditorialArticleTagUpdateInput = LooseRecord;
  export type EditorialArticleTagUncheckedUpdateInput = LooseRecord;
  export type EditorialArticleTagGetPayload<T = LooseRecord> = EditorialArticleTagRecord & { _type?: T };
  export type EditorialRevisionWhereInput = LooseRecord;
  export type EditorialRevisionWhereUniqueInput = LooseRecord;
  export type EditorialRevisionOrderByWithRelationInput = LooseRecord;
  export type EditorialRevisionSelect = LooseRecord;
  export type EditorialRevisionInclude = LooseRecord;
  export type EditorialRevisionCreateInput = LooseRecord;
  export type EditorialRevisionUncheckedCreateInput = LooseRecord;
  export type EditorialRevisionUpdateInput = LooseRecord;
  export type EditorialRevisionUncheckedUpdateInput = LooseRecord;
  export type EditorialRevisionGetPayload<T = LooseRecord> = EditorialRevisionRecord & { _type?: T };
  export type FaqCategoryWhereInput = LooseRecord;
  export type FaqCategoryWhereUniqueInput = LooseRecord;
  export type FaqCategoryOrderByWithRelationInput = LooseRecord;
  export type FaqCategorySelect = LooseRecord;
  export type FaqCategoryInclude = LooseRecord;
  export type FaqCategoryCreateInput = LooseRecord;
  export type FaqCategoryUncheckedCreateInput = LooseRecord;
  export type FaqCategoryUpdateInput = LooseRecord;
  export type FaqCategoryUncheckedUpdateInput = LooseRecord;
  export type FaqCategoryGetPayload<T = LooseRecord> = FaqCategoryRecord & { _type?: T };
  export type FaqItemWhereInput = LooseRecord;
  export type FaqItemWhereUniqueInput = LooseRecord;
  export type FaqItemOrderByWithRelationInput = LooseRecord;
  export type FaqItemSelect = LooseRecord;
  export type FaqItemInclude = LooseRecord;
  export type FaqItemCreateInput = LooseRecord;
  export type FaqItemUncheckedCreateInput = LooseRecord;
  export type FaqItemUpdateInput = LooseRecord;
  export type FaqItemUncheckedUpdateInput = LooseRecord;
  export type FaqItemGetPayload<T = LooseRecord> = FaqItemRecord & { _type?: T };
  export type SupportTicketWhereInput = LooseRecord;
  export type SupportTicketWhereUniqueInput = LooseRecord;
  export type SupportTicketOrderByWithRelationInput = LooseRecord;
  export type SupportTicketSelect = LooseRecord;
  export type SupportTicketInclude = LooseRecord;
  export type SupportTicketCreateInput = LooseRecord;
  export type SupportTicketUncheckedCreateInput = LooseRecord;
  export type SupportTicketUpdateInput = LooseRecord;
  export type SupportTicketUncheckedUpdateInput = LooseRecord;
  export type SupportTicketGetPayload<T = LooseRecord> = SupportTicketRecord & { _type?: T };
  export type SupportTicketReplyWhereInput = LooseRecord;
  export type SupportTicketReplyWhereUniqueInput = LooseRecord;
  export type SupportTicketReplyOrderByWithRelationInput = LooseRecord;
  export type SupportTicketReplySelect = LooseRecord;
  export type SupportTicketReplyInclude = LooseRecord;
  export type SupportTicketReplyCreateInput = LooseRecord;
  export type SupportTicketReplyUncheckedCreateInput = LooseRecord;
  export type SupportTicketReplyUpdateInput = LooseRecord;
  export type SupportTicketReplyUncheckedUpdateInput = LooseRecord;
  export type SupportTicketReplyGetPayload<T = LooseRecord> = SupportTicketReplyRecord & { _type?: T };
  export type CmsRedirectWhereInput = LooseRecord;
  export type CmsRedirectWhereUniqueInput = LooseRecord;
  export type CmsRedirectOrderByWithRelationInput = LooseRecord;
  export type CmsRedirectSelect = LooseRecord;
  export type CmsRedirectInclude = LooseRecord;
  export type CmsRedirectCreateInput = LooseRecord;
  export type CmsRedirectUncheckedCreateInput = LooseRecord;
  export type CmsRedirectUpdateInput = LooseRecord;
  export type CmsRedirectUncheckedUpdateInput = LooseRecord;
  export type CmsRedirectGetPayload<T = LooseRecord> = CmsRedirectRecord & { _type?: T };
  export type SeoGlobalConfigWhereInput = LooseRecord;
  export type SeoGlobalConfigWhereUniqueInput = LooseRecord;
  export type SeoGlobalConfigOrderByWithRelationInput = LooseRecord;
  export type SeoGlobalConfigSelect = LooseRecord;
  export type SeoGlobalConfigInclude = LooseRecord;
  export type SeoGlobalConfigCreateInput = LooseRecord;
  export type SeoGlobalConfigUncheckedCreateInput = LooseRecord;
  export type SeoGlobalConfigUpdateInput = LooseRecord;
  export type SeoGlobalConfigUncheckedUpdateInput = LooseRecord;
  export type SeoGlobalConfigGetPayload<T = LooseRecord> = SeoGlobalConfigRecord & { _type?: T };
  export type SeoLocationMetadataWhereInput = LooseRecord;
  export type SeoLocationMetadataWhereUniqueInput = LooseRecord;
  export type SeoLocationMetadataOrderByWithRelationInput = LooseRecord;
  export type SeoLocationMetadataSelect = LooseRecord;
  export type SeoLocationMetadataInclude = LooseRecord;
  export type SeoLocationMetadataCreateInput = LooseRecord;
  export type SeoLocationMetadataUncheckedCreateInput = LooseRecord;
  export type SeoLocationMetadataUpdateInput = LooseRecord;
  export type SeoLocationMetadataUncheckedUpdateInput = LooseRecord;
  export type SeoLocationMetadataGetPayload<T = LooseRecord> = SeoLocationMetadataRecord & { _type?: T };
  export type SeoConfigRevisionWhereInput = LooseRecord;
  export type SeoConfigRevisionWhereUniqueInput = LooseRecord;
  export type SeoConfigRevisionOrderByWithRelationInput = LooseRecord;
  export type SeoConfigRevisionSelect = LooseRecord;
  export type SeoConfigRevisionInclude = LooseRecord;
  export type SeoConfigRevisionCreateInput = LooseRecord;
  export type SeoConfigRevisionUncheckedCreateInput = LooseRecord;
  export type SeoConfigRevisionUpdateInput = LooseRecord;
  export type SeoConfigRevisionUncheckedUpdateInput = LooseRecord;
  export type SeoConfigRevisionGetPayload<T = LooseRecord> = SeoConfigRevisionRecord & { _type?: T };
  export type SystemTelemetryEventWhereInput = LooseRecord;
  export type SystemTelemetryEventWhereUniqueInput = LooseRecord;
  export type SystemTelemetryEventOrderByWithRelationInput = LooseRecord;
  export type SystemTelemetryEventSelect = LooseRecord;
  export type SystemTelemetryEventInclude = LooseRecord;
  export type SystemTelemetryEventCreateInput = LooseRecord;
  export type SystemTelemetryEventUncheckedCreateInput = LooseRecord;
  export type SystemTelemetryEventUpdateInput = LooseRecord;
  export type SystemTelemetryEventUncheckedUpdateInput = LooseRecord;
  export type SystemTelemetryEventGetPayload<T = LooseRecord> = SystemTelemetryEventRecord & { _type?: T };
}
