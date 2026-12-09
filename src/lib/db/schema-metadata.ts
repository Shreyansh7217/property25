// AUTO-GENERATED MONGOOSE SCHEMA & RELATION METADATA FOR BHUMISETU
export const SCHEMA_ENUMS = {
  "PlatformRole": [
    "GUEST",
    "BUYER",
    "TENANT",
    "OWNER",
    "BROKER",
    "ADMIN",
    "AGENCY_ADMIN",
    "BUILDER",
    "BUILDER_STAFF",
    "SUPPORT_STAFF",
    "MODERATOR",
    "SUPER_ADMIN"
  ],
  "AccountType": [
    "BUYER",
    "TENANT",
    "OWNER",
    "BROKER",
    "BUILDER"
  ],
  "RoleAssignmentStatus": [
    "ACTIVE",
    "PENDING_REVIEW",
    "REVOKED"
  ],
  "BusinessVerificationType": [
    "BROKER",
    "BUILDER"
  ],
  "BusinessVerificationStatus": [
    "NOT_SUBMITTED",
    "PENDING_REVIEW",
    "VERIFIED",
    "REJECTED",
    "SUSPENDED"
  ],
  "AuthTokenPurpose": [
    "VERIFY_EMAIL",
    "RESET_PASSWORD",
    "CHANGE_EMAIL"
  ],
  "AccountStatus": [
    "ACTIVE",
    "PENDING_VERIFICATION",
    "SUSPENDED",
    "DEACTIVATED"
  ],
  "OrganizationType": [
    "BROKER_AGENCY",
    "BUILDER_DEVELOPER",
    "PROPERTY_MANAGEMENT"
  ],
  "OrganizationStatus": [
    "PENDING_VERIFICATION",
    "VERIFIED",
    "SUSPENDED",
    "REJECTED"
  ],
  "OrganizationRole": [
    "OWNER",
    "ADMIN",
    "MANAGER",
    "AGENT",
    "STAFF"
  ],
  "MembershipStatus": [
    "INVITED",
    "ACTIVE",
    "SUSPENDED",
    "REVOKED"
  ],
  "TransactionType": [
    "BUY",
    "RENT",
    "COMMERCIAL",
    "PG",
    "PLOT"
  ],
  "PropertyCategory": [
    "RESIDENTIAL",
    "COMMERCIAL",
    "PLOT_LAND",
    "PG_COLIVING"
  ],
  "PropertyType": [
    "APARTMENT",
    "INDEPENDENT_HOUSE",
    "VILLA",
    "FARMHOUSE",
    "BUILDER_FLOOR",
    "PENTHOUSE",
    "STUDIO",
    "RESIDENTIAL_PLOT",
    "COMMERCIAL_OFFICE",
    "RETAIL_SHOP",
    "WAREHOUSE",
    "CO_WORKING",
    "PG_ACCOMMODATION"
  ],
  "ListingStatus": [
    "DRAFT",
    "PENDING_MODERATION",
    "CHANGES_REQUESTED",
    "ACTIVE",
    "PAUSED",
    "UNDER_OFFER",
    "SOLD",
    "RENTED",
    "EXPIRED",
    "REJECTED",
    "ARCHIVED"
  ],
  "FurnishingStatus": [
    "UNFURNISHED",
    "SEMI_FURNISHED",
    "FULLY_FURNISHED"
  ],
  "FacingDirection": [
    "NORTH",
    "SOUTH",
    "EAST",
    "WEST",
    "NORTH_EAST",
    "NORTH_WEST",
    "SOUTH_EAST",
    "SOUTH_WEST"
  ],
  "PossessionStatus": [
    "READY_TO_MOVE",
    "UNDER_CONSTRUCTION",
    "NEW_LAUNCH"
  ],
  "MediaType": [
    "IMAGE",
    "FLOOR_PLAN",
    "VIDEO",
    "VIRTUAL_TOUR",
    "BROCHURE",
    "SITE_PLAN"
  ],
  "ProjectStatus": [
    "DRAFT",
    "UPCOMING",
    "ACTIVE",
    "COMPLETED",
    "ARCHIVED"
  ],
  "UnitAvailabilityStatus": [
    "AVAILABLE",
    "RESERVED",
    "BOOKED",
    "SOLD",
    "BLOCKED"
  ],
  "EnquiryIntent": [
    "BUY_ENQUIRY",
    "RENT_ENQUIRY",
    "SITE_VISIT_REQUEST",
    "BROCHURE_REQUEST",
    "CALLBACK_REQUEST"
  ],
  "EnquiryStatus": [
    "NEW",
    "CONTACTED",
    "QUALIFIED",
    "INTERESTED",
    "SITE_VISIT_SCHEDULED",
    "SITE_VISIT_COMPLETED",
    "NEGOTIATION",
    "CLOSED_WON",
    "CLOSED_LOST",
    "NOT_INTERESTED",
    "SPAM"
  ],
  "SiteVisitStatus": [
    "REQUESTED",
    "PENDING_CONFIRMATION",
    "CONFIRMED",
    "RESCHEDULED",
    "RESCHEDULE_REQUESTED",
    "COMPLETED",
    "CANCELLED",
    "DECLINED",
    "NO_SHOW"
  ],
  "EnquiryContactMethod": [
    "PHONE",
    "EMAIL",
    "WHATSAPP",
    "ANY"
  ],
  "LeadPriority": [
    "HOT",
    "WARM",
    "COLD"
  ],
  "LeadActivityType": [
    "ENQUIRY_CREATED",
    "LEAD_CREATED",
    "AGENT_ASSIGNED",
    "AGENT_REASSIGNED",
    "AGENT_UNASSIGNED",
    "STATUS_CHANGED",
    "PRIORITY_CHANGED",
    "NOTE_ADDED",
    "NOTE_UPDATED",
    "FOLLOW_UP_SCHEDULED",
    "FOLLOW_UP_RESCHEDULED",
    "FOLLOW_UP_COMPLETED",
    "FOLLOW_UP_CANCELLED",
    "SITE_VISIT_REQUESTED",
    "SITE_VISIT_CONFIRMED",
    "SITE_VISIT_RESCHEDULED",
    "SITE_VISIT_COMPLETED",
    "SITE_VISIT_CANCELLED",
    "SITE_VISIT_DECLINED",
    "SITE_VISIT_NO_SHOW",
    "NOTIFICATION_DISPATCHED",
    "CONTACT_REVEALED",
    "LEAD_CLOSED"
  ],
  "FollowUpStatus": [
    "PENDING",
    "COMPLETED",
    "CANCELLED",
    "RESCHEDULED"
  ],
  "NotificationChannel": [
    "IN_APP",
    "EMAIL",
    "SMS",
    "WHATSAPP"
  ],
  "OutboxDeliveryStatus": [
    "PENDING",
    "QUEUED",
    "PROCESSING",
    "PROVIDER_ACCEPTED",
    "SENT",
    "DELIVERED",
    "DEV_CAPTURED",
    "SIMULATED",
    "NOT_CONFIGURED",
    "RETRY_SCHEDULED",
    "FAILED",
    "DEAD_LETTER",
    "SUPPRESSED",
    "CANCELLED",
    "SKIPPED_OPT_OUT"
  ],
  "NotificationCategory": [
    "PROPERTIES",
    "ENQUIRIES",
    "LEADS",
    "AGENCY",
    "SITE_VISITS",
    "FOLLOW_UPS",
    "SAVED_SEARCHES",
    "ACCOUNT",
    "SUPPORT",
    "SYSTEM"
  ],
  "NotificationPriority": [
    "LOW",
    "NORMAL",
    "HIGH",
    "CRITICAL"
  ],
  "SearchAlertFrequency": [
    "INSTANT",
    "DAILY",
    "WEEKLY",
    "OFF"
  ],
  "SubscriptionStatus": [
    "TRIALING",
    "ACTIVE",
    "PAST_DUE",
    "CANCELLED",
    "EXPIRED"
  ],
  "PaymentStatus": [
    "INITIATED",
    "AUTHORIZED",
    "CAPTURED",
    "FAILED",
    "REFUNDED"
  ],
  "PaymentGateway": [
    "RAZORPAY",
    "BANK_TRANSFER",
    "MANUAL_INVOICE"
  ],
  "NotificationType": [
    "ENQUIRY_RECEIVED",
    "SITE_VISIT_UPDATE",
    "LISTING_MODERATION",
    "PRICE_ALERT",
    "SUBSCRIPTION_BILLING",
    "SYSTEM_ANNOUNCEMENT",
    "LEAD_ASSIGNED",
    "FOLLOW_UP_REMINDER",
    "SAVED_SEARCH_ALERT",
    "SUPPORT_UPDATE",
    "AGENCY_UPDATE",
    "SECURITY_ALERT"
  ],
  "CmsPageStatus": [
    "DRAFT",
    "PUBLISHED",
    "UNPUBLISHED",
    "ARCHIVED"
  ],
  "CmsSectionType": [
    "HERO",
    "SPLIT_HERO",
    "TEXT",
    "TEXT_IMAGE",
    "CTA",
    "FEATURE_GRID",
    "PROCESS_STEPS",
    "CALLOUT",
    "IMAGE_GALLERY",
    "VIDEO_SECTION",
    "ROLE_ECOSYSTEM",
    "EDITORIAL_HIGHLIGHTS",
    "CONTACT_SUPPORT_CTA",
    "LEGAL_DOCUMENT",
    "DIVIDER_SPACER",
    "FAQ",
    "IMAGE",
    "CATEGORY_SHOWCASE",
    "LOCATION_SHOWCASE",
    "CATEGORY_BROWSE_CONFIG",
    "SEARCH_PAGE_CONFIG",
    "PROPERTY_DETAIL_CONFIG",
    "POST_PROPERTY_CONFIG",
    "OWNER_DASHBOARD_CONFIG",
    "BROKER_DASHBOARD_CONFIG",
    "CONTACT_ADVERTISER_CONFIG",
    "CRM_PORTALS_CONFIG",
    "NOTIFICATIONS_CONFIG",
    "SEO_CONFIG"
  ],
  "EditorialContentType": [
    "BLOG",
    "GUIDE",
    "HELP"
  ],
  "EditorialStatus": [
    "DRAFT",
    "PUBLISHED",
    "ARCHIVED"
  ],
  "SupportTicketStatus": [
    "OPEN",
    "IN_PROGRESS",
    "WAITING_FOR_CUSTOMER",
    "RESOLVED",
    "CLOSED"
  ],
  "SupportTicketPriority": [
    "LOW",
    "MEDIUM",
    "HIGH",
    "URGENT"
  ],
  "SupportTicketCategory": [
    "GENERAL_ENQUIRY",
    "TECHNICAL_SUPPORT",
    "PROPERTY_LISTING_HELP",
    "ACCOUNT_SUPPORT",
    "BROKER_AGENCY_SUPPORT",
    "BUILDER_SUPPORT",
    "BUSINESS_PARTNERSHIP",
    "REPORT_LISTING"
  ],
  "SupportReplyVisibility": [
    "PUBLIC_THREAD",
    "INTERNAL_ADMIN_NOTE"
  ],
  "TaxonomyStatus": [
    "ACTIVE",
    "INACTIVE",
    "ARCHIVED"
  ],
  "FieldDataType": [
    "STRING",
    "NUMBER",
    "DECIMAL",
    "BOOLEAN",
    "DATE",
    "ENUM",
    "ENUM_ARRAY",
    "RANGE",
    "AREA",
    "CURRENCY"
  ],
  "FieldControlType": [
    "TEXT",
    "TEXTAREA",
    "NUMBER",
    "DECIMAL",
    "SELECT",
    "MULTI_SELECT",
    "BOOLEAN",
    "TOGGLE",
    "DATE",
    "RANGE",
    "AREA_MEASUREMENT",
    "CURRENCY"
  ],
  "StateType": [
    "STATE",
    "UNION_TERRITORY"
  ],
  "SettlementType": [
    "MUNICIPAL_CORPORATION",
    "MUNICIPALITY",
    "NOTIFIED_AREA_COUNCIL",
    "TOWN_PANCHAYAT",
    "NCT_MUNICIPAL_COUNCIL",
    "CITY_MUNICIPAL_COUNCIL",
    "TOWN_MUNICIPAL_COUNCIL",
    "CENSUS_TOWN",
    "INDUSTRIAL_TOWNSHIP",
    "METROPOLITAN_CITY",
    "TOWN"
  ],
  "SubLocalityType": [
    "SECTOR",
    "NEIGHBORHOOD",
    "PHASE",
    "CORRIDOR",
    "EXTENSION",
    "BLOCK"
  ],
  "LocationAliasTargetType": [
    "COUNTRY",
    "STATE",
    "DISTRICT",
    "CITY",
    "LOCALITY",
    "SUB_LOCALITY",
    "SEARCH_REGION"
  ],
  "CmsMenuPlacement": [
    "HEADER",
    "FOOTER"
  ],
  "CmsAssetType": [
    "IMAGE",
    "VIDEO",
    "DOCUMENT",
    "LOGO",
    "FAVICON"
  ],
  "CmsStorageProvider": [
    "CLOUDINARY",
    "S3",
    "LOCAL_DEV",
    "SYSTEM_STATIC"
  ],
  "MediaUploadPurpose": [
    "PROPERTY_PHOTO",
    "PROPERTY_VIDEO",
    "FLOOR_PLAN",
    "BROCHURE",
    "SITE_PLAN",
    "HOMEPAGE_BANNER",
    "CATEGORY_IMAGE",
    "CITY_IMAGE",
    "BLOG_COVER",
    "GUIDE_IMAGE",
    "CMS_CONTENT_IMAGE",
    "USER_AVATAR",
    "AGENCY_LOGO",
    "BUILDER_LOGO",
    "BRAND_LOGO",
    "FAVICON",
    "PRIVATE_VERIFICATION_DOC",
    "OTHER_DOCUMENT"
  ],
  "MediaVisibility": [
    "PUBLIC",
    "PRIVATE",
    "AUTHENTICATED",
    "ORGANIZATION"
  ],
  "MediaAssetStatus": [
    "PENDING_UPLOAD",
    "PROCESSING",
    "AVAILABLE",
    "FAILED",
    "QUARANTINED",
    "DELETION_PENDING",
    "ARCHIVED"
  ],
  "MediaFolderScope": [
    "GLOBAL_CMS",
    "PROPERTY",
    "USER",
    "AGENCY",
    "PRIVATE_VERIFICATION"
  ],
  "MediaReferenceEntityType": [
    "PROPERTY_MEDIA",
    "CMS_SECTION",
    "CMS_PAGE_SEO",
    "EDITORIAL_ARTICLE_COVER",
    "EDITORIAL_ARTICLE_BLOCK",
    "TAXONOMY_CATEGORY",
    "TAXONOMY_PROPERTY_TYPE",
    "USER_AVATAR",
    "ORGANIZATION_LOGO",
    "BRANDING_CONFIG",
    "VERIFICATION_DOCUMENT"
  ]
} as const;

export interface RelationMeta {
  side: "owning" | "inverse";
  targetModel: string;
  isList: boolean;
  localFields: string[];
  targetFields: string[];
  onDelete: string;
  inverseField: string | null;
}

export interface FieldMeta {
  name: string;
  type: string;
  isList: boolean;
  isOptional: boolean;
  isId: boolean;
  isUnique: boolean;
  isUpdatedAt: boolean;
  defaultKind: "cuid" | "now" | "autoincrement" | "literal" | null;
  defaultVal?: unknown;
  isModelRelation: boolean;
  isEnum: boolean;
  relationMeta?: RelationMeta;
}

export interface ModelMeta {
  name: string;
  delegateName: string;
  fields: Record<string, FieldMeta>;
  uniques: string[][];
  indexes: string[][];
}

export const SCHEMA_MODELS: Record<string, ModelMeta> = {
  "User": {
    "name": "User",
    "delegateName": "user",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "email": {
        "name": "email",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "phone": {
        "name": "phone",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "fullName": {
        "name": "fullName",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "avatarUrl": {
        "name": "avatarUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "passwordHash": {
        "name": "passwordHash",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "roles": {
        "name": "roles",
        "type": "PlatformRole",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "[BUYER]",
        "isModelRelation": false,
        "isEnum": true
      },
      "status": {
        "name": "status",
        "type": "AccountStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PENDING_VERIFICATION",
        "isModelRelation": false,
        "isEnum": true
      },
      "emailVerifiedAt": {
        "name": "emailVerifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "phoneVerifiedAt": {
        "name": "phoneVerifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "kycVerifiedAt": {
        "name": "kycVerifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastLoginAt": {
        "name": "lastLoginAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "deletedAt": {
        "name": "deletedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "memberships": {
        "name": "memberships",
        "type": "OrganizationMembership",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "OrganizationMembership",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "ownedProperties": {
        "name": "ownedProperties",
        "type": "Property",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Property",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "ownerId"
          ],
          "onDelete": "Restrict",
          "inverseField": "owner"
        }
      },
      "listedProperties": {
        "name": "listedProperties",
        "type": "Property",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Property",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "listedById"
          ],
          "onDelete": "Restrict",
          "inverseField": "listedBy"
        }
      },
      "sentEnquiries": {
        "name": "sentEnquiries",
        "type": "Enquiry",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Enquiry",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "senderId"
          ],
          "onDelete": "SetNull",
          "inverseField": "sender"
        }
      },
      "receivedEnquiries": {
        "name": "receivedEnquiries",
        "type": "Enquiry",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Enquiry",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "recipientUserId"
          ],
          "onDelete": "SetNull",
          "inverseField": "recipientUser"
        }
      },
      "visitorSiteVisits": {
        "name": "visitorSiteVisits",
        "type": "SiteVisit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SiteVisit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "visitorId"
          ],
          "onDelete": "Cascade",
          "inverseField": "visitor"
        }
      },
      "agentSiteVisits": {
        "name": "agentSiteVisits",
        "type": "SiteVisit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SiteVisit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedAgentId"
          ],
          "onDelete": "SetNull",
          "inverseField": "assignedAgent"
        }
      },
      "savedProperties": {
        "name": "savedProperties",
        "type": "SavedProperty",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SavedProperty",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "savedSearches": {
        "name": "savedSearches",
        "type": "SavedSearch",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SavedSearch",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "subscriptions": {
        "name": "subscriptions",
        "type": "Subscription",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Subscription",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Restrict",
          "inverseField": "user"
        }
      },
      "payments": {
        "name": "payments",
        "type": "Payment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Payment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Restrict",
          "inverseField": "user"
        }
      },
      "notifications": {
        "name": "notifications",
        "type": "Notification",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Notification",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "auditLogs": {
        "name": "auditLogs",
        "type": "AuditLog",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "AuditLog",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "actorId"
          ],
          "onDelete": "SetNull",
          "inverseField": "actor"
        }
      },
      "cmsPagesCreated": {
        "name": "cmsPagesCreated",
        "type": "CmsPage",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsPage",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "createdById"
          ],
          "onDelete": "SetNull",
          "inverseField": "createdBy"
        }
      },
      "cmsPagesUpdated": {
        "name": "cmsPagesUpdated",
        "type": "CmsPage",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsPage",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "updatedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "updatedBy"
        }
      },
      "cmsRevisions": {
        "name": "cmsRevisions",
        "type": "CmsRevision",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsRevision",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "createdById"
          ],
          "onDelete": "SetNull",
          "inverseField": "createdBy"
        }
      },
      "cmsAssets": {
        "name": "cmsAssets",
        "type": "CmsAsset",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsAsset",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "uploadedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "uploadedBy"
        }
      },
      "cmsSettingsUpdates": {
        "name": "cmsSettingsUpdates",
        "type": "CmsSiteSettings",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsSiteSettings",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "updatedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "updatedBy"
        }
      },
      "cmsMenuUpdates": {
        "name": "cmsMenuUpdates",
        "type": "CmsNavigationMenu",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsNavigationMenu",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "updatedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "updatedBy"
        }
      },
      "searchConfigRevisions": {
        "name": "searchConfigRevisions",
        "type": "SearchConfigRevision",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SearchConfigRevision",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "actorId"
          ],
          "onDelete": "SetNull",
          "inverseField": "actor"
        }
      },
      "roleAssignments": {
        "name": "roleAssignments",
        "type": "RoleAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "RoleAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "roleGrants": {
        "name": "roleGrants",
        "type": "RoleAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "RoleAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "assignedBy"
        }
      },
      "profile": {
        "name": "profile",
        "type": "UserProfile",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "UserProfile",
          "isList": false,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "ownerProfile": {
        "name": "ownerProfile",
        "type": "OwnerProfile",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "OwnerProfile",
          "isList": false,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "brokerProfile": {
        "name": "brokerProfile",
        "type": "BrokerProfile",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "BrokerProfile",
          "isList": false,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "builderProfile": {
        "name": "builderProfile",
        "type": "BuilderProfile",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "BuilderProfile",
          "isList": false,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "businessReviews": {
        "name": "businessReviews",
        "type": "BusinessVerification",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "BusinessVerification",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "reviewedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "reviewedBy"
        }
      },
      "businessVerification": {
        "name": "businessVerification",
        "type": "BusinessVerification",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "BusinessVerification",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "authSessions": {
        "name": "authSessions",
        "type": "AuthenticationSession",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "AuthenticationSession",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "authTokens": {
        "name": "authTokens",
        "type": "AuthToken",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "AuthToken",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "notificationPreferences": {
        "name": "notificationPreferences",
        "type": "UserNotificationPreference",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "UserNotificationPreference",
          "isList": false,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "Cascade",
          "inverseField": "user"
        }
      },
      "propertyModerationActions": {
        "name": "propertyModerationActions",
        "type": "PropertyModerationHistory",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyModerationHistory",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "actorId"
          ],
          "onDelete": "SetNull",
          "inverseField": "actor"
        }
      },
      "propertyStatusChanges": {
        "name": "propertyStatusChanges",
        "type": "PropertyStatusHistory",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyStatusHistory",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "changedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "changedBy"
        }
      },
      "agenciesCreated": {
        "name": "agenciesCreated",
        "type": "Organization",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Organization",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "createdByUserId"
          ],
          "onDelete": "SetNull",
          "inverseField": "createdBy"
        }
      },
      "agenciesReviewed": {
        "name": "agenciesReviewed",
        "type": "Organization",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Organization",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "reviewedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "reviewedBy"
        }
      },
      "agencyInvitationsSent": {
        "name": "agencyInvitationsSent",
        "type": "OrganizationInvitation",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "OrganizationInvitation",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "invitedByUserId"
          ],
          "onDelete": "Restrict",
          "inverseField": "invitedBy"
        }
      },
      "propertyAssignmentsReceived": {
        "name": "propertyAssignmentsReceived",
        "type": "PropertyAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedToUserId"
          ],
          "onDelete": "Cascade",
          "inverseField": "assignedTo"
        }
      },
      "propertyAssignmentsGranted": {
        "name": "propertyAssignmentsGranted",
        "type": "PropertyAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedByUserId"
          ],
          "onDelete": "Restrict",
          "inverseField": "assignedBy"
        }
      },
      "enquiryAssignmentsReceived": {
        "name": "enquiryAssignmentsReceived",
        "type": "EnquiryAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EnquiryAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedToUserId"
          ],
          "onDelete": "Cascade",
          "inverseField": "assignedTo"
        }
      },
      "enquiryAssignmentsGranted": {
        "name": "enquiryAssignmentsGranted",
        "type": "EnquiryAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EnquiryAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedByUserId"
          ],
          "onDelete": "Restrict",
          "inverseField": "assignedBy"
        }
      },
      "leadsAsAdvertiser": {
        "name": "leadsAsAdvertiser",
        "type": "Lead",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Lead",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "advertiserUserId"
          ],
          "onDelete": "SetNull",
          "inverseField": "advertiserUser"
        }
      },
      "leadsAssigned": {
        "name": "leadsAssigned",
        "type": "Lead",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Lead",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedAgentId"
          ],
          "onDelete": "SetNull",
          "inverseField": "assignedAgent"
        }
      },
      "leadActivities": {
        "name": "leadActivities",
        "type": "LeadActivity",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LeadActivity",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "actorId"
          ],
          "onDelete": "SetNull",
          "inverseField": "actor"
        }
      },
      "leadNotesAuthored": {
        "name": "leadNotesAuthored",
        "type": "LeadNote",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LeadNote",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "authorId"
          ],
          "onDelete": "Cascade",
          "inverseField": "author"
        }
      },
      "leadFollowUpsAssigned": {
        "name": "leadFollowUpsAssigned",
        "type": "LeadFollowUp",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LeadFollowUp",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedToUserId"
          ],
          "onDelete": "Cascade",
          "inverseField": "assignedTo"
        }
      },
      "leadFollowUpsCreated": {
        "name": "leadFollowUpsCreated",
        "type": "LeadFollowUp",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LeadFollowUp",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "createdByUserId"
          ],
          "onDelete": "Cascade",
          "inverseField": "createdBy"
        }
      },
      "siteVisitsResponded": {
        "name": "siteVisitsResponded",
        "type": "SiteVisit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SiteVisit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "respondedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "respondedBy"
        }
      },
      "contactConsents": {
        "name": "contactConsents",
        "type": "ContactConsentRecord",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "ContactConsentRecord",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "SetNull",
          "inverseField": "user"
        }
      },
      "contactReveals": {
        "name": "contactReveals",
        "type": "ContactRevealLog",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "ContactRevealLog",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "viewerUserId"
          ],
          "onDelete": "SetNull",
          "inverseField": "viewerUser"
        }
      },
      "crmSettingsUpdates": {
        "name": "crmSettingsUpdates",
        "type": "CrmPlatformSettings",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CrmPlatformSettings",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "updatedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "updatedBy"
        }
      },
      "editorialArticlesAuthored": {
        "name": "editorialArticlesAuthored",
        "type": "EditorialArticle",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EditorialArticle",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "authorId"
          ],
          "onDelete": "SetNull",
          "inverseField": "author"
        }
      },
      "editorialRevisionsCreated": {
        "name": "editorialRevisionsCreated",
        "type": "EditorialRevision",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EditorialRevision",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "createdById"
          ],
          "onDelete": "SetNull",
          "inverseField": "createdBy"
        }
      },
      "supportTicketsSubmitted": {
        "name": "supportTicketsSubmitted",
        "type": "SupportTicket",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SupportTicket",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "userId"
          ],
          "onDelete": "SetNull",
          "inverseField": "user"
        }
      },
      "supportTicketsAssigned": {
        "name": "supportTicketsAssigned",
        "type": "SupportTicket",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SupportTicket",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assignedAdminId"
          ],
          "onDelete": "SetNull",
          "inverseField": "assignedAdmin"
        }
      },
      "supportTicketRepliesAuthored": {
        "name": "supportTicketRepliesAuthored",
        "type": "SupportTicketReply",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SupportTicketReply",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "authorId"
          ],
          "onDelete": "SetNull",
          "inverseField": "author"
        }
      },
      "cmsRedirectsCreated": {
        "name": "cmsRedirectsCreated",
        "type": "CmsRedirect",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsRedirect",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "createdById"
          ],
          "onDelete": "SetNull",
          "inverseField": "createdBy"
        }
      },
      "ownedCmsAssets": {
        "name": "ownedCmsAssets",
        "type": "CmsAsset",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsAsset",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "ownerUserId"
          ],
          "onDelete": "SetNull",
          "inverseField": "ownerUser"
        }
      },
      "mediaFoldersOwned": {
        "name": "mediaFoldersOwned",
        "type": "MediaFolder",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "MediaFolder",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "ownerUserId"
          ],
          "onDelete": "SetNull",
          "inverseField": "ownerUser"
        }
      },
      "mediaSettingsUpdates": {
        "name": "mediaSettingsUpdates",
        "type": "MediaPlatformSettings",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "MediaPlatformSettings",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "updatedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "updatedBy"
        }
      },
      "brandingConfigUpdates": {
        "name": "brandingConfigUpdates",
        "type": "BrandingConfiguration",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "BrandingConfiguration",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "updatedById"
          ],
          "onDelete": "SetNull",
          "inverseField": "updatedBy"
        }
      }
    },
    "uniques": [
      [
        "email"
      ],
      [
        "phone"
      ]
    ],
    "indexes": [
      [
        "email"
      ],
      [
        "phone"
      ],
      [
        "status",
        "deletedAt"
      ]
    ]
  },
  "RoleAssignment": {
    "name": "RoleAssignment",
    "delegateName": "roleAssignment",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "role": {
        "name": "role",
        "type": "PlatformRole",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "status": {
        "name": "status",
        "type": "RoleAssignmentStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "ACTIVE",
        "isModelRelation": false,
        "isEnum": true
      },
      "assignedById": {
        "name": "assignedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assignedAt": {
        "name": "assignedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "revokedAt": {
        "name": "revokedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "roleAssignments"
        }
      },
      "assignedBy": {
        "name": "assignedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "roleGrants"
        }
      }
    },
    "uniques": [
      [
        "userId",
        "role"
      ]
    ],
    "indexes": [
      [
        "userId",
        "status"
      ],
      [
        "role",
        "status"
      ]
    ]
  },
  "UserProfile": {
    "name": "UserProfile",
    "delegateName": "userProfile",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "accountType": {
        "name": "accountType",
        "type": "AccountType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "BUYER",
        "isModelRelation": false,
        "isEnum": true
      },
      "preferredCity": {
        "name": "preferredCity",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "termsAcceptedAt": {
        "name": "termsAcceptedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "profile"
        }
      }
    },
    "uniques": [
      [
        "userId"
      ]
    ],
    "indexes": []
  },
  "OwnerProfile": {
    "name": "OwnerProfile",
    "delegateName": "ownerProfile",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "preferredCity": {
        "name": "preferredCity",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "ownershipType": {
        "name": "ownershipType",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publicIdentifier": {
        "name": "publicIdentifier",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayName": {
        "name": "displayName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "bio": {
        "name": "bio",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publicContactPreference": {
        "name": "publicContactPreference",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "ENQUIRY_AND_PHONE",
        "isModelRelation": false,
        "isEnum": false
      },
      "showPublicProfile": {
        "name": "showPublicProfile",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "ownerProfile"
        }
      }
    },
    "uniques": [
      [
        "userId"
      ],
      [
        "publicIdentifier"
      ]
    ],
    "indexes": []
  },
  "BrokerProfile": {
    "name": "BrokerProfile",
    "delegateName": "brokerProfile",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "agencyName": {
        "name": "agencyName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "businessEmail": {
        "name": "businessEmail",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "businessPhone": {
        "name": "businessPhone",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "city": {
        "name": "city",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reraRegistrationNo": {
        "name": "reraRegistrationNo",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayName": {
        "name": "displayName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publicIdentifier": {
        "name": "publicIdentifier",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "bio": {
        "name": "bio",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "operatingAreas": {
        "name": "operatingAreas",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": [],
        "isModelRelation": false,
        "isEnum": false
      },
      "publicContactPreference": {
        "name": "publicContactPreference",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "ENQUIRY_AND_PHONE",
        "isModelRelation": false,
        "isEnum": false
      },
      "showPublicProfile": {
        "name": "showPublicProfile",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "verifiedAt": {
        "name": "verifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "brokerProfile"
        }
      }
    },
    "uniques": [
      [
        "userId"
      ],
      [
        "publicIdentifier"
      ]
    ],
    "indexes": []
  },
  "BuilderProfile": {
    "name": "BuilderProfile",
    "delegateName": "builderProfile",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "companyName": {
        "name": "companyName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "authorizedRepresentative": {
        "name": "authorizedRepresentative",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "companyEmail": {
        "name": "companyEmail",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "contactPhone": {
        "name": "contactPhone",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "registeredBusinessName": {
        "name": "registeredBusinessName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "operatingCities": {
        "name": "operatingCities",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reraRegistrationNo": {
        "name": "reraRegistrationNo",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "verifiedAt": {
        "name": "verifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "builderProfile"
        }
      }
    },
    "uniques": [
      [
        "userId"
      ]
    ],
    "indexes": []
  },
  "BusinessVerification": {
    "name": "BusinessVerification",
    "delegateName": "businessVerification",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "type": {
        "name": "type",
        "type": "BusinessVerificationType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "status": {
        "name": "status",
        "type": "BusinessVerificationStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "NOT_SUBMITTED",
        "isModelRelation": false,
        "isEnum": true
      },
      "details": {
        "name": "details",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "submittedAt": {
        "name": "submittedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reviewedAt": {
        "name": "reviewedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reviewedById": {
        "name": "reviewedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "decisionReason": {
        "name": "decisionReason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "businessVerification"
        }
      },
      "reviewedBy": {
        "name": "reviewedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "reviewedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "businessReviews"
        }
      }
    },
    "uniques": [
      [
        "userId",
        "type"
      ]
    ],
    "indexes": [
      [
        "type",
        "status",
        "submittedAt"
      ],
      [
        "reviewedById",
        "reviewedAt"
      ]
    ]
  },
  "AuthenticationSession": {
    "name": "AuthenticationSession",
    "delegateName": "authenticationSession",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "tokenHash": {
        "name": "tokenHash",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "activeRole": {
        "name": "activeRole",
        "type": "PlatformRole",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "BUYER",
        "isModelRelation": false,
        "isEnum": true
      },
      "persistent": {
        "name": "persistent",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "expiresAt": {
        "name": "expiresAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastSeenAt": {
        "name": "lastSeenAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "userAgent": {
        "name": "userAgent",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "revokedAt": {
        "name": "revokedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "authSessions"
        }
      }
    },
    "uniques": [
      [
        "tokenHash"
      ]
    ],
    "indexes": [
      [
        "userId",
        "revokedAt",
        "expiresAt"
      ],
      [
        "expiresAt"
      ]
    ]
  },
  "AuthToken": {
    "name": "AuthToken",
    "delegateName": "authToken",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "purpose": {
        "name": "purpose",
        "type": "AuthTokenPurpose",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "tokenHash": {
        "name": "tokenHash",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "targetValue": {
        "name": "targetValue",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "expiresAt": {
        "name": "expiresAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "consumedAt": {
        "name": "consumedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "authTokens"
        }
      }
    },
    "uniques": [
      [
        "tokenHash"
      ]
    ],
    "indexes": [
      [
        "userId",
        "purpose",
        "consumedAt"
      ],
      [
        "expiresAt"
      ]
    ]
  },
  "AuthRateLimitBucket": {
    "name": "AuthRateLimitBucket",
    "delegateName": "authRateLimitBucket",
    "fields": {
      "key": {
        "name": "key",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "windowStartedAt": {
        "name": "windowStartedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "attempts": {
        "name": "attempts",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "blockedUntil": {
        "name": "blockedUntil",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [],
    "indexes": [
      [
        "blockedUntil"
      ],
      [
        "updatedAt"
      ]
    ]
  },
  "UserNotificationPreference": {
    "name": "UserNotificationPreference",
    "delegateName": "userNotificationPreference",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "emailEnquiries": {
        "name": "emailEnquiries",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "emailSavedSearches": {
        "name": "emailSavedSearches",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "productUpdates": {
        "name": "productUpdates",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "securityAlerts": {
        "name": "securityAlerts",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "inAppProperties": {
        "name": "inAppProperties",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "emailProperties": {
        "name": "emailProperties",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "smsProperties": {
        "name": "smsProperties",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "whatsappProperties": {
        "name": "whatsappProperties",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "inAppEnquiriesLeads": {
        "name": "inAppEnquiriesLeads",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "smsEnquiriesLeads": {
        "name": "smsEnquiriesLeads",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "whatsappEnquiriesLeads": {
        "name": "whatsappEnquiriesLeads",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "inAppSiteVisits": {
        "name": "inAppSiteVisits",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "emailSiteVisits": {
        "name": "emailSiteVisits",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "smsSiteVisits": {
        "name": "smsSiteVisits",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "whatsappSiteVisits": {
        "name": "whatsappSiteVisits",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "inAppFollowUps": {
        "name": "inAppFollowUps",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "emailFollowUps": {
        "name": "emailFollowUps",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "smsFollowUps": {
        "name": "smsFollowUps",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "whatsappFollowUps": {
        "name": "whatsappFollowUps",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "inAppSavedSearches": {
        "name": "inAppSavedSearches",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "smsSavedSearches": {
        "name": "smsSavedSearches",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "whatsappSavedSearches": {
        "name": "whatsappSavedSearches",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "inAppSupport": {
        "name": "inAppSupport",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "emailSupport": {
        "name": "emailSupport",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "inAppAgency": {
        "name": "inAppAgency",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "emailAgency": {
        "name": "emailAgency",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "digestFrequency": {
        "name": "digestFrequency",
        "type": "SearchAlertFrequency",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "DAILY",
        "isModelRelation": false,
        "isEnum": true
      },
      "quietHoursEnabled": {
        "name": "quietHoursEnabled",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "quietHoursStart": {
        "name": "quietHoursStart",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "22:00",
        "isModelRelation": false,
        "isEnum": false
      },
      "quietHoursEnd": {
        "name": "quietHoursEnd",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "08:00",
        "isModelRelation": false,
        "isEnum": false
      },
      "timezone": {
        "name": "timezone",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Asia/Kolkata",
        "isModelRelation": false,
        "isEnum": false
      },
      "preferredLocale": {
        "name": "preferredLocale",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "en-IN",
        "isModelRelation": false,
        "isEnum": false
      },
      "marketingOptIn": {
        "name": "marketingOptIn",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "notificationPreferences"
        }
      }
    },
    "uniques": [
      [
        "userId"
      ]
    ],
    "indexes": []
  },
  "Organization": {
    "name": "Organization",
    "delegateName": "organization",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publicIdentifier": {
        "name": "publicIdentifier",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "legalName": {
        "name": "legalName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "type": {
        "name": "type",
        "type": "OrganizationType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "status": {
        "name": "status",
        "type": "OrganizationStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PENDING_VERIFICATION",
        "isModelRelation": false,
        "isEnum": true
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "logoUrl": {
        "name": "logoUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "logoAssetId": {
        "name": "logoAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "websiteUrl": {
        "name": "websiteUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "contactEmail": {
        "name": "contactEmail",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "contactPhone": {
        "name": "contactPhone",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reraRegistrationNo": {
        "name": "reraRegistrationNo",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "gstin": {
        "name": "gstin",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "panNumber": {
        "name": "panNumber",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "headquartersCity": {
        "name": "headquartersCity",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "address": {
        "name": "address",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "establishedYear": {
        "name": "establishedYear",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdByUserId": {
        "name": "createdByUserId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reviewedById": {
        "name": "reviewedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reviewedAt": {
        "name": "reviewedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "verificationReason": {
        "name": "verificationReason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "verifiedAt": {
        "name": "verifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "deletedAt": {
        "name": "deletedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdBy": {
        "name": "createdBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "createdByUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "agenciesCreated"
        }
      },
      "reviewedBy": {
        "name": "reviewedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "reviewedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "agenciesReviewed"
        }
      },
      "memberships": {
        "name": "memberships",
        "type": "OrganizationMembership",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "OrganizationMembership",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "Cascade",
          "inverseField": "organization"
        }
      },
      "invitations": {
        "name": "invitations",
        "type": "OrganizationInvitation",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "OrganizationInvitation",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "Cascade",
          "inverseField": "organization"
        }
      },
      "properties": {
        "name": "properties",
        "type": "Property",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Property",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "SetNull",
          "inverseField": "organization"
        }
      },
      "propertyAssignments": {
        "name": "propertyAssignments",
        "type": "PropertyAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "Cascade",
          "inverseField": "organization"
        }
      },
      "projects": {
        "name": "projects",
        "type": "Project",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Project",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "Restrict",
          "inverseField": "organization"
        }
      },
      "enquiries": {
        "name": "enquiries",
        "type": "Enquiry",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Enquiry",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "SetNull",
          "inverseField": "organization"
        }
      },
      "enquiryAssignments": {
        "name": "enquiryAssignments",
        "type": "EnquiryAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EnquiryAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "Cascade",
          "inverseField": "organization"
        }
      },
      "leads": {
        "name": "leads",
        "type": "Lead",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Lead",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "SetNull",
          "inverseField": "organization"
        }
      },
      "subscriptions": {
        "name": "subscriptions",
        "type": "Subscription",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Subscription",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "Restrict",
          "inverseField": "organization"
        }
      },
      "payments": {
        "name": "payments",
        "type": "Payment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Payment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "Restrict",
          "inverseField": "organization"
        }
      },
      "auditLogs": {
        "name": "auditLogs",
        "type": "AuditLog",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "AuditLog",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "organizationId"
          ],
          "onDelete": "SetNull",
          "inverseField": "organization"
        }
      },
      "mediaAssets": {
        "name": "mediaAssets",
        "type": "CmsAsset",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsAsset",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "agencyId"
          ],
          "onDelete": "SetNull",
          "inverseField": "agency"
        }
      },
      "mediaFolders": {
        "name": "mediaFolders",
        "type": "MediaFolder",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "MediaFolder",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "agencyId"
          ],
          "onDelete": "SetNull",
          "inverseField": "agency"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ],
      [
        "publicIdentifier"
      ]
    ],
    "indexes": [
      [
        "type",
        "status",
        "deletedAt"
      ],
      [
        "reraRegistrationNo"
      ]
    ]
  },
  "OrganizationMembership": {
    "name": "OrganizationMembership",
    "delegateName": "organizationMembership",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "role": {
        "name": "role",
        "type": "OrganizationRole",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "AGENT",
        "isModelRelation": false,
        "isEnum": true
      },
      "status": {
        "name": "status",
        "type": "MembershipStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "INVITED",
        "isModelRelation": false,
        "isEnum": true
      },
      "title": {
        "name": "title",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reraAgentNo": {
        "name": "reraAgentNo",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "joinedAt": {
        "name": "joinedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "memberships"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "memberships"
        }
      }
    },
    "uniques": [
      [
        "userId",
        "organizationId"
      ]
    ],
    "indexes": [
      [
        "organizationId",
        "status"
      ],
      [
        "userId",
        "status"
      ]
    ]
  },
  "OrganizationInvitation": {
    "name": "OrganizationInvitation",
    "delegateName": "organizationInvitation",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "inviteeEmail": {
        "name": "inviteeEmail",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "invitedByUserId": {
        "name": "invitedByUserId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "intendedRole": {
        "name": "intendedRole",
        "type": "OrganizationRole",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "AGENT",
        "isModelRelation": false,
        "isEnum": true
      },
      "tokenHash": {
        "name": "tokenHash",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "expiresAt": {
        "name": "expiresAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "acceptedAt": {
        "name": "acceptedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "revokedAt": {
        "name": "revokedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "deliveryStatus": {
        "name": "deliveryStatus",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "invitations"
        }
      },
      "invitedBy": {
        "name": "invitedBy",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "invitedByUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "agencyInvitationsSent"
        }
      }
    },
    "uniques": [
      [
        "tokenHash"
      ]
    ],
    "indexes": [
      [
        "organizationId",
        "expiresAt"
      ],
      [
        "inviteeEmail",
        "acceptedAt",
        "revokedAt"
      ]
    ]
  },
  "PropertyAssignment": {
    "name": "PropertyAssignment",
    "delegateName": "propertyAssignment",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assignedToUserId": {
        "name": "assignedToUserId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assignedByUserId": {
        "name": "assignedByUserId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "note": {
        "name": "note",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "unassignedAt": {
        "name": "unassignedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "unassignedById": {
        "name": "unassignedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "assignments"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "propertyAssignments"
        }
      },
      "assignedTo": {
        "name": "assignedTo",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedToUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "propertyAssignmentsReceived"
        }
      },
      "assignedBy": {
        "name": "assignedBy",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedByUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "propertyAssignmentsGranted"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "propertyId",
        "isActive"
      ],
      [
        "organizationId",
        "assignedToUserId",
        "isActive"
      ]
    ]
  },
  "EnquiryAssignment": {
    "name": "EnquiryAssignment",
    "delegateName": "enquiryAssignment",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "enquiryId": {
        "name": "enquiryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assignedToUserId": {
        "name": "assignedToUserId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assignedByUserId": {
        "name": "assignedByUserId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "note": {
        "name": "note",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "unassignedAt": {
        "name": "unassignedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "enquiry": {
        "name": "enquiry",
        "type": "Enquiry",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Enquiry",
          "isList": false,
          "localFields": [
            "enquiryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "assignments"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "enquiryAssignments"
        }
      },
      "assignedTo": {
        "name": "assignedTo",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedToUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "enquiryAssignmentsReceived"
        }
      },
      "assignedBy": {
        "name": "assignedBy",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedByUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "enquiryAssignmentsGranted"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "enquiryId",
        "isActive"
      ],
      [
        "organizationId",
        "assignedToUserId",
        "isActive"
      ]
    ]
  },
  "Location": {
    "name": "Location",
    "delegateName": "location",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "country": {
        "name": "country",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "IN",
        "isModelRelation": false,
        "isEnum": false
      },
      "state": {
        "name": "state",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "city": {
        "name": "city",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "locality": {
        "name": "locality",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "subLocality": {
        "name": "subLocality",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "pincode": {
        "name": "pincode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "latitude": {
        "name": "latitude",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "longitude": {
        "name": "longitude",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "boundaryGeoJson": {
        "name": "boundaryGeoJson",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPopular": {
        "name": "isPopular",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "cityRefId": {
        "name": "cityRefId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "localityRefId": {
        "name": "localityRefId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "subLocalityRefId": {
        "name": "subLocalityRefId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "cityRef": {
        "name": "cityRef",
        "type": "City",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "City",
          "isList": false,
          "localFields": [
            "cityRefId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "legacyLocations"
        }
      },
      "localityRef": {
        "name": "localityRef",
        "type": "Locality",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Locality",
          "isList": false,
          "localFields": [
            "localityRefId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "legacyLocations"
        }
      },
      "subLocalityRef": {
        "name": "subLocalityRef",
        "type": "SubLocality",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "SubLocality",
          "isList": false,
          "localFields": [
            "subLocalityRefId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "legacyLocations"
        }
      },
      "properties": {
        "name": "properties",
        "type": "Property",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Property",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "locationId"
          ],
          "onDelete": "Restrict",
          "inverseField": "location"
        }
      },
      "projects": {
        "name": "projects",
        "type": "Project",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Project",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "locationId"
          ],
          "onDelete": "Restrict",
          "inverseField": "location"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "city",
        "locality"
      ],
      [
        "city",
        "isPopular"
      ],
      [
        "pincode"
      ],
      [
        "latitude",
        "longitude"
      ],
      [
        "cityRefId"
      ],
      [
        "localityRefId"
      ],
      [
        "subLocalityRefId"
      ]
    ]
  },
  "Project": {
    "name": "Project",
    "delegateName": "project",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "locationId": {
        "name": "locationId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "ProjectStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "DRAFT",
        "isModelRelation": false,
        "isEnum": true
      },
      "possessionStatus": {
        "name": "possessionStatus",
        "type": "PossessionStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "UNDER_CONSTRUCTION",
        "isModelRelation": false,
        "isEnum": true
      },
      "reraRegistrationNo": {
        "name": "reraRegistrationNo",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "totalAreaAcres": {
        "name": "totalAreaAcres",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "totalTowers": {
        "name": "totalTowers",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "totalUnits": {
        "name": "totalUnits",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "priceRangeMin": {
        "name": "priceRangeMin",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "priceRangeMax": {
        "name": "priceRangeMax",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "launchDate": {
        "name": "launchDate",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "possessionDate": {
        "name": "possessionDate",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "brochureUrl": {
        "name": "brochureUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "coverImageUrl": {
        "name": "coverImageUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isFeatured": {
        "name": "isFeatured",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "isVerified": {
        "name": "isVerified",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "deletedAt": {
        "name": "deletedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "projects"
        }
      },
      "location": {
        "name": "location",
        "type": "Location",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Location",
          "isList": false,
          "localFields": [
            "locationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "projects"
        }
      },
      "towers": {
        "name": "towers",
        "type": "Tower",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Tower",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "projectId"
          ],
          "onDelete": "Cascade",
          "inverseField": "project"
        }
      },
      "units": {
        "name": "units",
        "type": "Unit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Unit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "projectId"
          ],
          "onDelete": "Cascade",
          "inverseField": "project"
        }
      },
      "properties": {
        "name": "properties",
        "type": "Property",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Property",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "projectId"
          ],
          "onDelete": "SetNull",
          "inverseField": "project"
        }
      },
      "enquiries": {
        "name": "enquiries",
        "type": "Enquiry",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Enquiry",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "projectId"
          ],
          "onDelete": "SetNull",
          "inverseField": "project"
        }
      },
      "siteVisits": {
        "name": "siteVisits",
        "type": "SiteVisit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SiteVisit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "projectId"
          ],
          "onDelete": "SetNull",
          "inverseField": "project"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "status",
        "isFeatured",
        "deletedAt"
      ],
      [
        "locationId",
        "status"
      ],
      [
        "organizationId"
      ]
    ]
  },
  "Tower": {
    "name": "Tower",
    "delegateName": "tower",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "projectId": {
        "name": "projectId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "totalFloors": {
        "name": "totalFloors",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "totalUnits": {
        "name": "totalUnits",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "possessionStatus": {
        "name": "possessionStatus",
        "type": "PossessionStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "UNDER_CONSTRUCTION",
        "isModelRelation": false,
        "isEnum": true
      },
      "possessionDate": {
        "name": "possessionDate",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "project": {
        "name": "project",
        "type": "Project",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Project",
          "isList": false,
          "localFields": [
            "projectId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "towers"
        }
      },
      "units": {
        "name": "units",
        "type": "Unit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Unit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "towerId"
          ],
          "onDelete": "SetNull",
          "inverseField": "tower"
        }
      }
    },
    "uniques": [
      [
        "projectId",
        "name"
      ]
    ],
    "indexes": [
      [
        "projectId"
      ]
    ]
  },
  "Unit": {
    "name": "Unit",
    "delegateName": "unit",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "projectId": {
        "name": "projectId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "towerId": {
        "name": "towerId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "unitNumber": {
        "name": "unitNumber",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "bhkConfig": {
        "name": "bhkConfig",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "carpetAreaSqft": {
        "name": "carpetAreaSqft",
        "type": "Decimal",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "builtUpAreaSqft": {
        "name": "builtUpAreaSqft",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "superBuiltUpSqft": {
        "name": "superBuiltUpSqft",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "basePrice": {
        "name": "basePrice",
        "type": "Decimal",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "floorNumber": {
        "name": "floorNumber",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "facing": {
        "name": "facing",
        "type": "FacingDirection",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "availabilityStatus": {
        "name": "availabilityStatus",
        "type": "UnitAvailabilityStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "AVAILABLE",
        "isModelRelation": false,
        "isEnum": true
      },
      "floorPlanUrl": {
        "name": "floorPlanUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "project": {
        "name": "project",
        "type": "Project",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Project",
          "isList": false,
          "localFields": [
            "projectId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "units"
        }
      },
      "tower": {
        "name": "tower",
        "type": "Tower",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Tower",
          "isList": false,
          "localFields": [
            "towerId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "units"
        }
      }
    },
    "uniques": [
      [
        "projectId",
        "towerId",
        "unitNumber"
      ]
    ],
    "indexes": [
      [
        "projectId",
        "availabilityStatus"
      ]
    ]
  },
  "Property": {
    "name": "Property",
    "delegateName": "property",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "referenceCode": {
        "name": "referenceCode",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "title": {
        "name": "title",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "transactionType": {
        "name": "transactionType",
        "type": "TransactionType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "category": {
        "name": "category",
        "type": "PropertyCategory",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "propertyType": {
        "name": "propertyType",
        "type": "PropertyType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "status": {
        "name": "status",
        "type": "ListingStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "DRAFT",
        "isModelRelation": false,
        "isEnum": true
      },
      "ownerId": {
        "name": "ownerId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "listedById": {
        "name": "listedById",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "projectId": {
        "name": "projectId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "locationId": {
        "name": "locationId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryDefinitionId": {
        "name": "categoryDefinitionId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyTypeDefinitionId": {
        "name": "propertyTypeDefinitionId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "listingPurposeCode": {
        "name": "listingPurposeCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "fieldSchemaVersion": {
        "name": "fieldSchemaVersion",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "dynamicAttributes": {
        "name": "dynamicAttributes",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "price": {
        "name": "price",
        "type": "Decimal",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "pricePerSqft": {
        "name": "pricePerSqft",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "securityDeposit": {
        "name": "securityDeposit",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "maintenanceMonthly": {
        "name": "maintenanceMonthly",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPriceNegotiable": {
        "name": "isPriceNegotiable",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "bedrooms": {
        "name": "bedrooms",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "bathrooms": {
        "name": "bathrooms",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "balconies": {
        "name": "balconies",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "carpetAreaSqft": {
        "name": "carpetAreaSqft",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "builtUpAreaSqft": {
        "name": "builtUpAreaSqft",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "superBuiltUpAreaSqft": {
        "name": "superBuiltUpAreaSqft",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "plotAreaSqft": {
        "name": "plotAreaSqft",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "floorNumber": {
        "name": "floorNumber",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "totalFloors": {
        "name": "totalFloors",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "coveredParkingCount": {
        "name": "coveredParkingCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "openParkingCount": {
        "name": "openParkingCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "furnishingStatus": {
        "name": "furnishingStatus",
        "type": "FurnishingStatus",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "facing": {
        "name": "facing",
        "type": "FacingDirection",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "possessionStatus": {
        "name": "possessionStatus",
        "type": "PossessionStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "READY_TO_MOVE",
        "isModelRelation": false,
        "isEnum": true
      },
      "availableFrom": {
        "name": "availableFrom",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyAgeYears": {
        "name": "propertyAgeYears",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reraRegistrationNo": {
        "name": "reraRegistrationNo",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isVerified": {
        "name": "isVerified",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "isFeatured": {
        "name": "isFeatured",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "isExclusive": {
        "name": "isExclusive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "expiresAt": {
        "name": "expiresAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "deletedAt": {
        "name": "deletedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "moderationReason": {
        "name": "moderationReason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "moderatedAt": {
        "name": "moderatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "societyName": {
        "name": "societyName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "privateAddress": {
        "name": "privateAddress",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publicLocationSummary": {
        "name": "publicLocationSummary",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "priceFrequency": {
        "name": "priceFrequency",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "contactPreference": {
        "name": "contactPreference",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "advertiserDisplayName": {
        "name": "advertiserDisplayName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "highlightsText": {
        "name": "highlightsText",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": [],
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "submittedAt": {
        "name": "submittedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "pausedAt": {
        "name": "pausedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "pendingRevision": {
        "name": "pendingRevision",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "pendingRevisionSubmittedAt": {
        "name": "pendingRevisionSubmittedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "pendingRevisionNote": {
        "name": "pendingRevisionNote",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "viewsTotal": {
        "name": "viewsTotal",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "uniqueViewsTotal": {
        "name": "uniqueViewsTotal",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "owner": {
        "name": "owner",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "ownerId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "ownedProperties"
        }
      },
      "listedBy": {
        "name": "listedBy",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "listedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "listedProperties"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "properties"
        }
      },
      "project": {
        "name": "project",
        "type": "Project",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Project",
          "isList": false,
          "localFields": [
            "projectId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "properties"
        }
      },
      "location": {
        "name": "location",
        "type": "Location",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Location",
          "isList": false,
          "localFields": [
            "locationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "properties"
        }
      },
      "categoryDefinition": {
        "name": "categoryDefinition",
        "type": "PropertyCategoryDefinition",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyCategoryDefinition",
          "isList": false,
          "localFields": [
            "categoryDefinitionId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "properties"
        }
      },
      "propertyTypeDefinition": {
        "name": "propertyTypeDefinition",
        "type": "PropertyTypeDefinition",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyTypeDefinition",
          "isList": false,
          "localFields": [
            "propertyTypeDefinitionId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "properties"
        }
      },
      "media": {
        "name": "media",
        "type": "PropertyMedia",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyMedia",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "Cascade",
          "inverseField": "property"
        }
      },
      "amenities": {
        "name": "amenities",
        "type": "PropertyAmenity",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false
      },
      "enquiries": {
        "name": "enquiries",
        "type": "Enquiry",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Enquiry",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "SetNull",
          "inverseField": "property"
        }
      },
      "siteVisits": {
        "name": "siteVisits",
        "type": "SiteVisit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SiteVisit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "SetNull",
          "inverseField": "property"
        }
      },
      "savedBy": {
        "name": "savedBy",
        "type": "SavedProperty",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SavedProperty",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "Cascade",
          "inverseField": "property"
        }
      },
      "moderationHistory": {
        "name": "moderationHistory",
        "type": "PropertyModerationHistory",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyModerationHistory",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "Cascade",
          "inverseField": "property"
        }
      },
      "statusHistory": {
        "name": "statusHistory",
        "type": "PropertyStatusHistory",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyStatusHistory",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "Cascade",
          "inverseField": "property"
        }
      },
      "analyticsDaily": {
        "name": "analyticsDaily",
        "type": "PropertyAnalyticsDaily",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyAnalyticsDaily",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "Cascade",
          "inverseField": "property"
        }
      },
      "viewDeduplications": {
        "name": "viewDeduplications",
        "type": "PropertyViewDeduplication",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyViewDeduplication",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "Cascade",
          "inverseField": "property"
        }
      },
      "assignments": {
        "name": "assignments",
        "type": "PropertyAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "Cascade",
          "inverseField": "property"
        }
      },
      "leads": {
        "name": "leads",
        "type": "Lead",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Lead",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "SetNull",
          "inverseField": "property"
        }
      },
      "contactReveals": {
        "name": "contactReveals",
        "type": "ContactRevealLog",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "ContactRevealLog",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyId"
          ],
          "onDelete": "Cascade",
          "inverseField": "property"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ],
      [
        "referenceCode"
      ]
    ],
    "indexes": [
      [
        "status",
        "transactionType",
        "category",
        "deletedAt"
      ],
      [
        "status",
        "isFeatured",
        "publishedAt"
      ],
      [
        "status",
        "deletedAt",
        "isFeatured",
        "publishedAt",
        "createdAt"
      ],
      [
        "status",
        "deletedAt",
        "transactionType",
        "price"
      ],
      [
        "status",
        "submittedAt"
      ],
      [
        "locationId",
        "status",
        "transactionType"
      ],
      [
        "price"
      ],
      [
        "bedrooms",
        "status"
      ],
      [
        "ownerId",
        "status",
        "deletedAt"
      ],
      [
        "organizationId"
      ],
      [
        "categoryDefinitionId"
      ],
      [
        "propertyTypeDefinitionId"
      ]
    ]
  },
  "PropertyMedia": {
    "name": "PropertyMedia",
    "delegateName": "propertyMedia",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assetId": {
        "name": "assetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "url": {
        "name": "url",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "altText": {
        "name": "altText",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "caption": {
        "name": "caption",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "mediaType": {
        "name": "mediaType",
        "type": "MediaType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "IMAGE",
        "isModelRelation": false,
        "isEnum": true
      },
      "mimeType": {
        "name": "mimeType",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sizeBytes": {
        "name": "sizeBytes",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sortOrder": {
        "name": "sortOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPrimary": {
        "name": "isPrimary",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "width": {
        "name": "width",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "height": {
        "name": "height",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "mediaCategory": {
        "name": "mediaCategory",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "floorPlanTitle": {
        "name": "floorPlanTitle",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "floorPlanAreaSqft": {
        "name": "floorPlanAreaSqft",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "moderationStatus": {
        "name": "moderationStatus",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "APPROVED",
        "isModelRelation": false,
        "isEnum": false
      },
      "moderationNote": {
        "name": "moderationNote",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "media"
        }
      },
      "asset": {
        "name": "asset",
        "type": "CmsAsset",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsAsset",
          "isList": false,
          "localFields": [
            "assetId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "propertyMedia"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "propertyId",
        "isPrimary",
        "sortOrder"
      ],
      [
        "propertyId",
        "mediaType",
        "moderationStatus",
        "isPrimary",
        "sortOrder"
      ],
      [
        "assetId"
      ]
    ]
  },
  "PropertyModerationHistory": {
    "name": "PropertyModerationHistory",
    "delegateName": "propertyModerationHistory",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "actorId": {
        "name": "actorId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "action": {
        "name": "action",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "fromStatus": {
        "name": "fromStatus",
        "type": "ListingStatus",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "toStatus": {
        "name": "toStatus",
        "type": "ListingStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "reason": {
        "name": "reason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "notes": {
        "name": "notes",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "moderationHistory"
        }
      },
      "actor": {
        "name": "actor",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "actorId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "propertyModerationActions"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "propertyId",
        "createdAt"
      ],
      [
        "actorId",
        "createdAt"
      ]
    ]
  },
  "PropertyStatusHistory": {
    "name": "PropertyStatusHistory",
    "delegateName": "propertyStatusHistory",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "changedById": {
        "name": "changedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "fromStatus": {
        "name": "fromStatus",
        "type": "ListingStatus",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "toStatus": {
        "name": "toStatus",
        "type": "ListingStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "reason": {
        "name": "reason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "statusHistory"
        }
      },
      "changedBy": {
        "name": "changedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "changedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "propertyStatusChanges"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "propertyId",
        "createdAt"
      ]
    ]
  },
  "PropertyPostingSettings": {
    "name": "PropertyPostingSettings",
    "delegateName": "propertyPostingSettings",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "maxImages": {
        "name": "maxImages",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 15,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxFloorPlans": {
        "name": "maxFloorPlans",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 4,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxVideos": {
        "name": "maxVideos",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 2,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxBrochures": {
        "name": "maxBrochures",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 2,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxImageSizeMb": {
        "name": "maxImageSizeMb",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 8,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxVideoSizeMb": {
        "name": "maxVideoSizeMb",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 50,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxDocumentSizeMb": {
        "name": "maxDocumentSizeMb",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 10,
        "isModelRelation": false,
        "isEnum": false
      },
      "requireCoverImage": {
        "name": "requireCoverImage",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "requireModeration": {
        "name": "requireModeration",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "reReviewOnCriticalEdit": {
        "name": "reReviewOnCriticalEdit",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowPausePublished": {
        "name": "allowPausePublished",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowedPurposes": {
        "name": "allowedPurposes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "[\"BUY\", \"RENT\", \"LEASE\"]",
        "isModelRelation": false,
        "isEnum": false
      },
      "allowedRoles": {
        "name": "allowedRoles",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "[\"OWNER\", \"BROKER\", \"AGENCY_ADMIN\", \"BUILDER\", \"BUILDER_STAFF\"]",
        "isModelRelation": false,
        "isEnum": false
      },
      "submissionGuidance": {
        "name": "submissionGuidance",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "showOwnerAnalytics": {
        "name": "showOwnerAnalytics",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "ownerMaxActiveListings": {
        "name": "ownerMaxActiveListings",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 25,
        "isModelRelation": false,
        "isEnum": false
      },
      "ownerMaxDraftListings": {
        "name": "ownerMaxDraftListings",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 25,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowAgencyCreation": {
        "name": "allowAgencyCreation",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "agencyInvitationExpiryDays": {
        "name": "agencyInvitationExpiryDays",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 7,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxAgencyMembers": {
        "name": "maxAgencyMembers",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 50,
        "isModelRelation": false,
        "isEnum": false
      },
      "requireAgencyVerificationForPosting": {
        "name": "requireAgencyVerificationForPosting",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "showBrokerAnalytics": {
        "name": "showBrokerAnalytics",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [],
    "indexes": []
  },
  "PropertyAnalyticsDaily": {
    "name": "PropertyAnalyticsDaily",
    "delegateName": "propertyAnalyticsDaily",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "date": {
        "name": "date",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "viewsCount": {
        "name": "viewsCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "uniqueViewsCount": {
        "name": "uniqueViewsCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "analyticsDaily"
        }
      }
    },
    "uniques": [
      [
        "propertyId",
        "date"
      ]
    ],
    "indexes": [
      [
        "propertyId",
        "date"
      ]
    ]
  },
  "PropertyViewDeduplication": {
    "name": "PropertyViewDeduplication",
    "delegateName": "propertyViewDeduplication",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "visitorHash": {
        "name": "visitorHash",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "viewDate": {
        "name": "viewDate",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "expiresAt": {
        "name": "expiresAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "viewDeduplications"
        }
      }
    },
    "uniques": [
      [
        "propertyId",
        "visitorHash",
        "viewDate"
      ]
    ],
    "indexes": [
      [
        "expiresAt"
      ]
    ]
  },
  "PropertyAmenity": {
    "name": "PropertyAmenity",
    "delegateName": "propertyAmenity",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "code": {
        "name": "code",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "category": {
        "name": "category",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "iconName": {
        "name": "iconName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "properties": {
        "name": "properties",
        "type": "Property",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false
      }
    },
    "uniques": [
      [
        "code"
      ]
    ],
    "indexes": [
      [
        "category"
      ]
    ]
  },
  "Enquiry": {
    "name": "Enquiry",
    "delegateName": "enquiry",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "projectId": {
        "name": "projectId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "senderId": {
        "name": "senderId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "recipientUserId": {
        "name": "recipientUserId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "guestName": {
        "name": "guestName",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "guestEmail": {
        "name": "guestEmail",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "guestPhone": {
        "name": "guestPhone",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "message": {
        "name": "message",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "intent": {
        "name": "intent",
        "type": "EnquiryIntent",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "BUY_ENQUIRY",
        "isModelRelation": false,
        "isEnum": true
      },
      "status": {
        "name": "status",
        "type": "EnquiryStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "NEW",
        "isModelRelation": false,
        "isEnum": true
      },
      "preferredContactMethod": {
        "name": "preferredContactMethod",
        "type": "EnquiryContactMethod",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "ANY",
        "isModelRelation": false,
        "isEnum": true
      },
      "preferredCallbackTime": {
        "name": "preferredCallbackTime",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "idempotencyKey": {
        "name": "idempotencyKey",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "dedupeFingerprint": {
        "name": "dedupeFingerprint",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "consentAccepted": {
        "name": "consentAccepted",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "consentVersion": {
        "name": "consentVersion",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "whatsappOptIn": {
        "name": "whatsappOptIn",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "budgetMinInr": {
        "name": "budgetMinInr",
        "type": "BigInt",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "budgetMaxInr": {
        "name": "budgetMaxInr",
        "type": "BigInt",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "timelineNote": {
        "name": "timelineNote",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "buyerStatusSummary": {
        "name": "buyerStatusSummary",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "source": {
        "name": "source",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "WEB",
        "isModelRelation": false,
        "isEnum": false
      },
      "respondedAt": {
        "name": "respondedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "enquiries"
        }
      },
      "project": {
        "name": "project",
        "type": "Project",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Project",
          "isList": false,
          "localFields": [
            "projectId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "enquiries"
        }
      },
      "sender": {
        "name": "sender",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "senderId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "sentEnquiries"
        }
      },
      "recipientUser": {
        "name": "recipientUser",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "recipientUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "receivedEnquiries"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "enquiries"
        }
      },
      "siteVisits": {
        "name": "siteVisits",
        "type": "SiteVisit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SiteVisit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "enquiryId"
          ],
          "onDelete": "SetNull",
          "inverseField": "enquiry"
        }
      },
      "assignments": {
        "name": "assignments",
        "type": "EnquiryAssignment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EnquiryAssignment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "enquiryId"
          ],
          "onDelete": "Cascade",
          "inverseField": "enquiry"
        }
      },
      "lead": {
        "name": "lead",
        "type": "Lead",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Lead",
          "isList": false,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "enquiryId"
          ],
          "onDelete": "Cascade",
          "inverseField": "enquiry"
        }
      },
      "consents": {
        "name": "consents",
        "type": "ContactConsentRecord",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "ContactConsentRecord",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "enquiryId"
          ],
          "onDelete": "Cascade",
          "inverseField": "enquiry"
        }
      }
    },
    "uniques": [
      [
        "idempotencyKey"
      ]
    ],
    "indexes": [
      [
        "propertyId",
        "status"
      ],
      [
        "projectId",
        "status"
      ],
      [
        "senderId",
        "createdAt"
      ],
      [
        "recipientUserId",
        "status"
      ],
      [
        "organizationId",
        "status"
      ],
      [
        "dedupeFingerprint",
        "createdAt"
      ],
      [
        "createdAt"
      ]
    ]
  },
  "SiteVisit": {
    "name": "SiteVisit",
    "delegateName": "siteVisit",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "projectId": {
        "name": "projectId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "enquiryId": {
        "name": "enquiryId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "leadId": {
        "name": "leadId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "visitorId": {
        "name": "visitorId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assignedAgentId": {
        "name": "assignedAgentId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "respondedById": {
        "name": "respondedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "guestName": {
        "name": "guestName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "guestEmail": {
        "name": "guestEmail",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "guestPhone": {
        "name": "guestPhone",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "scheduledAt": {
        "name": "scheduledAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "scheduledEndAt": {
        "name": "scheduledEndAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "requestedWindow": {
        "name": "requestedWindow",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "timezone": {
        "name": "timezone",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Asia/Kolkata",
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "SiteVisitStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "REQUESTED",
        "isModelRelation": false,
        "isEnum": true
      },
      "visitorNotes": {
        "name": "visitorNotes",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "agentNotes": {
        "name": "agentNotes",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "cancellationReason": {
        "name": "cancellationReason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "outcomeNote": {
        "name": "outcomeNote",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "respondedAt": {
        "name": "respondedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "completedAt": {
        "name": "completedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "cancelledAt": {
        "name": "cancelledAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "siteVisits"
        }
      },
      "project": {
        "name": "project",
        "type": "Project",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Project",
          "isList": false,
          "localFields": [
            "projectId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "siteVisits"
        }
      },
      "enquiry": {
        "name": "enquiry",
        "type": "Enquiry",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Enquiry",
          "isList": false,
          "localFields": [
            "enquiryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "siteVisits"
        }
      },
      "lead": {
        "name": "lead",
        "type": "Lead",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Lead",
          "isList": false,
          "localFields": [
            "leadId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "siteVisits"
        }
      },
      "visitor": {
        "name": "visitor",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "visitorId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "visitorSiteVisits"
        }
      },
      "assignedAgent": {
        "name": "assignedAgent",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedAgentId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "agentSiteVisits"
        }
      },
      "respondedBy": {
        "name": "respondedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "respondedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "siteVisitsResponded"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "visitorId",
        "scheduledAt"
      ],
      [
        "assignedAgentId",
        "scheduledAt"
      ],
      [
        "propertyId",
        "status"
      ],
      [
        "leadId",
        "scheduledAt"
      ],
      [
        "enquiryId"
      ]
    ]
  },
  "Lead": {
    "name": "Lead",
    "delegateName": "lead",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "enquiryId": {
        "name": "enquiryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "projectId": {
        "name": "projectId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "advertiserUserId": {
        "name": "advertiserUserId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assignedAgentId": {
        "name": "assignedAgentId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "EnquiryStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "NEW",
        "isModelRelation": false,
        "isEnum": true
      },
      "priority": {
        "name": "priority",
        "type": "LeadPriority",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "WARM",
        "isModelRelation": false,
        "isEnum": true
      },
      "source": {
        "name": "source",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PROPERTY_DETAIL",
        "isModelRelation": false,
        "isEnum": false
      },
      "qualificationNote": {
        "name": "qualificationNote",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "budgetNote": {
        "name": "budgetNote",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "preferredLocality": {
        "name": "preferredLocality",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "timelineNote": {
        "name": "timelineNote",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "financingStatus": {
        "name": "financingStatus",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "nextFollowUpAt": {
        "name": "nextFollowUpAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastActivityAt": {
        "name": "lastActivityAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "closedAt": {
        "name": "closedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "closeReason": {
        "name": "closeReason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "enquiry": {
        "name": "enquiry",
        "type": "Enquiry",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Enquiry",
          "isList": false,
          "localFields": [
            "enquiryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "lead"
        }
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "leads"
        }
      },
      "advertiserUser": {
        "name": "advertiserUser",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "advertiserUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "leadsAsAdvertiser"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "leads"
        }
      },
      "assignedAgent": {
        "name": "assignedAgent",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedAgentId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "leadsAssigned"
        }
      },
      "activities": {
        "name": "activities",
        "type": "LeadActivity",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LeadActivity",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "leadId"
          ],
          "onDelete": "Cascade",
          "inverseField": "lead"
        }
      },
      "notes": {
        "name": "notes",
        "type": "LeadNote",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LeadNote",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "leadId"
          ],
          "onDelete": "Cascade",
          "inverseField": "lead"
        }
      },
      "followUps": {
        "name": "followUps",
        "type": "LeadFollowUp",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LeadFollowUp",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "leadId"
          ],
          "onDelete": "Cascade",
          "inverseField": "lead"
        }
      },
      "siteVisits": {
        "name": "siteVisits",
        "type": "SiteVisit",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SiteVisit",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "leadId"
          ],
          "onDelete": "SetNull",
          "inverseField": "lead"
        }
      }
    },
    "uniques": [
      [
        "enquiryId"
      ]
    ],
    "indexes": [
      [
        "organizationId",
        "status",
        "lastActivityAt"
      ],
      [
        "advertiserUserId",
        "status",
        "lastActivityAt"
      ],
      [
        "assignedAgentId",
        "status",
        "nextFollowUpAt"
      ],
      [
        "propertyId",
        "status"
      ],
      [
        "nextFollowUpAt"
      ],
      [
        "createdAt"
      ]
    ]
  },
  "LeadActivity": {
    "name": "LeadActivity",
    "delegateName": "leadActivity",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "leadId": {
        "name": "leadId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "actorId": {
        "name": "actorId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "activityType": {
        "name": "activityType",
        "type": "LeadActivityType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "summary": {
        "name": "summary",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "metadata": {
        "name": "metadata",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isBuyerVisible": {
        "name": "isBuyerVisible",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "lead": {
        "name": "lead",
        "type": "Lead",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Lead",
          "isList": false,
          "localFields": [
            "leadId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "activities"
        }
      },
      "actor": {
        "name": "actor",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "actorId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "leadActivities"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "leadId",
        "createdAt"
      ],
      [
        "actorId",
        "createdAt"
      ]
    ]
  },
  "LeadNote": {
    "name": "LeadNote",
    "delegateName": "leadNote",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "leadId": {
        "name": "leadId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "authorId": {
        "name": "authorId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "content": {
        "name": "content",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isInternal": {
        "name": "isInternal",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "editedAt": {
        "name": "editedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lead": {
        "name": "lead",
        "type": "Lead",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Lead",
          "isList": false,
          "localFields": [
            "leadId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "notes"
        }
      },
      "author": {
        "name": "author",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "authorId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "leadNotesAuthored"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "leadId",
        "createdAt"
      ],
      [
        "authorId",
        "createdAt"
      ]
    ]
  },
  "LeadFollowUp": {
    "name": "LeadFollowUp",
    "delegateName": "leadFollowUp",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "leadId": {
        "name": "leadId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assignedToUserId": {
        "name": "assignedToUserId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdByUserId": {
        "name": "createdByUserId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "dueAt": {
        "name": "dueAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "timezone": {
        "name": "timezone",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Asia/Kolkata",
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "FollowUpStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PENDING",
        "isModelRelation": false,
        "isEnum": true
      },
      "note": {
        "name": "note",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "outcome": {
        "name": "outcome",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reminderSentAt": {
        "name": "reminderSentAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "completedAt": {
        "name": "completedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lead": {
        "name": "lead",
        "type": "Lead",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Lead",
          "isList": false,
          "localFields": [
            "leadId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "followUps"
        }
      },
      "assignedTo": {
        "name": "assignedTo",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedToUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "leadFollowUpsAssigned"
        }
      },
      "createdBy": {
        "name": "createdBy",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "createdByUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "leadFollowUpsCreated"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "assignedToUserId",
        "status",
        "dueAt"
      ],
      [
        "leadId",
        "dueAt"
      ],
      [
        "status",
        "dueAt",
        "reminderSentAt"
      ]
    ]
  },
  "ContactConsentRecord": {
    "name": "ContactConsentRecord",
    "delegateName": "contactConsentRecord",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "enquiryId": {
        "name": "enquiryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "purpose": {
        "name": "purpose",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "granted": {
        "name": "granted",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "consentTextVersion": {
        "name": "consentTextVersion",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "consentTextSnapshot": {
        "name": "consentTextSnapshot",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "capturedAt": {
        "name": "capturedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "enquiry": {
        "name": "enquiry",
        "type": "Enquiry",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Enquiry",
          "isList": false,
          "localFields": [
            "enquiryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "consents"
        }
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "contactConsents"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "enquiryId",
        "purpose"
      ],
      [
        "userId",
        "capturedAt"
      ]
    ]
  },
  "ContactRevealLog": {
    "name": "ContactRevealLog",
    "delegateName": "contactRevealLog",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "viewerUserId": {
        "name": "viewerUserId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "channel": {
        "name": "channel",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "BUSINESS_PHONE",
        "isModelRelation": false,
        "isEnum": false
      },
      "revealedAt": {
        "name": "revealedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "contactReveals"
        }
      },
      "viewerUser": {
        "name": "viewerUser",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "viewerUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "contactReveals"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "propertyId",
        "revealedAt"
      ],
      [
        "viewerUserId",
        "revealedAt"
      ]
    ]
  },
  "NotificationOutboxEvent": {
    "name": "NotificationOutboxEvent",
    "delegateName": "notificationOutboxEvent",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "idempotencyKey": {
        "name": "idempotencyKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "notificationId": {
        "name": "notificationId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "channel": {
        "name": "channel",
        "type": "NotificationChannel",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "category": {
        "name": "category",
        "type": "NotificationCategory",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "SYSTEM",
        "isModelRelation": false,
        "isEnum": true
      },
      "priority": {
        "name": "priority",
        "type": "NotificationPriority",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "NORMAL",
        "isModelRelation": false,
        "isEnum": true
      },
      "eventType": {
        "name": "eventType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "recipientEmail": {
        "name": "recipientEmail",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "recipientPhone": {
        "name": "recipientPhone",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "recipientUserId": {
        "name": "recipientUserId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "entityType": {
        "name": "entityType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "entityId": {
        "name": "entityId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "templateCode": {
        "name": "templateCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "templateVersion": {
        "name": "templateVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "payload": {
        "name": "payload",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "OutboxDeliveryStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PENDING",
        "isModelRelation": false,
        "isEnum": true
      },
      "attemptCount": {
        "name": "attemptCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxAttempts": {
        "name": "maxAttempts",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 3,
        "isModelRelation": false,
        "isEnum": false
      },
      "scheduledAt": {
        "name": "scheduledAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "nextAttemptAt": {
        "name": "nextAttemptAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "lockedAt": {
        "name": "lockedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lockedByWorker": {
        "name": "lockedByWorker",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "providerName": {
        "name": "providerName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "providerMessageId": {
        "name": "providerMessageId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "providerResponse": {
        "name": "providerResponse",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "failureCode": {
        "name": "failureCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastError": {
        "name": "lastError",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sentAt": {
        "name": "sentAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "deliveredAt": {
        "name": "deliveredAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "processedAt": {
        "name": "processedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isDemo": {
        "name": "isDemo",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [
      [
        "idempotencyKey"
      ]
    ],
    "indexes": [
      [
        "status",
        "nextAttemptAt"
      ],
      [
        "channel",
        "status",
        "createdAt"
      ],
      [
        "recipientUserId",
        "createdAt"
      ],
      [
        "entityType",
        "entityId"
      ],
      [
        "providerMessageId"
      ]
    ]
  },
  "CrmPlatformSettings": {
    "name": "CrmPlatformSettings",
    "delegateName": "crmPlatformSettings",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "supportedEnquiryTypes": {
        "name": "supportedEnquiryTypes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "[\"BUY_ENQUIRY\", \"RENT_ENQUIRY\", \"CALLBACK_REQUEST\", \"SITE_VISIT_REQUEST\", \"BROCHURE_REQUEST\"]",
        "isModelRelation": false,
        "isEnum": false
      },
      "statusLabels": {
        "name": "statusLabels",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "priorityLabels": {
        "name": "priorityLabels",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultFollowUpHours": {
        "name": "defaultFollowUpHours",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 24,
        "isModelRelation": false,
        "isEnum": false
      },
      "duplicateWindowMinutes": {
        "name": "duplicateWindowMinutes",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 30,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxEnquiriesPerHourPerIp": {
        "name": "maxEnquiriesPerHourPerIp",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 12,
        "isModelRelation": false,
        "isEnum": false
      },
      "siteVisitMinLeadHours": {
        "name": "siteVisitMinLeadHours",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 2,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowGuestEnquiries": {
        "name": "allowGuestEnquiries",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowGuestSiteVisits": {
        "name": "allowGuestSiteVisits",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowOwnerFollowUps": {
        "name": "allowOwnerFollowUps",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowContactReveal": {
        "name": "allowContactReveal",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "enableEmailNotifications": {
        "name": "enableEmailNotifications",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "enableWhatsappNotifications": {
        "name": "enableWhatsappNotifications",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "retentionDays": {
        "name": "retentionDays",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 730,
        "isModelRelation": false,
        "isEnum": false
      },
      "consentTextVersion": {
        "name": "consentTextVersion",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "v1.0",
        "isModelRelation": false,
        "isEnum": false
      },
      "consentTextBody": {
        "name": "consentTextBody",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "I authorize the property advertiser and BhumiSetu to contact me regarding this property enquiry in accordance with BhumiSetu privacy standards.",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedBy": {
        "name": "updatedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "updatedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "crmSettingsUpdates"
        }
      }
    },
    "uniques": [],
    "indexes": []
  },
  "SavedProperty": {
    "name": "SavedProperty",
    "delegateName": "savedProperty",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "notes": {
        "name": "notes",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "savedProperties"
        }
      },
      "property": {
        "name": "property",
        "type": "Property",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Property",
          "isList": false,
          "localFields": [
            "propertyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "savedBy"
        }
      }
    },
    "uniques": [
      [
        "userId",
        "propertyId"
      ]
    ],
    "indexes": [
      [
        "userId",
        "createdAt"
      ]
    ]
  },
  "SavedSearch": {
    "name": "SavedSearch",
    "delegateName": "savedSearch",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "transactionType": {
        "name": "transactionType",
        "type": "TransactionType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "purposeCode": {
        "name": "purposeCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "categorySlug": {
        "name": "categorySlug",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyTypeSlug": {
        "name": "propertyTypeSlug",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "locationSlug": {
        "name": "locationSlug",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "serializedQuery": {
        "name": "serializedQuery",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "filters": {
        "name": "filters",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "alertFrequency": {
        "name": "alertFrequency",
        "type": "SearchAlertFrequency",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "DAILY",
        "isModelRelation": false,
        "isEnum": true
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastNotifiedAt": {
        "name": "lastNotifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "savedSearches"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "userId",
        "isActive"
      ],
      [
        "userId",
        "updatedAt"
      ]
    ]
  },
  "Subscription": {
    "name": "Subscription",
    "delegateName": "subscription",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "planCode": {
        "name": "planCode",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "planName": {
        "name": "planName",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "SubscriptionStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "ACTIVE",
        "isModelRelation": false,
        "isEnum": true
      },
      "activeListingsLimit": {
        "name": "activeListingsLimit",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "featuredListingsLimit": {
        "name": "featuredListingsLimit",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "startsAt": {
        "name": "startsAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "endsAt": {
        "name": "endsAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "autoRenew": {
        "name": "autoRenew",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "cancelledAt": {
        "name": "cancelledAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "subscriptions"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "subscriptions"
        }
      },
      "payments": {
        "name": "payments",
        "type": "Payment",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Payment",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "subscriptionId"
          ],
          "onDelete": "Restrict",
          "inverseField": "subscription"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "userId",
        "status"
      ],
      [
        "organizationId",
        "status"
      ],
      [
        "endsAt",
        "status"
      ]
    ]
  },
  "Payment": {
    "name": "Payment",
    "delegateName": "payment",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "subscriptionId": {
        "name": "subscriptionId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "amount": {
        "name": "amount",
        "type": "Decimal",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "taxAmount": {
        "name": "taxAmount",
        "type": "Decimal",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "totalAmount": {
        "name": "totalAmount",
        "type": "Decimal",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "currency": {
        "name": "currency",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "INR",
        "isModelRelation": false,
        "isEnum": false
      },
      "gateway": {
        "name": "gateway",
        "type": "PaymentGateway",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "RAZORPAY",
        "isModelRelation": false,
        "isEnum": true
      },
      "gatewayOrderId": {
        "name": "gatewayOrderId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "gatewayPaymentId": {
        "name": "gatewayPaymentId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "invoiceNumber": {
        "name": "invoiceNumber",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "PaymentStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "INITIATED",
        "isModelRelation": false,
        "isEnum": true
      },
      "failureReason": {
        "name": "failureReason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "metadata": {
        "name": "metadata",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "paidAt": {
        "name": "paidAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "subscription": {
        "name": "subscription",
        "type": "Subscription",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Subscription",
          "isList": false,
          "localFields": [
            "subscriptionId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "payments"
        }
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "payments"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "payments"
        }
      }
    },
    "uniques": [
      [
        "gatewayOrderId"
      ],
      [
        "gatewayPaymentId"
      ],
      [
        "invoiceNumber"
      ]
    ],
    "indexes": [
      [
        "userId",
        "status"
      ],
      [
        "organizationId",
        "status"
      ],
      [
        "createdAt"
      ]
    ]
  },
  "Notification": {
    "name": "Notification",
    "delegateName": "notification",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "type": {
        "name": "type",
        "type": "NotificationType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "eventKey": {
        "name": "eventKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "SYSTEM_ANNOUNCEMENT",
        "isModelRelation": false,
        "isEnum": false
      },
      "category": {
        "name": "category",
        "type": "NotificationCategory",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "SYSTEM",
        "isModelRelation": false,
        "isEnum": true
      },
      "priority": {
        "name": "priority",
        "type": "NotificationPriority",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "NORMAL",
        "isModelRelation": false,
        "isEnum": true
      },
      "title": {
        "name": "title",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "body": {
        "name": "body",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "actionUrl": {
        "name": "actionUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "relatedEntityType": {
        "name": "relatedEntityType",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "relatedEntityId": {
        "name": "relatedEntityId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "idempotencyKey": {
        "name": "idempotencyKey",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "metadata": {
        "name": "metadata",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isDemo": {
        "name": "isDemo",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "readAt": {
        "name": "readAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "archivedAt": {
        "name": "archivedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "notifications"
        }
      }
    },
    "uniques": [
      [
        "idempotencyKey"
      ]
    ],
    "indexes": [
      [
        "userId",
        "archivedAt",
        "readAt",
        "createdAt"
      ],
      [
        "userId",
        "category",
        "createdAt"
      ],
      [
        "relatedEntityType",
        "relatedEntityId"
      ]
    ]
  },
  "NotificationTemplate": {
    "name": "NotificationTemplate",
    "delegateName": "notificationTemplate",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "templateKey": {
        "name": "templateKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "channel": {
        "name": "channel",
        "type": "NotificationChannel",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "locale": {
        "name": "locale",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "en-IN",
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "category": {
        "name": "category",
        "type": "NotificationCategory",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "SYSTEM",
        "isModelRelation": false,
        "isEnum": true
      },
      "eventKey": {
        "name": "eventKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "subject": {
        "name": "subject",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "heading": {
        "name": "heading",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "bodyTemplate": {
        "name": "bodyTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "ctaLabel": {
        "name": "ctaLabel",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "ctaUrlTemplate": {
        "name": "ctaUrlTemplate",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "supportedVariables": {
        "name": "supportedVariables",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": [],
        "isModelRelation": false,
        "isEnum": false
      },
      "externalTemplateName": {
        "name": "externalTemplateName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "externalApprovalStatus": {
        "name": "externalApprovalStatus",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "LOCAL_ONLY",
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PUBLISHED",
        "isModelRelation": false,
        "isEnum": false
      },
      "draftPayload": {
        "name": "draftPayload",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedVersion": {
        "name": "publishedVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "revisions": {
        "name": "revisions",
        "type": "NotificationTemplateRevision",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "NotificationTemplateRevision",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "templateId"
          ],
          "onDelete": "Cascade",
          "inverseField": "template"
        }
      }
    },
    "uniques": [
      [
        "templateKey",
        "channel",
        "locale"
      ]
    ],
    "indexes": [
      [
        "channel",
        "status"
      ],
      [
        "eventKey"
      ]
    ]
  },
  "NotificationTemplateRevision": {
    "name": "NotificationTemplateRevision",
    "delegateName": "notificationTemplateRevision",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "templateId": {
        "name": "templateId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "event": {
        "name": "event",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "snapshot": {
        "name": "snapshot",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdById": {
        "name": "createdById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "template": {
        "name": "template",
        "type": "NotificationTemplate",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "NotificationTemplate",
          "isList": false,
          "localFields": [
            "templateId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "revisions"
        }
      }
    },
    "uniques": [
      [
        "templateId",
        "version"
      ]
    ],
    "indexes": [
      [
        "templateId",
        "createdAt"
      ]
    ]
  },
  "ScheduledReminder": {
    "name": "ScheduledReminder",
    "delegateName": "scheduledReminder",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "idempotencyKey": {
        "name": "idempotencyKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reminderType": {
        "name": "reminderType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "recipientUserId": {
        "name": "recipientUserId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "relatedEntityType": {
        "name": "relatedEntityType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "relatedEntityId": {
        "name": "relatedEntityId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "scheduledAt": {
        "name": "scheduledAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "timezone": {
        "name": "timezone",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Asia/Kolkata",
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "SCHEDULED",
        "isModelRelation": false,
        "isEnum": false
      },
      "payload": {
        "name": "payload",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "processedAt": {
        "name": "processedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "cancelledAt": {
        "name": "cancelledAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "cancellationReason": {
        "name": "cancellationReason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastError": {
        "name": "lastError",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isDemo": {
        "name": "isDemo",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [
      [
        "idempotencyKey"
      ]
    ],
    "indexes": [
      [
        "status",
        "scheduledAt"
      ],
      [
        "relatedEntityType",
        "relatedEntityId",
        "status"
      ],
      [
        "recipientUserId",
        "status",
        "scheduledAt"
      ]
    ]
  },
  "SavedSearchAlertMatch": {
    "name": "SavedSearchAlertMatch",
    "delegateName": "savedSearchAlertMatch",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "savedSearchId": {
        "name": "savedSearchId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyId": {
        "name": "propertyId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "matchedPrice": {
        "name": "matchedPrice",
        "type": "Decimal",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "notifiedAt": {
        "name": "notifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [
      [
        "savedSearchId",
        "propertyId"
      ]
    ],
    "indexes": [
      [
        "userId",
        "notifiedAt"
      ]
    ]
  },
  "NotificationPlatformSettings": {
    "name": "NotificationPlatformSettings",
    "delegateName": "notificationPlatformSettings",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "enableInApp": {
        "name": "enableInApp",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "enableEmail": {
        "name": "enableEmail",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "enableSms": {
        "name": "enableSms",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "enableWhatsapp": {
        "name": "enableWhatsapp",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "activeEmailProvider": {
        "name": "activeEmailProvider",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "RESEND",
        "isModelRelation": false,
        "isEnum": false
      },
      "activeSmsProvider": {
        "name": "activeSmsProvider",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "MSG91",
        "isModelRelation": false,
        "isEnum": false
      },
      "activeWhatsappProvider": {
        "name": "activeWhatsappProvider",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "META_CLOUD",
        "isModelRelation": false,
        "isEnum": false
      },
      "siteVisitReminderHoursBefore": {
        "name": "siteVisitReminderHoursBefore",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 24,
        "isModelRelation": false,
        "isEnum": false
      },
      "siteVisitDayOfReminderHourIst": {
        "name": "siteVisitDayOfReminderHourIst",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 9,
        "isModelRelation": false,
        "isEnum": false
      },
      "followUpReminderMinutesBefore": {
        "name": "followUpReminderMinutesBefore",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 30,
        "isModelRelation": false,
        "isEnum": false
      },
      "overdueFollowUpEscalationHours": {
        "name": "overdueFollowUpEscalationHours",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 24,
        "isModelRelation": false,
        "isEnum": false
      },
      "listingExpiryReminderDaysBefore": {
        "name": "listingExpiryReminderDaysBefore",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 7,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxOutboxRetries": {
        "name": "maxOutboxRetries",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 3,
        "isModelRelation": false,
        "isEnum": false
      },
      "retryBaseDelaySeconds": {
        "name": "retryBaseDelaySeconds",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 60,
        "isModelRelation": false,
        "isEnum": false
      },
      "workerBatchSize": {
        "name": "workerBatchSize",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 25,
        "isModelRelation": false,
        "isEnum": false
      },
      "workerLeaseSeconds": {
        "name": "workerLeaseSeconds",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 120,
        "isModelRelation": false,
        "isEnum": false
      },
      "pollingIntervalSeconds": {
        "name": "pollingIntervalSeconds",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 25,
        "isModelRelation": false,
        "isEnum": false
      },
      "retentionDays": {
        "name": "retentionDays",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 180,
        "isModelRelation": false,
        "isEnum": false
      },
      "blockDemoExternalDelivery": {
        "name": "blockDemoExternalDelivery",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [],
    "indexes": []
  },
  "AuditLog": {
    "name": "AuditLog",
    "delegateName": "auditLog",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "actorId": {
        "name": "actorId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationId": {
        "name": "organizationId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "action": {
        "name": "action",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "entityType": {
        "name": "entityType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "entityId": {
        "name": "entityId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "previousState": {
        "name": "previousState",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "nextState": {
        "name": "nextState",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "ipAddress": {
        "name": "ipAddress",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "userAgent": {
        "name": "userAgent",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "actor": {
        "name": "actor",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "actorId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "auditLogs"
        }
      },
      "organization": {
        "name": "organization",
        "type": "Organization",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "organizationId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "auditLogs"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "entityType",
        "entityId"
      ],
      [
        "actorId",
        "createdAt"
      ],
      [
        "organizationId",
        "createdAt"
      ],
      [
        "createdAt"
      ]
    ]
  },
  "CmsPage": {
    "name": "CmsPage",
    "delegateName": "cmsPage",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedSlug": {
        "name": "publishedSlug",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "title": {
        "name": "title",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "summary": {
        "name": "summary",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "CmsPageStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "DRAFT",
        "isModelRelation": false,
        "isEnum": true
      },
      "seoTitle": {
        "name": "seoTitle",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "seoDescription": {
        "name": "seoDescription",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "canonicalUrl": {
        "name": "canonicalUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "noIndex": {
        "name": "noIndex",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "draftVersion": {
        "name": "draftVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedVersion": {
        "name": "publishedVersion",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedContent": {
        "name": "publishedContent",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdById": {
        "name": "createdById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sections": {
        "name": "sections",
        "type": "CmsSection",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsSection",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "pageId"
          ],
          "onDelete": "Cascade",
          "inverseField": "page"
        }
      },
      "revisions": {
        "name": "revisions",
        "type": "CmsRevision",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsRevision",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "pageId"
          ],
          "onDelete": "Cascade",
          "inverseField": "page"
        }
      },
      "createdBy": {
        "name": "createdBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "createdById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "cmsPagesCreated"
        }
      },
      "updatedBy": {
        "name": "updatedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "updatedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "cmsPagesUpdated"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ],
      [
        "publishedSlug"
      ]
    ],
    "indexes": [
      [
        "status",
        "updatedAt"
      ],
      [
        "publishedSlug",
        "status"
      ]
    ]
  },
  "CmsSection": {
    "name": "CmsSection",
    "delegateName": "cmsSection",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "pageId": {
        "name": "pageId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "key": {
        "name": "key",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "type": {
        "name": "type",
        "type": "CmsSectionType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "heading": {
        "name": "heading",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "payload": {
        "name": "payload",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sortOrder": {
        "name": "sortOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "isEnabled": {
        "name": "isEnabled",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "assetId": {
        "name": "assetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "page": {
        "name": "page",
        "type": "CmsPage",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsPage",
          "isList": false,
          "localFields": [
            "pageId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "sections"
        }
      },
      "asset": {
        "name": "asset",
        "type": "CmsAsset",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsAsset",
          "isList": false,
          "localFields": [
            "assetId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "sections"
        }
      }
    },
    "uniques": [
      [
        "pageId",
        "key"
      ]
    ],
    "indexes": [
      [
        "pageId",
        "sortOrder"
      ],
      [
        "assetId"
      ]
    ]
  },
  "CmsRevision": {
    "name": "CmsRevision",
    "delegateName": "cmsRevision",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "pageId": {
        "name": "pageId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "revisionNumber": {
        "name": "revisionNumber",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "event": {
        "name": "event",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "snapshot": {
        "name": "snapshot",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdById": {
        "name": "createdById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "page": {
        "name": "page",
        "type": "CmsPage",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsPage",
          "isList": false,
          "localFields": [
            "pageId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "revisions"
        }
      },
      "createdBy": {
        "name": "createdBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "createdById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "cmsRevisions"
        }
      }
    },
    "uniques": [
      [
        "pageId",
        "revisionNumber"
      ]
    ],
    "indexes": [
      [
        "pageId",
        "createdAt"
      ]
    ]
  },
  "CmsSiteSettings": {
    "name": "CmsSiteSettings",
    "delegateName": "cmsSiteSettings",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "draftSettings": {
        "name": "draftSettings",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedSettings": {
        "name": "publishedSettings",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedVersion": {
        "name": "publishedVersion",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedBy": {
        "name": "updatedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "updatedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "cmsSettingsUpdates"
        }
      }
    },
    "uniques": [],
    "indexes": []
  },
  "CmsNavigationMenu": {
    "name": "CmsNavigationMenu",
    "delegateName": "cmsNavigationMenu",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "placement": {
        "name": "placement",
        "type": "CmsMenuPlacement",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "draftItems": {
        "name": "draftItems",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedItems": {
        "name": "publishedItems",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedVersion": {
        "name": "publishedVersion",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedBy": {
        "name": "updatedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "updatedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "cmsMenuUpdates"
        }
      }
    },
    "uniques": [
      [
        "placement"
      ]
    ],
    "indexes": []
  },
  "CmsAsset": {
    "name": "CmsAsset",
    "delegateName": "cmsAsset",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "type": {
        "name": "type",
        "type": "CmsAssetType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "provider": {
        "name": "provider",
        "type": "CmsStorageProvider",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "storageKey": {
        "name": "storageKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "providerAssetId": {
        "name": "providerAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "providerPublicId": {
        "name": "providerPublicId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "publicUrl": {
        "name": "publicUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "thumbnailUrl": {
        "name": "thumbnailUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "originalName": {
        "name": "originalName",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayName": {
        "name": "displayName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "mimeType": {
        "name": "mimeType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "format": {
        "name": "format",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sizeBytes": {
        "name": "sizeBytes",
        "type": "BigInt",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "width": {
        "name": "width",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "height": {
        "name": "height",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "durationSec": {
        "name": "durationSec",
        "type": "Float",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "altText": {
        "name": "altText",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "caption": {
        "name": "caption",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "checksumSha256": {
        "name": "checksumSha256",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "purpose": {
        "name": "purpose",
        "type": "MediaUploadPurpose",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PROPERTY_PHOTO",
        "isModelRelation": false,
        "isEnum": true
      },
      "visibility": {
        "name": "visibility",
        "type": "MediaVisibility",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PUBLIC",
        "isModelRelation": false,
        "isEnum": true
      },
      "status": {
        "name": "status",
        "type": "MediaAssetStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "AVAILABLE",
        "isModelRelation": false,
        "isEnum": true
      },
      "folderId": {
        "name": "folderId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "uploadedById": {
        "name": "uploadedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "ownerUserId": {
        "name": "ownerUserId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "agencyId": {
        "name": "agencyId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "transformations": {
        "name": "transformations",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "licenseSource": {
        "name": "licenseSource",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isDemoAsset": {
        "name": "isDemoAsset",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "failureReason": {
        "name": "failureReason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "archivedAt": {
        "name": "archivedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "deletedAt": {
        "name": "deletedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "uploadedBy": {
        "name": "uploadedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "uploadedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "cmsAssets"
        }
      },
      "ownerUser": {
        "name": "ownerUser",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "ownerUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "ownedCmsAssets"
        }
      },
      "agency": {
        "name": "agency",
        "type": "Organization",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "agencyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "mediaAssets"
        }
      },
      "folder": {
        "name": "folder",
        "type": "MediaFolder",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "MediaFolder",
          "isList": false,
          "localFields": [
            "folderId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "assets"
        }
      },
      "tags": {
        "name": "tags",
        "type": "MediaAssetTag",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "MediaAssetTag",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assetId"
          ],
          "onDelete": "Cascade",
          "inverseField": "asset"
        }
      },
      "references": {
        "name": "references",
        "type": "MediaReference",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "MediaReference",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assetId"
          ],
          "onDelete": "Restrict",
          "inverseField": "asset"
        }
      },
      "sections": {
        "name": "sections",
        "type": "CmsSection",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsSection",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assetId"
          ],
          "onDelete": "Restrict",
          "inverseField": "asset"
        }
      },
      "taxonomyCategories": {
        "name": "taxonomyCategories",
        "type": "PropertyCategoryDefinition",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyCategoryDefinition",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "imageAssetId"
          ],
          "onDelete": "SetNull",
          "inverseField": "imageAsset"
        }
      },
      "taxonomyTypes": {
        "name": "taxonomyTypes",
        "type": "PropertyTypeDefinition",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyTypeDefinition",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "imageAssetId"
          ],
          "onDelete": "SetNull",
          "inverseField": "imageAsset"
        }
      },
      "propertyMedia": {
        "name": "propertyMedia",
        "type": "PropertyMedia",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyMedia",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "assetId"
          ],
          "onDelete": "SetNull",
          "inverseField": "asset"
        }
      },
      "editorialArticles": {
        "name": "editorialArticles",
        "type": "EditorialArticle",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EditorialArticle",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "coverAssetId"
          ],
          "onDelete": "SetNull",
          "inverseField": "coverAsset"
        }
      }
    },
    "uniques": [
      [
        "storageKey"
      ]
    ],
    "indexes": [
      [
        "type",
        "createdAt"
      ],
      [
        "status",
        "visibility",
        "createdAt"
      ],
      [
        "purpose",
        "status"
      ],
      [
        "folderId",
        "status"
      ],
      [
        "ownerUserId",
        "status"
      ],
      [
        "agencyId",
        "status"
      ],
      [
        "checksumSha256"
      ]
    ]
  },
  "MediaFolder": {
    "name": "MediaFolder",
    "delegateName": "mediaFolder",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "parentId": {
        "name": "parentId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "scope": {
        "name": "scope",
        "type": "MediaFolderScope",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "GLOBAL_CMS",
        "isModelRelation": false,
        "isEnum": true
      },
      "ownerUserId": {
        "name": "ownerUserId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "agencyId": {
        "name": "agencyId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sortOrder": {
        "name": "sortOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "isSystem": {
        "name": "isSystem",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "archivedAt": {
        "name": "archivedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "parent": {
        "name": "parent",
        "type": "MediaFolder",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "MediaFolder",
          "isList": false,
          "localFields": [
            "parentId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "children"
        }
      },
      "children": {
        "name": "children",
        "type": "MediaFolder",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "MediaFolder",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "parentId"
          ],
          "onDelete": "SetNull",
          "inverseField": "parent"
        }
      },
      "ownerUser": {
        "name": "ownerUser",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "ownerUserId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "mediaFoldersOwned"
        }
      },
      "agency": {
        "name": "agency",
        "type": "Organization",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Organization",
          "isList": false,
          "localFields": [
            "agencyId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "mediaFolders"
        }
      },
      "assets": {
        "name": "assets",
        "type": "CmsAsset",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "CmsAsset",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "folderId"
          ],
          "onDelete": "SetNull",
          "inverseField": "folder"
        }
      }
    },
    "uniques": [
      [
        "scope",
        "slug",
        "ownerUserId",
        "agencyId"
      ]
    ],
    "indexes": [
      [
        "scope",
        "parentId",
        "sortOrder"
      ],
      [
        "agencyId"
      ],
      [
        "ownerUserId"
      ]
    ]
  },
  "MediaTag": {
    "name": "MediaTag",
    "delegateName": "mediaTag",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "assets": {
        "name": "assets",
        "type": "MediaAssetTag",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "MediaAssetTag",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "tagId"
          ],
          "onDelete": "Cascade",
          "inverseField": "tag"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ]
    ],
    "indexes": []
  },
  "MediaAssetTag": {
    "name": "MediaAssetTag",
    "delegateName": "mediaAssetTag",
    "fields": {
      "assetId": {
        "name": "assetId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "tagId": {
        "name": "tagId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "asset": {
        "name": "asset",
        "type": "CmsAsset",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsAsset",
          "isList": false,
          "localFields": [
            "assetId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "tags"
        }
      },
      "tag": {
        "name": "tag",
        "type": "MediaTag",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "MediaTag",
          "isList": false,
          "localFields": [
            "tagId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "assets"
        }
      }
    },
    "uniques": [
      [
        "assetId",
        "tagId"
      ]
    ],
    "indexes": [
      [
        "tagId"
      ]
    ]
  },
  "MediaReference": {
    "name": "MediaReference",
    "delegateName": "mediaReference",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "assetId": {
        "name": "assetId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "entityType": {
        "name": "entityType",
        "type": "MediaReferenceEntityType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "entityId": {
        "name": "entityId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "fieldKey": {
        "name": "fieldKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "label": {
        "name": "label",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "href": {
        "name": "href",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPublished": {
        "name": "isPublished",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "transformationOverride": {
        "name": "transformationOverride",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "asset": {
        "name": "asset",
        "type": "CmsAsset",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsAsset",
          "isList": false,
          "localFields": [
            "assetId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "references"
        }
      }
    },
    "uniques": [
      [
        "assetId",
        "entityType",
        "entityId",
        "fieldKey"
      ]
    ],
    "indexes": [
      [
        "entityType",
        "entityId"
      ],
      [
        "assetId"
      ]
    ]
  },
  "MediaPlatformSettings": {
    "name": "MediaPlatformSettings",
    "delegateName": "mediaPlatformSettings",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "allowedImageMimes": {
        "name": "allowedImageMimes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "[\"image/jpeg\", \"image/png\", \"image/webp\"]",
        "isModelRelation": false,
        "isEnum": false
      },
      "allowedVideoMimes": {
        "name": "allowedVideoMimes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "[\"video/mp4\", \"video/webm\"]",
        "isModelRelation": false,
        "isEnum": false
      },
      "allowedDocMimes": {
        "name": "allowedDocMimes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "[\"application/pdf\"]",
        "isModelRelation": false,
        "isEnum": false
      },
      "maxImageSizeMb": {
        "name": "maxImageSizeMb",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 8,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxVideoSizeMb": {
        "name": "maxVideoSizeMb",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 50,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxDocSizeMb": {
        "name": "maxDocSizeMb",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 10,
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultImageQuality": {
        "name": "defaultImageQuality",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 82,
        "isModelRelation": false,
        "isEnum": false
      },
      "thumbnailWidthPx": {
        "name": "thumbnailWidthPx",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 400,
        "isModelRelation": false,
        "isEnum": false
      },
      "cardWidthPx": {
        "name": "cardWidthPx",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 800,
        "isModelRelation": false,
        "isEnum": false
      },
      "galleryWidthPx": {
        "name": "galleryWidthPx",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1600,
        "isModelRelation": false,
        "isEnum": false
      },
      "heroWidthPx": {
        "name": "heroWidthPx",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1920,
        "isModelRelation": false,
        "isEnum": false
      },
      "maxConcurrentUploads": {
        "name": "maxConcurrentUploads",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 3,
        "isModelRelation": false,
        "isEnum": false
      },
      "orphanRetentionDays": {
        "name": "orphanRetentionDays",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 30,
        "isModelRelation": false,
        "isEnum": false
      },
      "userUploadQuotaMb": {
        "name": "userUploadQuotaMb",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 500,
        "isModelRelation": false,
        "isEnum": false
      },
      "agencyUploadQuotaMb": {
        "name": "agencyUploadQuotaMb",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 2048,
        "isModelRelation": false,
        "isEnum": false
      },
      "uploadGuidanceText": {
        "name": "uploadGuidanceText",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Upload sharp, landscape architectural photographs without watermarks. Private verification documents are stored strictly offline from public catalogs.",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedBy": {
        "name": "updatedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "updatedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "mediaSettingsUpdates"
        }
      }
    },
    "uniques": [],
    "indexes": []
  },
  "BrandingConfiguration": {
    "name": "BrandingConfiguration",
    "delegateName": "brandingConfiguration",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "primaryLogoAssetId": {
        "name": "primaryLogoAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "primaryLogoUrl": {
        "name": "primaryLogoUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/images/brand/bhumisetu-icon.svg",
        "isModelRelation": false,
        "isEnum": false
      },
      "darkLogoAssetId": {
        "name": "darkLogoAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "darkLogoUrl": {
        "name": "darkLogoUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "headerLogoAssetId": {
        "name": "headerLogoAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "headerLogoUrl": {
        "name": "headerLogoUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/images/brand/bhumisetu-icon.svg",
        "isModelRelation": false,
        "isEnum": false
      },
      "footerLogoAssetId": {
        "name": "footerLogoAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "footerLogoUrl": {
        "name": "footerLogoUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/images/brand/bhumisetu-icon.svg",
        "isModelRelation": false,
        "isEnum": false
      },
      "faviconAssetId": {
        "name": "faviconAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "faviconUrl": {
        "name": "faviconUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/icon.svg?v=bhumisetu1",
        "isModelRelation": false,
        "isEnum": false
      },
      "appleTouchIconAssetId": {
        "name": "appleTouchIconAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "appleTouchIconUrl": {
        "name": "appleTouchIconUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/apple-icon.png?v=bhumisetu1",
        "isModelRelation": false,
        "isEnum": false
      },
      "ogShareImageAssetId": {
        "name": "ogShareImageAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "ogShareImageUrl": {
        "name": "ogShareImageUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/images/marketplace-hero.jpg",
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultPropertyCoverUrl": {
        "name": "defaultPropertyCoverUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/images/categories/residential-apartments.jpg",
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultAvatarUrl": {
        "name": "defaultAvatarUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "draftPayload": {
        "name": "draftPayload",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedVersion": {
        "name": "publishedVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedBy": {
        "name": "updatedBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "updatedById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "brandingConfigUpdates"
        }
      }
    },
    "uniques": [],
    "indexes": []
  },
  "ListingPurpose": {
    "name": "ListingPurpose",
    "delegateName": "listingPurpose",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "code": {
        "name": "code",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "enabled": {
        "name": "enabled",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryPurposes": {
        "name": "categoryPurposes",
        "type": "PropertyCategoryPurpose",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyCategoryPurpose",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "purposeId"
          ],
          "onDelete": "Cascade",
          "inverseField": "purpose"
        }
      },
      "typePurposes": {
        "name": "typePurposes",
        "type": "PropertyTypePurpose",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyTypePurpose",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "purposeId"
          ],
          "onDelete": "Cascade",
          "inverseField": "purpose"
        }
      },
      "searchFilterConfigs": {
        "name": "searchFilterConfigs",
        "type": "SearchFilterConfiguration",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SearchFilterConfiguration",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "purposeId"
          ],
          "onDelete": "Cascade",
          "inverseField": "purpose"
        }
      }
    },
    "uniques": [
      [
        "code"
      ],
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "enabled",
        "displayOrder"
      ]
    ]
  },
  "PropertyCategoryDefinition": {
    "name": "PropertyCategoryDefinition",
    "delegateName": "propertyCategoryDefinition",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "code": {
        "name": "code",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "icon": {
        "name": "icon",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "imageAssetId": {
        "name": "imageAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "imageUrl": {
        "name": "imageUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "legacyCategory": {
        "name": "legacyCategory",
        "type": "PropertyCategory",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "supportsNewProjects": {
        "name": "supportsNewProjects",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "TaxonomyStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "ACTIVE",
        "isModelRelation": false,
        "isEnum": true
      },
      "isVisible": {
        "name": "isVisible",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "imageAsset": {
        "name": "imageAsset",
        "type": "CmsAsset",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsAsset",
          "isList": false,
          "localFields": [
            "imageAssetId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "taxonomyCategories"
        }
      },
      "propertyTypes": {
        "name": "propertyTypes",
        "type": "PropertyTypeDefinition",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyTypeDefinition",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "categoryId"
          ],
          "onDelete": "Restrict",
          "inverseField": "category"
        }
      },
      "contextTypes": {
        "name": "contextTypes",
        "type": "PropertyTypeCategoryContext",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyTypeCategoryContext",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "categoryId"
          ],
          "onDelete": "Cascade",
          "inverseField": "category"
        }
      },
      "allowedPurposes": {
        "name": "allowedPurposes",
        "type": "PropertyCategoryPurpose",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyCategoryPurpose",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "categoryId"
          ],
          "onDelete": "Cascade",
          "inverseField": "category"
        }
      },
      "properties": {
        "name": "properties",
        "type": "Property",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Property",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "categoryDefinitionId"
          ],
          "onDelete": "SetNull",
          "inverseField": "categoryDefinition"
        }
      },
      "searchFilterConfigs": {
        "name": "searchFilterConfigs",
        "type": "SearchFilterConfiguration",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SearchFilterConfiguration",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "categoryId"
          ],
          "onDelete": "Cascade",
          "inverseField": "category"
        }
      }
    },
    "uniques": [
      [
        "code"
      ],
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "status",
        "isVisible",
        "displayOrder"
      ],
      [
        "imageAssetId"
      ]
    ]
  },
  "PropertyCategoryPurpose": {
    "name": "PropertyCategoryPurpose",
    "delegateName": "propertyCategoryPurpose",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryId": {
        "name": "categoryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "purposeId": {
        "name": "purposeId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isDefault": {
        "name": "isDefault",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "enabled": {
        "name": "enabled",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "category": {
        "name": "category",
        "type": "PropertyCategoryDefinition",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyCategoryDefinition",
          "isList": false,
          "localFields": [
            "categoryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "allowedPurposes"
        }
      },
      "purpose": {
        "name": "purpose",
        "type": "ListingPurpose",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "ListingPurpose",
          "isList": false,
          "localFields": [
            "purposeId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "categoryPurposes"
        }
      }
    },
    "uniques": [
      [
        "categoryId",
        "purposeId"
      ]
    ],
    "indexes": [
      [
        "purposeId",
        "enabled"
      ]
    ]
  },
  "PropertyTypeDefinition": {
    "name": "PropertyTypeDefinition",
    "delegateName": "propertyTypeDefinition",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryId": {
        "name": "categoryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "code": {
        "name": "code",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "icon": {
        "name": "icon",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "imageAssetId": {
        "name": "imageAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "imageUrl": {
        "name": "imageUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "legacyPropertyType": {
        "name": "legacyPropertyType",
        "type": "PropertyType",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "supportsNewProjects": {
        "name": "supportsNewProjects",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "schemaVersion": {
        "name": "schemaVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "TaxonomyStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "ACTIVE",
        "isModelRelation": false,
        "isEnum": true
      },
      "isVisible": {
        "name": "isVisible",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "category": {
        "name": "category",
        "type": "PropertyCategoryDefinition",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyCategoryDefinition",
          "isList": false,
          "localFields": [
            "categoryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "propertyTypes"
        }
      },
      "imageAsset": {
        "name": "imageAsset",
        "type": "CmsAsset",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsAsset",
          "isList": false,
          "localFields": [
            "imageAssetId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "taxonomyTypes"
        }
      },
      "displayContexts": {
        "name": "displayContexts",
        "type": "PropertyTypeCategoryContext",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyTypeCategoryContext",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyTypeId"
          ],
          "onDelete": "Cascade",
          "inverseField": "propertyType"
        }
      },
      "purposes": {
        "name": "purposes",
        "type": "PropertyTypePurpose",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyTypePurpose",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyTypeId"
          ],
          "onDelete": "Cascade",
          "inverseField": "propertyType"
        }
      },
      "fields": {
        "name": "fields",
        "type": "PropertyTypeField",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyTypeField",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyTypeId"
          ],
          "onDelete": "Cascade",
          "inverseField": "propertyType"
        }
      },
      "properties": {
        "name": "properties",
        "type": "Property",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Property",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyTypeDefinitionId"
          ],
          "onDelete": "SetNull",
          "inverseField": "propertyTypeDefinition"
        }
      },
      "searchFilterConfigs": {
        "name": "searchFilterConfigs",
        "type": "SearchFilterConfiguration",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SearchFilterConfiguration",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "propertyTypeId"
          ],
          "onDelete": "Cascade",
          "inverseField": "propertyType"
        }
      }
    },
    "uniques": [
      [
        "code"
      ],
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "categoryId",
        "status",
        "isVisible",
        "displayOrder"
      ],
      [
        "imageAssetId"
      ]
    ]
  },
  "PropertyTypeCategoryContext": {
    "name": "PropertyTypeCategoryContext",
    "delegateName": "propertyTypeCategoryContext",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyTypeId": {
        "name": "propertyTypeId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryId": {
        "name": "categoryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyType": {
        "name": "propertyType",
        "type": "PropertyTypeDefinition",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyTypeDefinition",
          "isList": false,
          "localFields": [
            "propertyTypeId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "displayContexts"
        }
      },
      "category": {
        "name": "category",
        "type": "PropertyCategoryDefinition",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyCategoryDefinition",
          "isList": false,
          "localFields": [
            "categoryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "contextTypes"
        }
      }
    },
    "uniques": [
      [
        "propertyTypeId",
        "categoryId"
      ]
    ],
    "indexes": [
      [
        "categoryId",
        "displayOrder"
      ]
    ]
  },
  "PropertyTypePurpose": {
    "name": "PropertyTypePurpose",
    "delegateName": "propertyTypePurpose",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyTypeId": {
        "name": "propertyTypeId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "purposeId": {
        "name": "purposeId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "enabled": {
        "name": "enabled",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isDefault": {
        "name": "isDefault",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyType": {
        "name": "propertyType",
        "type": "PropertyTypeDefinition",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyTypeDefinition",
          "isList": false,
          "localFields": [
            "propertyTypeId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "purposes"
        }
      },
      "purpose": {
        "name": "purpose",
        "type": "ListingPurpose",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "ListingPurpose",
          "isList": false,
          "localFields": [
            "purposeId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "typePurposes"
        }
      }
    },
    "uniques": [
      [
        "propertyTypeId",
        "purposeId"
      ]
    ],
    "indexes": [
      [
        "purposeId",
        "enabled"
      ]
    ]
  },
  "PropertyFieldDefinition": {
    "name": "PropertyFieldDefinition",
    "delegateName": "propertyFieldDefinition",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "key": {
        "name": "key",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "label": {
        "name": "label",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "groupKey": {
        "name": "groupKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "GENERAL",
        "isModelRelation": false,
        "isEnum": false
      },
      "dataType": {
        "name": "dataType",
        "type": "FieldDataType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "controlType": {
        "name": "controlType",
        "type": "FieldControlType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "validationSchema": {
        "name": "validationSchema",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "unitType": {
        "name": "unitType",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "placeholder": {
        "name": "placeholder",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "helpText": {
        "name": "helpText",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isFilterable": {
        "name": "isFilterable",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isCore": {
        "name": "isCore",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "TaxonomyStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "ACTIVE",
        "isModelRelation": false,
        "isEnum": true
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "options": {
        "name": "options",
        "type": "PropertyFieldOption",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyFieldOption",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "fieldDefinitionId"
          ],
          "onDelete": "Cascade",
          "inverseField": "fieldDefinition"
        }
      },
      "typeMappings": {
        "name": "typeMappings",
        "type": "PropertyTypeField",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "PropertyTypeField",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "fieldDefinitionId"
          ],
          "onDelete": "Restrict",
          "inverseField": "fieldDefinition"
        }
      },
      "searchFilterConfigs": {
        "name": "searchFilterConfigs",
        "type": "SearchFilterConfiguration",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SearchFilterConfiguration",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "fieldDefinitionId"
          ],
          "onDelete": "SetNull",
          "inverseField": "fieldDefinition"
        }
      }
    },
    "uniques": [
      [
        "key"
      ]
    ],
    "indexes": [
      [
        "status",
        "groupKey",
        "displayOrder"
      ]
    ]
  },
  "PropertyFieldOption": {
    "name": "PropertyFieldOption",
    "delegateName": "propertyFieldOption",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "fieldDefinitionId": {
        "name": "fieldDefinitionId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "value": {
        "name": "value",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "label": {
        "name": "label",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "enabled": {
        "name": "enabled",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "fieldDefinition": {
        "name": "fieldDefinition",
        "type": "PropertyFieldDefinition",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyFieldDefinition",
          "isList": false,
          "localFields": [
            "fieldDefinitionId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "options"
        }
      }
    },
    "uniques": [
      [
        "fieldDefinitionId",
        "value"
      ]
    ],
    "indexes": [
      [
        "fieldDefinitionId",
        "enabled",
        "displayOrder"
      ]
    ]
  },
  "PropertyTypeField": {
    "name": "PropertyTypeField",
    "delegateName": "propertyTypeField",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyTypeId": {
        "name": "propertyTypeId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "fieldDefinitionId": {
        "name": "fieldDefinitionId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "applicablePurposeCodes": {
        "name": "applicablePurposeCodes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": [],
        "isModelRelation": false,
        "isEnum": false
      },
      "labelOverride": {
        "name": "labelOverride",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sectionName": {
        "name": "sectionName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isRequired": {
        "name": "isRequired",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "isVisible": {
        "name": "isVisible",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isSearchable": {
        "name": "isSearchable",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isFilterable": {
        "name": "isFilterable",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultValue": {
        "name": "defaultValue",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowedOptionValues": {
        "name": "allowedOptionValues",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": [],
        "isModelRelation": false,
        "isEnum": false
      },
      "visibilityCondition": {
        "name": "visibilityCondition",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "schemaVersion": {
        "name": "schemaVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyType": {
        "name": "propertyType",
        "type": "PropertyTypeDefinition",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyTypeDefinition",
          "isList": false,
          "localFields": [
            "propertyTypeId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "fields"
        }
      },
      "fieldDefinition": {
        "name": "fieldDefinition",
        "type": "PropertyFieldDefinition",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyFieldDefinition",
          "isList": false,
          "localFields": [
            "fieldDefinitionId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "typeMappings"
        }
      }
    },
    "uniques": [
      [
        "propertyTypeId",
        "fieldDefinitionId"
      ]
    ],
    "indexes": [
      [
        "propertyTypeId",
        "isVisible",
        "displayOrder"
      ]
    ]
  },
  "Country": {
    "name": "Country",
    "delegateName": "country",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "code": {
        "name": "code",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "phoneCode": {
        "name": "phoneCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "currencyCode": {
        "name": "currencyCode",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "INR",
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "states": {
        "name": "states",
        "type": "State",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "State",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "countryId"
          ],
          "onDelete": "Restrict",
          "inverseField": "country"
        }
      },
      "searchRegions": {
        "name": "searchRegions",
        "type": "SearchRegion",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SearchRegion",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "countryId"
          ],
          "onDelete": "Restrict",
          "inverseField": "country"
        }
      },
      "aliases": {
        "name": "aliases",
        "type": "LocationAlias",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LocationAlias",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "countryId"
          ],
          "onDelete": "Cascade",
          "inverseField": "country"
        }
      }
    },
    "uniques": [
      [
        "code"
      ],
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "isActive",
        "displayOrder"
      ]
    ]
  },
  "State": {
    "name": "State",
    "delegateName": "state",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "countryId": {
        "name": "countryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "code": {
        "name": "code",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "type": {
        "name": "type",
        "type": "StateType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "STATE",
        "isModelRelation": false,
        "isEnum": true
      },
      "lgdCode": {
        "name": "lgdCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "census2011Code": {
        "name": "census2011Code",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "normalizedName": {
        "name": "normalizedName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sourceName": {
        "name": "sourceName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sourceVersion": {
        "name": "sourceVersion",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastVerifiedAt": {
        "name": "lastVerifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "country": {
        "name": "country",
        "type": "Country",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Country",
          "isList": false,
          "localFields": [
            "countryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "states"
        }
      },
      "districts": {
        "name": "districts",
        "type": "District",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "District",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "stateId"
          ],
          "onDelete": "Restrict",
          "inverseField": "state"
        }
      },
      "cities": {
        "name": "cities",
        "type": "City",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "City",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "stateId"
          ],
          "onDelete": "Restrict",
          "inverseField": "state"
        }
      },
      "aliases": {
        "name": "aliases",
        "type": "LocationAlias",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LocationAlias",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "stateId"
          ],
          "onDelete": "Cascade",
          "inverseField": "state"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ],
      [
        "countryId",
        "code"
      ],
      [
        "countryId",
        "name"
      ]
    ],
    "indexes": [
      [
        "countryId",
        "isActive",
        "displayOrder"
      ],
      [
        "lgdCode"
      ],
      [
        "normalizedName"
      ],
      [
        "type",
        "isActive",
        "name"
      ]
    ]
  },
  "District": {
    "name": "District",
    "delegateName": "district",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "stateId": {
        "name": "stateId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "normalizedName": {
        "name": "normalizedName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lgdCode": {
        "name": "lgdCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "census2011Code": {
        "name": "census2011Code",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "sourceName": {
        "name": "sourceName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sourceVersion": {
        "name": "sourceVersion",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastVerifiedAt": {
        "name": "lastVerifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "state": {
        "name": "state",
        "type": "State",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "State",
          "isList": false,
          "localFields": [
            "stateId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "districts"
        }
      },
      "cities": {
        "name": "cities",
        "type": "City",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "City",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "districtId"
          ],
          "onDelete": "SetNull",
          "inverseField": "district"
        }
      },
      "aliases": {
        "name": "aliases",
        "type": "LocationAlias",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LocationAlias",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "districtId"
          ],
          "onDelete": "Cascade",
          "inverseField": "district"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ],
      [
        "lgdCode"
      ]
    ],
    "indexes": [
      [
        "stateId",
        "isActive",
        "name"
      ],
      [
        "normalizedName",
        "isActive"
      ]
    ]
  },
  "City": {
    "name": "City",
    "delegateName": "city",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "stateId": {
        "name": "stateId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "administrativeDistrict": {
        "name": "administrativeDistrict",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "districtId": {
        "name": "districtId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lgdCode": {
        "name": "lgdCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "alternateLgdCodes": {
        "name": "alternateLgdCodes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": [],
        "isModelRelation": false,
        "isEnum": false
      },
      "census2011Code": {
        "name": "census2011Code",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "settlementType": {
        "name": "settlementType",
        "type": "SettlementType",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "TOWN",
        "isModelRelation": false,
        "isEnum": true
      },
      "normalizedName": {
        "name": "normalizedName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "pincodes": {
        "name": "pincodes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": [],
        "isModelRelation": false,
        "isEnum": false
      },
      "sourceName": {
        "name": "sourceName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sourceVersion": {
        "name": "sourceVersion",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "lastVerifiedAt": {
        "name": "lastVerifiedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "latitude": {
        "name": "latitude",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "longitude": {
        "name": "longitude",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "seoTitle": {
        "name": "seoTitle",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "seoDescription": {
        "name": "seoDescription",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPopular": {
        "name": "isPopular",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "state": {
        "name": "state",
        "type": "State",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "State",
          "isList": false,
          "localFields": [
            "stateId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "cities"
        }
      },
      "district": {
        "name": "district",
        "type": "District",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "District",
          "isList": false,
          "localFields": [
            "districtId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "cities"
        }
      },
      "localities": {
        "name": "localities",
        "type": "Locality",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Locality",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "cityId"
          ],
          "onDelete": "Restrict",
          "inverseField": "city"
        }
      },
      "regionLinks": {
        "name": "regionLinks",
        "type": "SearchRegionCity",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SearchRegionCity",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "cityId"
          ],
          "onDelete": "Cascade",
          "inverseField": "city"
        }
      },
      "aliases": {
        "name": "aliases",
        "type": "LocationAlias",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LocationAlias",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "cityId"
          ],
          "onDelete": "Cascade",
          "inverseField": "city"
        }
      },
      "legacyLocations": {
        "name": "legacyLocations",
        "type": "Location",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Location",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "cityRefId"
          ],
          "onDelete": "SetNull",
          "inverseField": "cityRef"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ],
      [
        "lgdCode"
      ]
    ],
    "indexes": [
      [
        "isActive",
        "isPopular",
        "displayOrder"
      ],
      [
        "stateId",
        "isActive",
        "name"
      ],
      [
        "districtId",
        "isActive",
        "name"
      ],
      [
        "stateId",
        "districtId",
        "name"
      ],
      [
        "normalizedName",
        "isActive"
      ],
      [
        "name"
      ],
      [
        "pincodes"
      ]
    ]
  },
  "Locality": {
    "name": "Locality",
    "delegateName": "locality",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "cityId": {
        "name": "cityId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "district": {
        "name": "district",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "pincode": {
        "name": "pincode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "latitude": {
        "name": "latitude",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "longitude": {
        "name": "longitude",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPopular": {
        "name": "isPopular",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "city": {
        "name": "city",
        "type": "City",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "City",
          "isList": false,
          "localFields": [
            "cityId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "localities"
        }
      },
      "subLocalities": {
        "name": "subLocalities",
        "type": "SubLocality",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SubLocality",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "localityId"
          ],
          "onDelete": "Restrict",
          "inverseField": "locality"
        }
      },
      "aliases": {
        "name": "aliases",
        "type": "LocationAlias",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LocationAlias",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "localityId"
          ],
          "onDelete": "Cascade",
          "inverseField": "locality"
        }
      },
      "legacyLocations": {
        "name": "legacyLocations",
        "type": "Location",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Location",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "localityRefId"
          ],
          "onDelete": "SetNull",
          "inverseField": "localityRef"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ],
      [
        "cityId",
        "name"
      ]
    ],
    "indexes": [
      [
        "cityId",
        "isActive",
        "isPopular",
        "displayOrder"
      ],
      [
        "name"
      ],
      [
        "pincode"
      ]
    ]
  },
  "SubLocality": {
    "name": "SubLocality",
    "delegateName": "subLocality",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "localityId": {
        "name": "localityId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "type": {
        "name": "type",
        "type": "SubLocalityType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "SECTOR",
        "isModelRelation": false,
        "isEnum": true
      },
      "pincode": {
        "name": "pincode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "latitude": {
        "name": "latitude",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "longitude": {
        "name": "longitude",
        "type": "Decimal",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "locality": {
        "name": "locality",
        "type": "Locality",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Locality",
          "isList": false,
          "localFields": [
            "localityId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "subLocalities"
        }
      },
      "aliases": {
        "name": "aliases",
        "type": "LocationAlias",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LocationAlias",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "subLocalityId"
          ],
          "onDelete": "Cascade",
          "inverseField": "subLocality"
        }
      },
      "legacyLocations": {
        "name": "legacyLocations",
        "type": "Location",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "Location",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "subLocalityRefId"
          ],
          "onDelete": "SetNull",
          "inverseField": "subLocalityRef"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ],
      [
        "localityId",
        "name"
      ]
    ],
    "indexes": [
      [
        "localityId",
        "isActive",
        "displayOrder"
      ],
      [
        "name"
      ]
    ]
  },
  "SearchRegion": {
    "name": "SearchRegion",
    "delegateName": "searchRegion",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "countryId": {
        "name": "countryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "code": {
        "name": "code",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPopular": {
        "name": "isPopular",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "country": {
        "name": "country",
        "type": "Country",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Country",
          "isList": false,
          "localFields": [
            "countryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "searchRegions"
        }
      },
      "cities": {
        "name": "cities",
        "type": "SearchRegionCity",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SearchRegionCity",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "regionId"
          ],
          "onDelete": "Cascade",
          "inverseField": "region"
        }
      },
      "aliases": {
        "name": "aliases",
        "type": "LocationAlias",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "LocationAlias",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "searchRegionId"
          ],
          "onDelete": "Cascade",
          "inverseField": "searchRegion"
        }
      }
    },
    "uniques": [
      [
        "code"
      ],
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "countryId",
        "isActive",
        "isPopular",
        "displayOrder"
      ]
    ]
  },
  "SearchRegionCity": {
    "name": "SearchRegionCity",
    "delegateName": "searchRegionCity",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "regionId": {
        "name": "regionId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "cityId": {
        "name": "cityId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "region": {
        "name": "region",
        "type": "SearchRegion",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "SearchRegion",
          "isList": false,
          "localFields": [
            "regionId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "cities"
        }
      },
      "city": {
        "name": "city",
        "type": "City",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "City",
          "isList": false,
          "localFields": [
            "cityId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "regionLinks"
        }
      }
    },
    "uniques": [
      [
        "regionId",
        "cityId"
      ]
    ],
    "indexes": [
      [
        "cityId"
      ]
    ]
  },
  "LocationAlias": {
    "name": "LocationAlias",
    "delegateName": "locationAlias",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "targetType": {
        "name": "targetType",
        "type": "LocationAliasTargetType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "targetId": {
        "name": "targetId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "alias": {
        "name": "alias",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "normalizedAlias": {
        "name": "normalizedAlias",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "countryId": {
        "name": "countryId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "stateId": {
        "name": "stateId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "districtId": {
        "name": "districtId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "cityId": {
        "name": "cityId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "localityId": {
        "name": "localityId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "subLocalityId": {
        "name": "subLocalityId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "searchRegionId": {
        "name": "searchRegionId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "country": {
        "name": "country",
        "type": "Country",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Country",
          "isList": false,
          "localFields": [
            "countryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "aliases"
        }
      },
      "state": {
        "name": "state",
        "type": "State",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "State",
          "isList": false,
          "localFields": [
            "stateId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "aliases"
        }
      },
      "district": {
        "name": "district",
        "type": "District",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "District",
          "isList": false,
          "localFields": [
            "districtId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "aliases"
        }
      },
      "city": {
        "name": "city",
        "type": "City",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "City",
          "isList": false,
          "localFields": [
            "cityId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "aliases"
        }
      },
      "locality": {
        "name": "locality",
        "type": "Locality",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "Locality",
          "isList": false,
          "localFields": [
            "localityId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "aliases"
        }
      },
      "subLocality": {
        "name": "subLocality",
        "type": "SubLocality",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "SubLocality",
          "isList": false,
          "localFields": [
            "subLocalityId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "aliases"
        }
      },
      "searchRegion": {
        "name": "searchRegion",
        "type": "SearchRegion",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "SearchRegion",
          "isList": false,
          "localFields": [
            "searchRegionId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "aliases"
        }
      }
    },
    "uniques": [
      [
        "targetType",
        "targetId",
        "normalizedAlias"
      ]
    ],
    "indexes": [
      [
        "normalizedAlias",
        "isActive"
      ],
      [
        "targetType",
        "isActive"
      ],
      [
        "cityId"
      ],
      [
        "localityId"
      ],
      [
        "searchRegionId"
      ]
    ]
  },
  "SearchFilterConfiguration": {
    "name": "SearchFilterConfiguration",
    "delegateName": "searchFilterConfiguration",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "scopeKey": {
        "name": "scopeKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "filterKey": {
        "name": "filterKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "purposeId": {
        "name": "purposeId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryId": {
        "name": "categoryId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyTypeId": {
        "name": "propertyTypeId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "fieldDefinitionId": {
        "name": "fieldDefinitionId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "groupKey": {
        "name": "groupKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayLabel": {
        "name": "displayLabel",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "helpText": {
        "name": "helpText",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "controlType": {
        "name": "controlType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "isEnabled": {
        "name": "isEnabled",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isVisibleInBasic": {
        "name": "isVisibleInBasic",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isDefaultExpanded": {
        "name": "isDefaultExpanded",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultValueJson": {
        "name": "defaultValueJson",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "quickSelectRangesJson": {
        "name": "quickSelectRangesJson",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowedOptionValues": {
        "name": "allowedOptionValues",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": [],
        "isModelRelation": false,
        "isEnum": false
      },
      "draftConfigJson": {
        "name": "draftConfigJson",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "hasUnpublishedDraft": {
        "name": "hasUnpublishedDraft",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "configVersion": {
        "name": "configVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPublished": {
        "name": "isPublished",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "purpose": {
        "name": "purpose",
        "type": "ListingPurpose",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "ListingPurpose",
          "isList": false,
          "localFields": [
            "purposeId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "searchFilterConfigs"
        }
      },
      "category": {
        "name": "category",
        "type": "PropertyCategoryDefinition",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyCategoryDefinition",
          "isList": false,
          "localFields": [
            "categoryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "searchFilterConfigs"
        }
      },
      "propertyType": {
        "name": "propertyType",
        "type": "PropertyTypeDefinition",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyTypeDefinition",
          "isList": false,
          "localFields": [
            "propertyTypeId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "searchFilterConfigs"
        }
      },
      "fieldDefinition": {
        "name": "fieldDefinition",
        "type": "PropertyFieldDefinition",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "PropertyFieldDefinition",
          "isList": false,
          "localFields": [
            "fieldDefinitionId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "searchFilterConfigs"
        }
      }
    },
    "uniques": [
      [
        "scopeKey",
        "filterKey"
      ]
    ],
    "indexes": [
      [
        "scopeKey",
        "isPublished",
        "isEnabled",
        "displayOrder"
      ],
      [
        "propertyTypeId",
        "isEnabled",
        "displayOrder"
      ],
      [
        "categoryId",
        "isEnabled",
        "displayOrder"
      ],
      [
        "fieldDefinitionId"
      ]
    ]
  },
  "SearchConfigRevision": {
    "name": "SearchConfigRevision",
    "delegateName": "searchConfigRevision",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "scopeKey": {
        "name": "scopeKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "revisionNumber": {
        "name": "revisionNumber",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "event": {
        "name": "event",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "snapshot": {
        "name": "snapshot",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "actorId": {
        "name": "actorId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "actor": {
        "name": "actor",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "actorId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "searchConfigRevisions"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "scopeKey",
        "revisionNumber"
      ],
      [
        "createdAt"
      ]
    ]
  },
  "SearchPreset": {
    "name": "SearchPreset",
    "delegateName": "searchPreset",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "label": {
        "name": "label",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "purposeCode": {
        "name": "purposeCode",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "categorySlug": {
        "name": "categorySlug",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyTypeSlug": {
        "name": "propertyTypeSlug",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "citySlug": {
        "name": "citySlug",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "icon": {
        "name": "icon",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "filterParamsJson": {
        "name": "filterParamsJson",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "isEnabled": {
        "name": "isEnabled",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPublished": {
        "name": "isPublished",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "isPublished",
        "isEnabled",
        "displayOrder"
      ],
      [
        "purposeCode",
        "categorySlug",
        "isEnabled"
      ]
    ]
  },
  "ContentCategory": {
    "name": "ContentCategory",
    "delegateName": "contentCategory",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "contentType": {
        "name": "contentType",
        "type": "EditorialContentType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "icon": {
        "name": "icon",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "isVisible": {
        "name": "isVisible",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "articles": {
        "name": "articles",
        "type": "EditorialArticle",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EditorialArticle",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "categoryId"
          ],
          "onDelete": "Restrict",
          "inverseField": "category"
        }
      }
    },
    "uniques": [
      [
        "contentType",
        "slug"
      ]
    ],
    "indexes": [
      [
        "contentType",
        "isVisible",
        "displayOrder"
      ]
    ]
  },
  "ContentTag": {
    "name": "ContentTag",
    "delegateName": "contentTag",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "articles": {
        "name": "articles",
        "type": "EditorialArticleTag",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EditorialArticleTag",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "tagId"
          ],
          "onDelete": "Cascade",
          "inverseField": "tag"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ]
    ],
    "indexes": []
  },
  "EditorialArticle": {
    "name": "EditorialArticle",
    "delegateName": "editorialArticle",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "contentType": {
        "name": "contentType",
        "type": "EditorialContentType",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": true
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "title": {
        "name": "title",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "excerpt": {
        "name": "excerpt",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "summary": {
        "name": "summary",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "structuredBlocks": {
        "name": "structuredBlocks",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "coverImageUrl": {
        "name": "coverImageUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "coverImageAlt": {
        "name": "coverImageAlt",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "coverAssetId": {
        "name": "coverAssetId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "readingTimeMinutes": {
        "name": "readingTimeMinutes",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 4,
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryId": {
        "name": "categoryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "authorName": {
        "name": "authorName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "authorRole": {
        "name": "authorRole",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "authorId": {
        "name": "authorId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "EditorialStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "DRAFT",
        "isModelRelation": false,
        "isEnum": true
      },
      "isFeatured": {
        "name": "isFeatured",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "isDemoContent": {
        "name": "isDemoContent",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "helpfulCount": {
        "name": "helpfulCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "notHelpfulCount": {
        "name": "notHelpfulCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "seoTitle": {
        "name": "seoTitle",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "seoDescription": {
        "name": "seoDescription",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "canonicalUrl": {
        "name": "canonicalUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "ogImageUrl": {
        "name": "ogImageUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "noIndex": {
        "name": "noIndex",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "category": {
        "name": "category",
        "type": "ContentCategory",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "ContentCategory",
          "isList": false,
          "localFields": [
            "categoryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Restrict",
          "inverseField": "articles"
        }
      },
      "coverAsset": {
        "name": "coverAsset",
        "type": "CmsAsset",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "CmsAsset",
          "isList": false,
          "localFields": [
            "coverAssetId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "editorialArticles"
        }
      },
      "author": {
        "name": "author",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "authorId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "editorialArticlesAuthored"
        }
      },
      "tags": {
        "name": "tags",
        "type": "EditorialArticleTag",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EditorialArticleTag",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "articleId"
          ],
          "onDelete": "Cascade",
          "inverseField": "article"
        }
      },
      "revisions": {
        "name": "revisions",
        "type": "EditorialRevision",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "EditorialRevision",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "articleId"
          ],
          "onDelete": "Cascade",
          "inverseField": "article"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "contentType",
        "status",
        "isFeatured",
        "publishedAt"
      ],
      [
        "categoryId",
        "status"
      ]
    ]
  },
  "EditorialArticleTag": {
    "name": "EditorialArticleTag",
    "delegateName": "editorialArticleTag",
    "fields": {
      "articleId": {
        "name": "articleId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "tagId": {
        "name": "tagId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "article": {
        "name": "article",
        "type": "EditorialArticle",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "EditorialArticle",
          "isList": false,
          "localFields": [
            "articleId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "tags"
        }
      },
      "tag": {
        "name": "tag",
        "type": "ContentTag",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "ContentTag",
          "isList": false,
          "localFields": [
            "tagId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "articles"
        }
      }
    },
    "uniques": [
      [
        "articleId",
        "tagId"
      ]
    ],
    "indexes": [
      [
        "tagId"
      ]
    ]
  },
  "EditorialRevision": {
    "name": "EditorialRevision",
    "delegateName": "editorialRevision",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "articleId": {
        "name": "articleId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "revisionNumber": {
        "name": "revisionNumber",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "event": {
        "name": "event",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "snapshot": {
        "name": "snapshot",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdById": {
        "name": "createdById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "article": {
        "name": "article",
        "type": "EditorialArticle",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "EditorialArticle",
          "isList": false,
          "localFields": [
            "articleId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "revisions"
        }
      },
      "createdBy": {
        "name": "createdBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "createdById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "editorialRevisionsCreated"
        }
      }
    },
    "uniques": [
      [
        "articleId",
        "revisionNumber"
      ]
    ],
    "indexes": [
      [
        "articleId",
        "createdAt"
      ]
    ]
  },
  "FaqCategory": {
    "name": "FaqCategory",
    "delegateName": "faqCategory",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "slug": {
        "name": "slug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "description": {
        "name": "description",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "isVisible": {
        "name": "isVisible",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "items": {
        "name": "items",
        "type": "FaqItem",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "FaqItem",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "categoryId"
          ],
          "onDelete": "Cascade",
          "inverseField": "category"
        }
      }
    },
    "uniques": [
      [
        "slug"
      ]
    ],
    "indexes": [
      [
        "isVisible",
        "displayOrder"
      ]
    ]
  },
  "FaqItem": {
    "name": "FaqItem",
    "delegateName": "faqItem",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryId": {
        "name": "categoryId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "question": {
        "name": "question",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "answer": {
        "name": "answer",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "displayOrder": {
        "name": "displayOrder",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "isPublished": {
        "name": "isPublished",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "isFeatured": {
        "name": "isFeatured",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "pageScopes": {
        "name": "pageScopes",
        "type": "String",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "[\"faq\"]",
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "category": {
        "name": "category",
        "type": "FaqCategory",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "FaqCategory",
          "isList": false,
          "localFields": [
            "categoryId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "items"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "categoryId",
        "isPublished",
        "displayOrder"
      ]
    ]
  },
  "SupportTicket": {
    "name": "SupportTicket",
    "delegateName": "supportTicket",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "reference": {
        "name": "reference",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "userId": {
        "name": "userId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "name": {
        "name": "name",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "email": {
        "name": "email",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "phone": {
        "name": "phone",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "category": {
        "name": "category",
        "type": "SupportTicketCategory",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "GENERAL_ENQUIRY",
        "isModelRelation": false,
        "isEnum": true
      },
      "subject": {
        "name": "subject",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "message": {
        "name": "message",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reportedPropertyRef": {
        "name": "reportedPropertyRef",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "consentAccepted": {
        "name": "consentAccepted",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "SupportTicketStatus",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "OPEN",
        "isModelRelation": false,
        "isEnum": true
      },
      "priority": {
        "name": "priority",
        "type": "SupportTicketPriority",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "MEDIUM",
        "isModelRelation": false,
        "isEnum": true
      },
      "assignedAdminId": {
        "name": "assignedAdminId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "resolvedAt": {
        "name": "resolvedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "closedAt": {
        "name": "closedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "user": {
        "name": "user",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "userId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "supportTicketsSubmitted"
        }
      },
      "assignedAdmin": {
        "name": "assignedAdmin",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "assignedAdminId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "supportTicketsAssigned"
        }
      },
      "replies": {
        "name": "replies",
        "type": "SupportTicketReply",
        "isList": true,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "inverse",
          "targetModel": "SupportTicketReply",
          "isList": true,
          "localFields": [
            "id"
          ],
          "targetFields": [
            "ticketId"
          ],
          "onDelete": "Cascade",
          "inverseField": "ticket"
        }
      }
    },
    "uniques": [
      [
        "reference"
      ]
    ],
    "indexes": [
      [
        "userId",
        "createdAt"
      ],
      [
        "status",
        "priority",
        "createdAt"
      ]
    ]
  },
  "SupportTicketReply": {
    "name": "SupportTicketReply",
    "delegateName": "supportTicketReply",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "ticketId": {
        "name": "ticketId",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "authorId": {
        "name": "authorId",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "authorName": {
        "name": "authorName",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "authorRoleLabel": {
        "name": "authorRoleLabel",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Customer",
        "isModelRelation": false,
        "isEnum": false
      },
      "message": {
        "name": "message",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "visibility": {
        "name": "visibility",
        "type": "SupportReplyVisibility",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PUBLIC_THREAD",
        "isModelRelation": false,
        "isEnum": true
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "ticket": {
        "name": "ticket",
        "type": "SupportTicket",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "SupportTicket",
          "isList": false,
          "localFields": [
            "ticketId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "Cascade",
          "inverseField": "replies"
        }
      },
      "author": {
        "name": "author",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "authorId"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "supportTicketRepliesAuthored"
        }
      }
    },
    "uniques": [],
    "indexes": [
      [
        "ticketId",
        "createdAt"
      ]
    ]
  },
  "CmsRedirect": {
    "name": "CmsRedirect",
    "delegateName": "cmsRedirect",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "sourcePath": {
        "name": "sourcePath",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": true,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "destinationPath": {
        "name": "destinationPath",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "statusCode": {
        "name": "statusCode",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 308,
        "isModelRelation": false,
        "isEnum": false
      },
      "isActive": {
        "name": "isActive",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "reason": {
        "name": "reason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdById": {
        "name": "createdById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdBy": {
        "name": "createdBy",
        "type": "User",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": true,
        "isEnum": false,
        "relationMeta": {
          "side": "owning",
          "targetModel": "User",
          "isList": false,
          "localFields": [
            "createdById"
          ],
          "targetFields": [
            "id"
          ],
          "onDelete": "SetNull",
          "inverseField": "cmsRedirectsCreated"
        }
      }
    },
    "uniques": [
      [
        "sourcePath"
      ]
    ],
    "indexes": [
      [
        "isActive",
        "sourcePath"
      ]
    ]
  },
  "SeoGlobalConfig": {
    "name": "SeoGlobalConfig",
    "delegateName": "seoGlobalConfig",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "siteName": {
        "name": "siteName",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "BhumiSetu",
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultTitleTemplate": {
        "name": "defaultTitleTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "{{pageTitle}} | BhumiSetu — Property Exchange",
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultMetaDescription": {
        "name": "defaultMetaDescription",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Discover residential apartments, independent houses, commercial offices, PG accommodations, plots, and RERA-registered builder projects across India.",
        "isModelRelation": false,
        "isEnum": false
      },
      "canonicalDomain": {
        "name": "canonicalDomain",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "defaultOgImageUrl": {
        "name": "defaultOgImageUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/images/marketplace-hero.jpg",
        "isModelRelation": false,
        "isEnum": false
      },
      "twitterHandle": {
        "name": "twitterHandle",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "@bhumisetu",
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationLegalName": {
        "name": "organizationLegalName",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "BhumiSetu Property Exchange Pvt. Ltd.",
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationLogoUrl": {
        "name": "organizationLogoUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "/icon.png",
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationContactEmail": {
        "name": "organizationContactEmail",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "support@bhumisetu.in",
        "isModelRelation": false,
        "isEnum": false
      },
      "organizationSupportPhone": {
        "name": "organizationSupportPhone",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "+91-124-4800990",
        "isModelRelation": false,
        "isEnum": false
      },
      "socialProfiles": {
        "name": "socialProfiles",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "allowSearchIndexing": {
        "name": "allowSearchIndexing",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "noindexStagingAndDemo": {
        "name": "noindexStagingAndDemo",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "excludeDemoPropertiesFromSitemap": {
        "name": "excludeDemoPropertiesFromSitemap",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": false,
        "isModelRelation": false,
        "isEnum": false
      },
      "minInventoryForLocationIndex": {
        "name": "minInventoryForLocationIndex",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyTitleTemplate": {
        "name": "propertyTitleTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "{{bhkLabel}}{{propertyType}} for {{purpose}} in {{locality}}, {{city}} | BhumiSetu",
        "isModelRelation": false,
        "isEnum": false
      },
      "propertyDescriptionTemplate": {
        "name": "propertyDescriptionTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Explore this {{bhkLabel}}{{propertyType}} for {{purpose}} in {{locality}}, {{city}} priced at {{price}}. Verified specifications, photos, and locality details on BhumiSetu.",
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryTitleTemplate": {
        "name": "categoryTitleTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "{{categoryName}} for {{purpose}} in {{location}} | BhumiSetu",
        "isModelRelation": false,
        "isEnum": false
      },
      "categoryDescriptionTemplate": {
        "name": "categoryDescriptionTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Browse active {{categoryName}} listings for {{purpose}} in {{location}} with transparent pricing, area specifications, and verified advertiser contact on BhumiSetu.",
        "isModelRelation": false,
        "isEnum": false
      },
      "cityTitleTemplate": {
        "name": "cityTitleTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Properties for Sale & Rent in {{city}} | BhumiSetu",
        "isModelRelation": false,
        "isEnum": false
      },
      "cityDescriptionTemplate": {
        "name": "cityDescriptionTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Explore residential apartments, villas, plots, and commercial properties in {{city}}, {{state}}. Compare top localities and RERA-registered projects on BhumiSetu.",
        "isModelRelation": false,
        "isEnum": false
      },
      "localityTitleTemplate": {
        "name": "localityTitleTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Properties in {{locality}}, {{city}} — Buy & Rent | BhumiSetu",
        "isModelRelation": false,
        "isEnum": false
      },
      "localityDescriptionTemplate": {
        "name": "localityDescriptionTemplate",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "Find verified residential and commercial properties in {{locality}}, {{city}}. Filter by budget, BHK, and possession status on BhumiSetu.",
        "isModelRelation": false,
        "isEnum": false
      },
      "draftPayload": {
        "name": "draftPayload",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedVersion": {
        "name": "publishedVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [],
    "indexes": []
  },
  "SeoLocationMetadata": {
    "name": "SeoLocationMetadata",
    "delegateName": "seoLocationMetadata",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "targetType": {
        "name": "targetType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "targetSlug": {
        "name": "targetSlug",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "targetLabel": {
        "name": "targetLabel",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "seoTitle": {
        "name": "seoTitle",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "metaDescription": {
        "name": "metaDescription",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "h1Heading": {
        "name": "h1Heading",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "introContent": {
        "name": "introContent",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "featuredImageUrl": {
        "name": "featuredImageUrl",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "featuredImageAlt": {
        "name": "featuredImageAlt",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "faqsJson": {
        "name": "faqsJson",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "relatedLinksJson": {
        "name": "relatedLinksJson",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "isIndexable": {
        "name": "isIndexable",
        "type": "Boolean",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": true,
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "PUBLISHED",
        "isModelRelation": false,
        "isEnum": false
      },
      "draftPayload": {
        "name": "draftPayload",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedVersion": {
        "name": "publishedVersion",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 1,
        "isModelRelation": false,
        "isEnum": false
      },
      "publishedAt": {
        "name": "publishedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [
      [
        "targetType",
        "targetSlug"
      ]
    ],
    "indexes": [
      [
        "status",
        "isIndexable"
      ]
    ]
  },
  "SeoConfigRevision": {
    "name": "SeoConfigRevision",
    "delegateName": "seoConfigRevision",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "scopeType": {
        "name": "scopeType",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "scopeKey": {
        "name": "scopeKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "version": {
        "name": "version",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "event": {
        "name": "event",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "snapshot": {
        "name": "snapshot",
        "type": "Json",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "changeNote": {
        "name": "changeNote",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdById": {
        "name": "createdById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [],
    "indexes": [
      [
        "scopeType",
        "scopeKey",
        "version"
      ],
      [
        "createdAt"
      ]
    ]
  },
  "SystemTelemetryEvent": {
    "name": "SystemTelemetryEvent",
    "delegateName": "systemTelemetryEvent",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "kind": {
        "name": "kind",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "routeOrOperation": {
        "name": "routeOrOperation",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "method": {
        "name": "method",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "statusCode": {
        "name": "statusCode",
        "type": "Int",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "durationMs": {
        "name": "durationMs",
        "type": "Float",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "metricName": {
        "name": "metricName",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "metricValue": {
        "name": "metricValue",
        "type": "Float",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "metricRating": {
        "name": "metricRating",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "errorCode": {
        "name": "errorCode",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sanitizedMessage": {
        "name": "sanitizedMessage",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "metadata": {
        "name": "metadata",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [],
    "indexes": [
      [
        "kind",
        "createdAt"
      ],
      [
        "routeOrOperation",
        "createdAt"
      ],
      [
        "metricName",
        "createdAt"
      ]
    ]
  },
  "PlatformFeatureFlag": {
    "name": "PlatformFeatureFlag",
    "delegateName": "platformFeatureFlag",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "featureKey": {
        "name": "featureKey",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "environment": {
        "name": "environment",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "default",
        "isModelRelation": false,
        "isEnum": false
      },
      "state": {
        "name": "state",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "readiness": {
        "name": "readiness",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "reason": {
        "name": "reason",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedById": {
        "name": "updatedById",
        "type": "String",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [
      [
        "featureKey",
        "environment"
      ]
    ],
    "indexes": [
      [
        "environment",
        "state"
      ]
    ]
  },
  "LocationImportRun": {
    "name": "LocationImportRun",
    "delegateName": "locationImportRun",
    "fields": {
      "id": {
        "name": "id",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": true,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "cuid",
        "isModelRelation": false,
        "isEnum": false
      },
      "datasetName": {
        "name": "datasetName",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sourceUrl": {
        "name": "sourceUrl",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "sourceVersion": {
        "name": "sourceVersion",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "mode": {
        "name": "mode",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "LIVE",
        "isModelRelation": false,
        "isEnum": false
      },
      "status": {
        "name": "status",
        "type": "String",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": "COMPLETED",
        "isModelRelation": false,
        "isEnum": false
      },
      "statesCount": {
        "name": "statesCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "unionTerritoriesCount": {
        "name": "unionTerritoriesCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "districtsCount": {
        "name": "districtsCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "citiesCount": {
        "name": "citiesCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "aliasesCount": {
        "name": "aliasesCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "insertedCount": {
        "name": "insertedCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedCount": {
        "name": "updatedCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "preservedCount": {
        "name": "preservedCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "mergedDuplicatesCount": {
        "name": "mergedDuplicatesCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "errorCount": {
        "name": "errorCount",
        "type": "Int",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "literal",
        "defaultVal": 0,
        "isModelRelation": false,
        "isEnum": false
      },
      "summaryJson": {
        "name": "summaryJson",
        "type": "Json",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "startedAt": {
        "name": "startedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "completedAt": {
        "name": "completedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": true,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      },
      "createdAt": {
        "name": "createdAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": false,
        "defaultKind": "now",
        "isModelRelation": false,
        "isEnum": false
      },
      "updatedAt": {
        "name": "updatedAt",
        "type": "DateTime",
        "isList": false,
        "isOptional": false,
        "isId": false,
        "isUnique": false,
        "isUpdatedAt": true,
        "defaultKind": null,
        "isModelRelation": false,
        "isEnum": false
      }
    },
    "uniques": [],
    "indexes": [
      [
        "startedAt"
      ],
      [
        "status",
        "mode"
      ]
    ]
  }
};
