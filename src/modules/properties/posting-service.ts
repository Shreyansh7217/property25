import {hydrateListingFieldValues} from "@/lib/property/listing-field-values";
import { randomBytes } from "node:crypto";
import {
  Prisma,
  type ListingStatus,
  type PropertyCategory,
  type PropertyType,
  type TransactionType,
} from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import {
  assertPermission,
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { assertFutureModuleAvailable } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  invalidatePublicMarketplaceCache,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import { invalidateMongooseAdapterCache } from "@/lib/db/mongoose-adapter";
import {
  normalizeDisplayName,
  normalizeLocalityMatchKey,
  validateIndianPincode,
} from "@/lib/locations/normalization";
import { normalizeLocationAliasText } from "@/validations/locations";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import { createUserNotification } from "@/modules/notifications/service";
import { validateDynamicFieldValues } from "@/modules/taxonomy/field-engine";
import { getPropertyFieldSchema } from "@/modules/taxonomy/service";
import { syncEntityMediaReferences } from "@/modules/media/reference-service";
import type { ListingStatusValue } from "@/validations/property";
import {
  ownerPropertyStatusActionSchema,
  propertyPostingMutationSchema,
  propertyPostingSettingsUpdateSchema,
  type PropertyPostingSettingsInput,
} from "@/validations/property-posting";

const DEFAULT_POSTING_SETTINGS: PropertyPostingSettingsInput = {
  maxImages: 15,
  maxFloorPlans: 4,
  maxVideos: 2,
  maxBrochures: 2,
  maxImageSizeMb: 8,
  maxVideoSizeMb: 50,
  maxDocumentSizeMb: 10,
  requireCoverImage: true,
  requireModeration: true,
  reReviewOnCriticalEdit: true,
  allowPausePublished: true,
  allowedPurposes: ["BUY", "RENT", "LEASE"],
  allowedRoles: ["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF"],
  submissionGuidance:
    "Provide honest specifications, exact carpet or plot dimensions, clear photographs, and complete location details.",
  showOwnerAnalytics: true,
  ownerMaxActiveListings: 25,
  ownerMaxDraftListings: 25,
};

export async function getPropertyPostingSettings(): Promise<PropertyPostingSettingsInput> {
  if (!isDatabaseConfigured()) return DEFAULT_POSTING_SETTINGS;
  try {
    const row = await prisma.propertyPostingSettings.findUnique({
      where: { id: "default" },
    });
    if (!row) return DEFAULT_POSTING_SETTINGS;
    return {
      maxImages: row.maxImages,
      maxFloorPlans: row.maxFloorPlans,
      maxVideos: row.maxVideos,
      maxBrochures: row.maxBrochures,
      maxImageSizeMb: row.maxImageSizeMb,
      maxVideoSizeMb: row.maxVideoSizeMb,
      maxDocumentSizeMb: row.maxDocumentSizeMb,
      requireCoverImage: row.requireCoverImage,
      requireModeration: row.requireModeration,
      reReviewOnCriticalEdit: row.reReviewOnCriticalEdit,
      allowPausePublished: row.allowPausePublished,
      allowedPurposes: row.allowedPurposes as Array<"BUY" | "RENT" | "LEASE">,
      allowedRoles: row.allowedRoles as PropertyPostingSettingsInput["allowedRoles"],
      submissionGuidance: row.submissionGuidance,
      showOwnerAnalytics: row.showOwnerAnalytics ?? true,
      ownerMaxActiveListings: row.ownerMaxActiveListings ?? 25,
      ownerMaxDraftListings: row.ownerMaxDraftListings ?? 25,
      allowAgencyCreation: row.allowAgencyCreation ?? true,
      agencyInvitationExpiryDays: row.agencyInvitationExpiryDays ?? 7,
      maxAgencyMembers: row.maxAgencyMembers ?? 50,
      requireAgencyVerificationForPosting: row.requireAgencyVerificationForPosting ?? true,
      showBrokerAnalytics: row.showBrokerAnalytics ?? true,
    };
  } catch {
    return DEFAULT_POSTING_SETTINGS;
  }
}

export async function updatePropertyPostingSettings(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<PropertyPostingSettingsInput> {
  assertPermission(actor, "admin:manage_system_settings");
  if (!isDatabaseConfigured() || !actor.userId) {
    throw new PropertyValidationError("Database and authenticated admin session are required.");
  }

  const input = propertyPostingSettingsUpdateSchema.parse(rawInput);

  const saved = await prisma.$transaction(async (tx) => {
    const previous = await tx.propertyPostingSettings.findUnique({
      where: { id: "default" },
    });
    const updated = await tx.propertyPostingSettings.upsert({
      where: { id: "default" },
      update: {
        maxImages: input.maxImages,
        maxFloorPlans: input.maxFloorPlans,
        maxVideos: input.maxVideos,
        maxBrochures: input.maxBrochures,
        maxImageSizeMb: input.maxImageSizeMb,
        maxVideoSizeMb: input.maxVideoSizeMb,
        maxDocumentSizeMb: input.maxDocumentSizeMb,
        requireCoverImage: input.requireCoverImage,
        requireModeration: input.requireModeration,
        reReviewOnCriticalEdit: input.reReviewOnCriticalEdit,
        allowPausePublished: input.allowPausePublished,
        allowedPurposes: input.allowedPurposes,
        allowedRoles: input.allowedRoles,
        submissionGuidance: input.submissionGuidance ?? null,
        showOwnerAnalytics: input.showOwnerAnalytics ?? true,
        ownerMaxActiveListings: input.ownerMaxActiveListings ?? 25,
        ownerMaxDraftListings: input.ownerMaxDraftListings ?? 25,
        allowAgencyCreation: input.allowAgencyCreation ?? true,
        agencyInvitationExpiryDays: input.agencyInvitationExpiryDays ?? 7,
        maxAgencyMembers: input.maxAgencyMembers ?? 50,
        requireAgencyVerificationForPosting: input.requireAgencyVerificationForPosting ?? true,
        showBrokerAnalytics: input.showBrokerAnalytics ?? true,
        updatedById: actor.userId,
      },
      create: {
        id: "default",
        maxImages: input.maxImages,
        maxFloorPlans: input.maxFloorPlans,
        maxVideos: input.maxVideos,
        maxBrochures: input.maxBrochures,
        maxImageSizeMb: input.maxImageSizeMb,
        maxVideoSizeMb: input.maxVideoSizeMb,
        maxDocumentSizeMb: input.maxDocumentSizeMb,
        requireCoverImage: input.requireCoverImage,
        requireModeration: input.requireModeration,
        reReviewOnCriticalEdit: input.reReviewOnCriticalEdit,
        allowPausePublished: input.allowPausePublished,
        allowedPurposes: input.allowedPurposes,
        allowedRoles: input.allowedRoles,
        submissionGuidance: input.submissionGuidance ?? null,
        showOwnerAnalytics: input.showOwnerAnalytics ?? true,
        ownerMaxActiveListings: input.ownerMaxActiveListings ?? 25,
        ownerMaxDraftListings: input.ownerMaxDraftListings ?? 25,
        allowAgencyCreation: input.allowAgencyCreation ?? true,
        agencyInvitationExpiryDays: input.agencyInvitationExpiryDays ?? 7,
        maxAgencyMembers: input.maxAgencyMembers ?? 50,
        requireAgencyVerificationForPosting: input.requireAgencyVerificationForPosting ?? true,
        showBrokerAnalytics: input.showBrokerAnalytics ?? true,
        updatedById: actor.userId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.property_posting_settings.update",
        entityType: "PropertyPostingSettings",
        entityId: "default",
        previousState: previous ? (previous as unknown as Prisma.InputJsonValue) : undefined,
        nextState: input as unknown as Prisma.InputJsonValue,
      },
    });
    return updated;
  });

  return {
    maxImages: saved.maxImages,
    maxFloorPlans: saved.maxFloorPlans,
    maxVideos: saved.maxVideos,
    maxBrochures: saved.maxBrochures,
    maxImageSizeMb: saved.maxImageSizeMb,
    maxVideoSizeMb: saved.maxVideoSizeMb,
    maxDocumentSizeMb: saved.maxDocumentSizeMb,
    requireCoverImage: saved.requireCoverImage,
    requireModeration: saved.requireModeration,
    reReviewOnCriticalEdit: saved.reReviewOnCriticalEdit,
    allowPausePublished: saved.allowPausePublished,
    allowedPurposes: saved.allowedPurposes as Array<"BUY" | "RENT" | "LEASE">,
    allowedRoles: saved.allowedRoles as PropertyPostingSettingsInput["allowedRoles"],
    submissionGuidance: saved.submissionGuidance,
    showOwnerAnalytics: saved.showOwnerAnalytics ?? true,
    ownerMaxActiveListings: saved.ownerMaxActiveListings ?? 25,
    ownerMaxDraftListings: saved.ownerMaxDraftListings ?? 25,
    allowAgencyCreation: saved.allowAgencyCreation ?? true,
    agencyInvitationExpiryDays: saved.agencyInvitationExpiryDays ?? 7,
    maxAgencyMembers: saved.maxAgencyMembers ?? 50,
    requireAgencyVerificationForPosting: saved.requireAgencyVerificationForPosting ?? true,
    showBrokerAnalytics: saved.showBrokerAnalytics ?? true,
  };
}

export async function listAmenitiesCatalog() {
  if (!isDatabaseConfigured()) return [];
  return prisma.propertyAmenity.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      category: true,
      iconName: true,
    },
  });
}

async function assertEligiblePostingActor(
  actor: AuthorizationActor,
  settings: PropertyPostingSettingsInput,
  requestedOrgId?: string | null
) {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to create or edit property listings.", 401);
  }
  assertFutureModuleAvailable(actor, "Property Listing Management");
  if(actor.roles.includes("OWNER") || actor.roles.includes("BROKER")) await (await import("@/modules/listing-payments/owner-entitlement")).assertSingleListingAccount(actor);
  const hasOrgPostingAccess = actor.organizations.some(
    (org) => org.isActive && org.role !== "STAFF"
  );
  if (!hasPermission(actor, "property:create_draft") && !hasOrgPostingAccess) {
    throw new AuthorizationError(
      "You do not have permission to create or edit property listings.",
      403
    );
  }

  const isSuper = actor.roles.includes("SUPER_ADMIN");
  const hasAllowedRole =
    isSuper ||
    actor.roles.some((r) => (settings.allowedRoles as string[]).includes(r)) ||
    hasOrgPostingAccess;

  if (!hasAllowedRole) {
    throw new AuthorizationError(
      "Your current platform role is disabled from property posting by policy.",
      403
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: actor.userId },
    select: {
      id: true,
      fullName: true,
      status: true,
      deletedAt: true,
      roles: true,
      memberships: {
        where: { status: "ACTIVE" },
        include: {
          organization: {
            select: { id: true, name: true, status: true, deletedAt: true },
          },
        },
      },
    },
  });

  if (!user || user.deletedAt !== null || user.status !== "ACTIVE") {
    throw new AuthorizationError(
      "Your account must be active and verified before managing property listings.",
      403
    );
  }

  let verifiedOrgId: string | null = null;
  let orgName: string | null = null;
  let orgMembershipRole: string | null = null;

  if (requestedOrgId) {
    const match = user.memberships.find(
      (m) => m.organizationId === requestedOrgId && m.organization.deletedAt === null
    );
    if (!match) {
      throw new AuthorizationError(
        "You do not belong to the specified agency or developer organization.",
        403
      );
    }
    if (match.role === "STAFF") {
      throw new AuthorizationError(
        "Read-only agency viewers cannot create or modify agency listings.",
        403
      );
    }
    if (match.organization.status === "SUSPENDED") {
      throw new AuthorizationError(
        "Your agency organization is currently suspended from posting inventory.",
        403
      );
    }
    if (
      (settings.requireAgencyVerificationForPosting ?? true) &&
      match.organization.status !== "VERIFIED"
    ) {
      throw new PropertyValidationError(
        "Organization must pass business verification before posting inventory under its agency profile."
      );
    }
    verifiedOrgId = match.organization.id;
    orgName = match.organization.name;
    orgMembershipRole = match.role;
  } else if (
    (requestedOrgId === undefined || !hasPermission(actor, "property:create_draft")) &&
    user.memberships.length > 0
  ) {
    const firstVerified = user.memberships.find(
      (m) =>
        m.organization.status === "VERIFIED" &&
        m.organization.deletedAt === null &&
        m.role !== "STAFF"
    );
    if (firstVerified) {
      verifiedOrgId = firstVerified.organization.id;
      orgName = firstVerified.organization.name;
      orgMembershipRole = firstVerified.role;
    } else if (!hasPermission(actor, "property:create_draft")) {
      throw new PropertyValidationError(
        "Your agency organization must pass verification before publishing listings under it."
      );
    }
  }

  return { user, verifiedOrgId, orgName, orgMembershipRole };
}

async function assertPropertyMutationAccess(
  actor: AuthorizationActor,
  propertyId: string
) {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401);
  }
  assertFutureModuleAvailable(actor, "Property Listing Management");
  if(actor.roles.includes("OWNER") || actor.roles.includes("BROKER")) await (await import("@/modules/listing-payments/owner-entitlement")).assertSingleListingAccount(actor);

  const existing = await prisma.property.findUnique({
    where: { id: propertyId },
    include: {
      media: { orderBy: { sortOrder: "asc" } },
      amenities: { select: { id: true } },
    },
  });

  if (!existing || existing.deletedAt !== null) {
    throw new PropertyNotFoundError("Property listing was not found.");
  }

  const isModerator = hasPermission(actor, "property:moderate");
  const isOwnerOrLister =
    existing.ownerId === actor.userId || existing.listedById === actor.userId;
  const hasOrgPerm = existing.organizationId
    ? hasPermission(actor, "property:manage_org_inventory", existing.organizationId)
    : false;

  let isAssignedAgent = false;
  if (
    !isModerator &&
    !isOwnerOrLister &&
    !hasOrgPerm &&
    existing.organizationId &&
    prisma.propertyAssignment &&
    typeof prisma.propertyAssignment.findFirst === "function"
  ) {
    const activeAssignment = await prisma.propertyAssignment.findFirst({
      where: {
        propertyId: existing.id,
        organizationId: existing.organizationId,
        assignedToUserId: actor.userId,
        isActive: true,
        organization: {
          deletedAt: null,
          status: { not: "SUSPENDED" },
          memberships: {
            some: {
              userId: actor.userId,
              status: "ACTIVE",
              role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
            },
          },
        },
      },
      select: { id: true },
    });
    isAssignedAgent = Boolean(activeAssignment);
  }

  if (!isModerator && !isOwnerOrLister && !hasOrgPerm && !isAssignedAgent) {
    throw new AuthorizationError(
      "You do not have permission to access or modify this property listing.",
      403
    );
  }

  return { existing, isModerator };
}

function resolveLegacyTransactionType(
  purpose: "BUY" | "RENT" | "LEASE",
  legacyCategory: PropertyCategory
): TransactionType {
  if (legacyCategory === "PG_COLIVING") return "PG";
  if (legacyCategory === "PLOT_LAND" && purpose === "BUY") return "PLOT";
  if (legacyCategory === "COMMERCIAL") return "COMMERCIAL";
  if (purpose === "RENT" || purpose === "LEASE") return "RENT";
  return "BUY";
}

function slugifySegment(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function generateListingIdentifiers(title: string, locality: string, city: string) {
  const token = randomBytes(4).toString("hex");
  const baseSlug = slugifySegment(`${title}-${locality}-${city}`) || "property-listing";
  const slug = `${baseSlug}-${token}`;
  const referenceCode = `BHM-${token.toUpperCase().slice(0, 6)}`;
  return { slug, referenceCode };
}

/** Swapping one photo for another counts as a change, even though the number of files stays the same. */
export function hasListingMediaChanged(
  published: Array<{ url: string }>,
  next: Array<{ url: string }>
): boolean {
  if (published.length !== next.length) return true;
  const approved = new Set(published.map((item) => item.url));
  return next.some((item) => !approved.has(item.url));
}

export function hasListingLocationChanged(
  published: {
    city: string;
    locality: string;
    cityRefId: string | null;
    localityRefId: string | null;
    subLocalityRefId: string | null;
  },
  next: {
    cityId: string;
    cityName: string;
    localityId: string;
    localityName: string;
    subLocalityId: string | null;
  }
): boolean {
  const cityChanged = published.cityRefId
    ? published.cityRefId !== next.cityId
    : published.city !== next.cityName;
  const localityChanged = published.localityRefId
    ? published.localityRefId !== next.localityId
    : published.locality !== next.localityName;
  return cityChanged || localityChanged || (published.subLocalityRefId ?? null) !== next.subLocalityId;
}

export async function saveOrSubmitPropertyListing(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to create or edit property listings.", 401);
  }
  assertFutureModuleAvailable(actor, "Property Listing Management");
  const hasOrgPostingAccess = actor.organizations.some(
    (org) => org.isActive && org.role !== "STAFF"
  );
  if (!hasPermission(actor, "property:create_draft") && !hasOrgPostingAccess) {
    throw new AuthorizationError(
      "You do not have permission to create or edit property listings.",
      403
    );
  }

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection string is not configured.");
  }

  const parsed = propertyPostingMutationSchema.parse(rawInput);
  const settings = await getPropertyPostingSettings();
  const { user, verifiedOrgId, orgName, orgMembershipRole } = await assertEligiblePostingActor(
    actor,
    settings,
    parsed.organizationId
  );

  // Optional initial agent assignment for agency postings
  let targetAssigneeUserId: string | null = null;
  if (parsed.assignedToUserId) {
    const targetOrgId = verifiedOrgId;
    if (!targetOrgId) {
      throw new PropertyValidationError(
        "Select a verified agency organization before assigning a listing to a team member."
      );
    }
    const canAssignOther =
      actor.roles.includes("SUPER_ADMIN") ||
      orgMembershipRole === "OWNER" ||
      orgMembershipRole === "ADMIN" ||
      orgMembershipRole === "MANAGER";
    if (!canAssignOther && parsed.assignedToUserId !== actor.userId) {
      throw new AuthorizationError(
        "Only agency owners, admins, or managers can assign listings to other team members.",
        403
      );
    }
    const assigneeMember = await prisma.organizationMembership.findFirst({
      where: {
        organizationId: targetOrgId,
        userId: parsed.assignedToUserId,
        status: "ACTIVE",
      },
      select: { userId: true, role: true },
    });
    if (!assigneeMember || assigneeMember.role === "STAFF") {
      throw new PropertyValidationError(
        "Assigned agent must be an active non-viewer member of the same verified agency."
      );
    }
    targetAssigneeUserId = assigneeMember.userId;
  }

  if (!(settings.allowedPurposes as string[]).includes(parsed.listingPurposeCode)) {
    throw new PropertyValidationError(
      `Listing purpose "${parsed.listingPurposeCode}" is currently disabled by administrator policy.`
    );
  }

  // Verify existing property if updating
  let existingRow:
    | (Awaited<ReturnType<typeof assertPropertyMutationAccess>>)["existing"]
    | null = null;
  let isModerator = hasPermission(actor, "property:moderate");

  if (parsed.id) {
    const access = await assertPropertyMutationAccess(actor, parsed.id);
    existingRow = access.existing;
    isModerator = access.isModerator;

    if (
      parsed.expectedVersion !== undefined &&
      existingRow.version !== parsed.expectedVersion
    ) {
      throw new PropertyConflictError(
        "This property was updated in another session. Reload the latest draft before saving."
      );
    }
  }

  // 1. Validate Taxonomy Category, Subtype, and Purpose Eligibility
  const typeDef = await prisma.propertyTypeDefinition.findUnique({
    where: { id: parsed.propertyTypeDefinitionId },
    include: {
      category: true,
      purposes: { where: { enabled: true }, include: { purpose: true } },
    },
  });

  if (
    !typeDef ||
    typeDef.status !== "ACTIVE" ||
    !typeDef.isVisible ||
    typeDef.category.status !== "ACTIVE"
  ) {
    throw new PropertyValidationError(
      "Selected property type is invalid or inactive in the platform taxonomy."
    );
  }

  if (
    parsed.categoryDefinitionId &&
    parsed.categoryDefinitionId !== typeDef.categoryId
  ) {
    const contextMatch = await prisma.propertyTypeCategoryContext.findFirst({
      where: {
        propertyTypeId: typeDef.id,
        categoryId: parsed.categoryDefinitionId,
      },
      select: { id: true },
    });
    if (!contextMatch) {
      throw new PropertyValidationError(
        "Selected property subtype does not belong to the chosen category."
      );
    }
  }

  const purposeAllowed = typeDef.purposes.some(
    (p) => p.enabled && p.purpose.enabled && p.purpose.code === parsed.listingPurposeCode
  );
  if (!purposeAllowed) {
    throw new PropertyValidationError(
      `Property subtype "${typeDef.name}" does not support listing purpose "${parsed.listingPurposeCode}".`
    );
  }

  const resolvedCategoryId = parsed.categoryDefinitionId ?? typeDef.categoryId;
  const legacyCategory = (typeDef.category.legacyCategory ?? "RESIDENTIAL") as PropertyCategory;
  const legacyPropertyType = (typeDef.legacyPropertyType ?? "APARTMENT") as PropertyType;
  const legacyTransactionType = resolveLegacyTransactionType(
    parsed.listingPurposeCode,
    legacyCategory
  );

  // 2. Validate Location Hierarchy (City -> Locality or Controlled Custom Locality -> Optional SubLocality)
  const [cityRow, existingLocalityRow] = await Promise.all([
    prisma.city.findUnique({
      where: { id: parsed.cityId },
      include: { state: true },
    }),
    parsed.localityId
      ? prisma.locality.findUnique({
        where: { id: parsed.localityId },
      })
      : Promise.resolve(null),
  ]);

  if (!cityRow || !cityRow.isActive) {
    throw new PropertyValidationError("Selected city is not active in the India location directory.");
  }

  let localityRow = existingLocalityRow;
  if (localityRow) {
    if (!localityRow.isActive || localityRow.cityId !== cityRow.id) {
      throw new PropertyValidationError(
        "Selected locality is invalid or does not belong to the selected city."
      );
    }
  } else {
    const cleanLocalityName = normalizeDisplayName(parsed.customLocalityName ?? "");
    if (!cleanLocalityName || cleanLocalityName.length < 2) {
      throw new PropertyValidationError(
        "Select a valid locality or enter a locality/area name for the selected city."
      );
    }

    // Phase 21 safeguard: search existing city localities (exact + normalized sector/whitespace key)
    // and approved LOCALITY aliases before creating a fallback custom locality record.
    const candidateMatchKey = normalizeLocalityMatchKey(cleanLocalityName);
    const candidateAliasKey = normalizeLocationAliasText(cleanLocalityName);

    const cityLocalities = await prisma.locality.findMany({
      where: {
        cityId: cityRow.id,
        isActive: true,
      },
      select: {
        id: true,
        cityId: true,
        name: true,
        slug: true,
        district: true,
        pincode: true,
        latitude: true,
        longitude: true,
        isActive: true,
        isPopular: true,
        displayOrder: true,
      },
    });

    const normalizedDirectMatch = cityLocalities.find(
      (loc) =>
        loc.name.toLowerCase() === cleanLocalityName.toLowerCase() ||
        (candidateMatchKey.length >= 2 &&
          normalizeLocalityMatchKey(loc.name) === candidateMatchKey) ||
        (candidateAliasKey.length >= 2 &&
          normalizeLocationAliasText(loc.name) === candidateAliasKey)
    );

    if (normalizedDirectMatch) {
      localityRow = normalizedDirectMatch as unknown as NonNullable<typeof existingLocalityRow>;
    } else {
      // Check approved active LOCALITY aliases belonging to localities within the same city
      const cityLocalityIds = cityLocalities.map((l) => l.id);
      let aliasMatchedLocality: (typeof cityLocalities)[number] | undefined;
      if (
        cityLocalityIds.length > 0 &&
        candidateAliasKey.length >= 2 &&
        prisma.locationAlias &&
        typeof prisma.locationAlias.findFirst === "function"
      ) {
        const aliasHit = await prisma.locationAlias.findFirst({
          where: {
            isActive: true,
            targetType: "LOCALITY",
            localityId: { in: cityLocalityIds },
            normalizedAlias: candidateAliasKey,
          },
          select: { localityId: true },
        });
        if (aliasHit?.localityId) {
          aliasMatchedLocality = cityLocalities.find((l) => l.id === aliasHit.localityId);
        }
      }

      if (aliasMatchedLocality) {
        localityRow = aliasMatchedLocality as unknown as NonNullable<typeof existingLocalityRow>;
      } else {
        const baseSlug = slugifySegment(`${cleanLocalityName}-${cityRow.slug}`);
        const slugExists = await prisma.locality.findFirst({ where: { slug: baseSlug } });
        const uniqueSlug = slugExists
          ? `${baseSlug}-${randomBytes(2).toString("hex")}`
          : baseSlug;
        // Phase 16 & 21: Only attach user-supplied valid 6-digit PIN code; never auto-assign city-wide PIN
        const validatedPin = validateIndianPincode(parsed.pincode);
        const explicitPincode = validatedPin.valid ? validatedPin.normalized : null;

        localityRow = await prisma.locality.create({
          data: {
            cityId: cityRow.id,
            name: cleanLocalityName,
            slug: uniqueSlug,
            district: cityRow.administrativeDistrict ?? null,
            pincode: explicitPincode,
            isActive: true,
            isPopular: false,
            displayOrder: 100,
            // Explicit non-verified provenance so custom fallback localities are never confused with official LGD units
            classification: "UNVERIFIED_USER_SUBMITTED",
            verificationStatus: "NEEDS_REVIEW",
            sourceName: "PROPERTY_POSTING_FALLBACK",
            normalizedName: candidateMatchKey || candidateAliasKey,
          } as Parameters<typeof prisma.locality.create>[0]["data"],
        });
        invalidateMongooseAdapterCache("Locality");
      }
    }
  }

  if (!localityRow) {
    throw new PropertyValidationError("Could not resolve a valid locality for the selected city.");
  }

  let subLocalityName: string | null = null;
  let validatedSubLocalityId: string | null = null;
  if (parsed.subLocalityId) {
    const subRow = await prisma.subLocality.findUnique({
      where: { id: parsed.subLocalityId },
    });
    if (!subRow || !subRow.isActive || subRow.localityId !== localityRow.id) {
      throw new PropertyValidationError(
        "Selected sector/sub-locality does not belong to the chosen locality."
      );
    }
    subLocalityName = subRow.name;
    validatedSubLocalityId = subRow.id;
  }

  // 3. Validate Dynamic Attributes via Taxonomy Field Engine (hydrating core Step 4/5 values seamlessly)
  const initialSchema = await getPropertyFieldSchema(
    typeDef.id,
    parsed.listingPurposeCode,
    parsed.dynamicAttributes
  );

  const hydratedDynamicInput=hydrateListingFieldValues(parsed,initialSchema.fields,parsed.dynamicAttributes??{});

  const schemaResult = await getPropertyFieldSchema(
    typeDef.id,
    parsed.listingPurposeCode,
    hydratedDynamicInput
  );

  let sanitizedDynamicAttrs: Record<string, unknown> = {};
  if (parsed.mode === "SUBMIT") {
    await (await import("@/modules/listing-payments/service")).assertPaidBrokerSubmission(actor, parsed.id);
    const dynValidation = validateDynamicFieldValues(
      schemaResult.fields,
      parsed.listingPurposeCode,
      hydratedDynamicInput
    );
    if (!dynValidation.valid) {
      const firstErr = Object.values(dynValidation.fieldErrors)[0];
      throw new PropertyValidationError(
        firstErr ?? "Please complete all required type-specific property fields."
      );
    }
    sanitizedDynamicAttrs = dynValidation.sanitizedValues;
  } else {
    // On DRAFT, prune unrelated fields but do not fail missing required dynamic fields
    const nonReqFields = schemaResult.fields.map((f) => ({ ...f, isRequired: false }));
    const dynPartial = validateDynamicFieldValues(
      nonReqFields,
      parsed.listingPurposeCode,
      hydratedDynamicInput
    );
    if (!dynPartial.valid) {
      const firstErr = Object.values(dynPartial.fieldErrors)[0];
      throw new PropertyValidationError(
        firstErr ?? "One or more entered specifications have invalid formats."
      );
    }
    sanitizedDynamicAttrs = dynPartial.sanitizedValues;
  }

  // 4. Validate Media Counts, Ownership of CmsAssets, and Cover Policy
  const photoMedia = parsed.media.filter(
    (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
  );
  const floorPlanMedia = parsed.media.filter((m) => m.mediaType === "FLOOR_PLAN");
  const videoMedia = parsed.media.filter((m) => m.mediaType === "VIDEO");
  const brochureMedia = parsed.media.filter((m) => m.mediaType === "BROCHURE");

  if (photoMedia.length > settings.maxImages) {
    throw new PropertyValidationError(
      `Maximum ${settings.maxImages} images allowed per listing.`
    );
  }
  if (floorPlanMedia.length > settings.maxFloorPlans) {
    throw new PropertyValidationError(
      `Maximum ${settings.maxFloorPlans} floor plans allowed per listing.`
    );
  }
  if (videoMedia.length > settings.maxVideos) {
    throw new PropertyValidationError(
      `Maximum ${settings.maxVideos} videos allowed per listing.`
    );
  }
  if (brochureMedia.length > settings.maxBrochures) {
    throw new PropertyValidationError(
      `Maximum ${settings.maxBrochures} brochure PDFs allowed per listing.`
    );
  }

  if (parsed.mode === "SUBMIT" && settings.requireCoverImage && photoMedia.length === 0) {
    throw new PropertyValidationError(
      "At least one property photograph is required before submitting for review."
    );
  }

  const assetIds = parsed.media
    .map((m) => m.assetId)
    .filter((id): id is string => Boolean(id));
  if (assetIds.length > 0) {
    const ownedAssets = await prisma.cmsAsset.findMany({
      where: { id: { in: assetIds } },
      select: { id: true, uploadedById: true, ownerUserId: true, agencyId: true, status: true, deletedAt: true },
    });
    const existingPropAssetIds = new Set(
      (existingRow?.media ?? []).map((m) => m.assetId).filter(Boolean)
    );
    const foundMap = new Map(ownedAssets.map((a) => [a.id, a]));
    for (const aId of assetIds) {
      const asset = foundMap.get(aId);
      if (!asset || asset.deletedAt) {
        throw new PropertyValidationError("Referenced uploaded media asset no longer exists.");
      }
      const sameOwner = asset.uploadedById === actor.userId || asset.ownerUserId === actor.userId;
      const sameAgency = Boolean(
        verifiedOrgId &&
        asset.agencyId === verifiedOrgId
      );
      if (
        !isModerator &&
        !sameOwner &&
        !sameAgency &&
        !existingPropAssetIds.has(aId)
      ) {
        throw new AuthorizationError(
          "You cannot attach media uploaded by another user account.",
          403
        );
      }
    }
  }

  // Ensure exactly one cover photo among IMAGE/SITE_PLAN items if any exist
  const normalizedMedia = parsed.media.map((m, idx) => ({ ...m, sortOrder: idx }));
  if (photoMedia.length > 0 && !normalizedMedia.some((m) => m.isPrimary && (m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"))) {
    const firstPhotoIdx = normalizedMedia.findIndex(
      (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
    );
    if (firstPhotoIdx >= 0 && normalizedMedia[firstPhotoIdx]) {
      normalizedMedia[firstPhotoIdx].isPrimary = true;
    }
  }

  // 5. Validate Amenities IDs
  const validAmenities =
    parsed.amenityIds.length > 0
      ? await prisma.propertyAmenity.findMany({
        where: { id: { in: parsed.amenityIds } },
        select: { id: true },
      })
      : [];
  const validAmenityIds = validAmenities.map((a) => a.id);

  // 6. Pricing Computation
  const isRental =
    parsed.listingPurposeCode === "RENT" || legacyCategory === "PG_COLIVING";
  const resolvedPriceFreq =
    parsed.priceFrequency ??
    (parsed.listingPurposeCode === "LEASE"
      ? "MONTHLY"
      : isRental
        ? "MONTHLY"
        : "ONE_TIME");

  const denomArea =
    parsed.carpetAreaSqft ??
    parsed.superBuiltUpAreaSqft ??
    parsed.builtUpAreaSqft ??
    parsed.plotAreaSqft ??
    null;

  const computedPricePerSqft =
    !isRental && parsed.price > 0 && denomArea && denomArea > 0
      ? Math.round(parsed.price / denomArea)
      : null;

  // 7. Determine Target Listing Status (ZERO bypass of moderation!)
  const fallbackTitle =
    parsed.title?.trim() ||
    `${typeDef.name} in ${localityRow.name}, ${cityRow.name}`;
  const fallbackDescription =
    parsed.description?.trim() ||
    "Draft listing saved prior to final submission.";

  let nextStatus: ListingStatus = (existingRow?.status as ListingStatus) ?? "DRAFT";
  let statusReason: string | null = null;
  let queuePendingRevision = false;

  // Paused and expired listings return to the site without another review, so their edits need one too.
  const wasPublished =
    existingRow?.status === "ACTIVE" ||
    (Boolean(existingRow?.publishedAt) &&
      ["PAUSED", "UNDER_OFFER", "EXPIRED"].includes(existingRow!.status));
  const publishedLocation =
    wasPublished && existingRow
      ? await prisma.location.findUnique({
          where: { id: existingRow.locationId },
          select: { city: true, locality: true, cityRefId: true, localityRefId: true, subLocalityRefId: true },
        })
      : null;
  const locationChanged = publishedLocation
    ? hasListingLocationChanged(publishedLocation, {
        cityId: cityRow.id,
        cityName: cityRow.name,
        localityId: localityRow.id,
        localityName: localityRow.name,
        subLocalityId: validatedSubLocalityId,
      })
    : false;
  const criticalChanged =
    Boolean(wasPublished) &&
    Boolean(existingRow) &&
    (existingRow!.title !== fallbackTitle ||
      Number(existingRow!.price.toString()) !== parsed.price ||
      existingRow!.propertyTypeDefinitionId !== typeDef.id ||
      existingRow!.listingPurposeCode !== parsed.listingPurposeCode ||
      existingRow!.bedrooms !== (parsed.bedrooms ?? null) ||
      existingRow!.description !== fallbackDescription ||
      locationChanged ||
      hasListingMediaChanged(existingRow!.media, normalizedMedia));

  if (wasPublished && criticalChanged && settings.reReviewOnCriticalEdit && !isModerator) {
    // Preserve live published listing online while queuing revision for moderation approval
    queuePendingRevision = true;
    nextStatus = existingRow!.status as ListingStatus;
    statusReason = "Critical edit to live listing saved as pending moderation revision";
  } else if (parsed.mode === "SUBMIT") {
    if ((settings.requireModeration || actor.roles.includes("BROKER") || actor.roles.includes("AGENCY_ADMIN") || actor.roles.includes("OWNER")) && !isModerator) {
      nextStatus = "PENDING_MODERATION";
      statusReason = existingRow?.status === "CHANGES_REQUESTED"
        ? "Resubmitted after requested changes"
        : "Submitted for moderation review";
    } else {
      // Authorized Super Admin / Moderator or direct-publish policy publishes immediately
      nextStatus = "ACTIVE";
      statusReason = isModerator
        ? "Published directly by Super Admin / Moderator"
        : "Direct publication per platform policy";
    }
  }

  const publicLocationSummary = [subLocalityName, localityRow.name, cityRow.name]
    .filter(Boolean)
    .join(", ");

  const advertiserName =
    parsed.advertiserDisplayName?.trim() || orgName || user.fullName;

  // 8. Transactional Save + Location Link + History + AuditLog
  const result = await prisma.$transaction(async (tx) => {
    if (parsed.mode === "SUBMIT") await (await import("@/modules/listing-payments/service")).assertPaidBrokerSubmission(actor, parsed.id);
    let locationRow = await tx.location.findFirst({
      where: {
        cityRefId: cityRow.id,
        localityRefId: localityRow.id,
        subLocalityRefId: validatedSubLocalityId,
      },
    });

    if (!locationRow) {
      const locToken = randomBytes(3).toString("hex");
      const locSlug = slugifySegment(
        `${subLocalityName ?? ""}-${localityRow.name}-${cityRow.name}-${locToken}`
      );
      locationRow = await tx.location.create({
        data: {
          slug: locSlug,
          country: "India",
          state: cityRow.state.name,
          city: cityRow.name,
          locality: localityRow.name,
          subLocality: subLocalityName,
          pincode: (parsed.pincode || localityRow.pincode || null) ?? null,
          latitude:
            parsed.latitude ??
            localityRow.latitude ??
            cityRow.latitude ??
            null,
          longitude:
            parsed.longitude ??
            localityRow.longitude ??
            cityRow.longitude ??
            null,
          cityRefId: cityRow.id,
          localityRefId: localityRow.id,
          subLocalityRefId: validatedSubLocalityId,
        },
      });
    } else if (parsed.latitude != null || parsed.pincode) {
      locationRow = await tx.location.update({
        where: { id: locationRow.id },
        data: {
          ...(parsed.pincode ? { pincode: parsed.pincode } : {}),
          ...(parsed.latitude != null ? { latitude: parsed.latitude } : {}),
          ...(parsed.longitude != null ? { longitude: parsed.longitude } : {}),
        },
      });
    }

    const commonData = {
      title: fallbackTitle,
      description: fallbackDescription,
      transactionType: legacyTransactionType,
      category: legacyCategory,
      propertyType: legacyPropertyType,
      status: nextStatus,
      organizationId: verifiedOrgId ?? existingRow?.organizationId ?? null,
      projectId: parsed.projectId ?? null,
      locationId: locationRow.id,
      categoryDefinitionId: resolvedCategoryId,
      propertyTypeDefinitionId: typeDef.id,
      listingPurposeCode: parsed.listingPurposeCode,
      fieldSchemaVersion: schemaResult.schemaVersion,
      dynamicAttributes: sanitizedDynamicAttrs as Prisma.InputJsonValue,
      price: parsed.price,
      pricePerSqft: computedPricePerSqft,
      priceFrequency: resolvedPriceFreq,
      securityDeposit: parsed.securityDeposit ?? null,
      maintenanceMonthly: parsed.maintenanceMonthly ?? null,
      isPriceNegotiable: parsed.isPriceNegotiable,
      bedrooms: parsed.bedrooms ?? null,
      bathrooms: parsed.bathrooms ?? null,
      balconies: parsed.balconies ?? null,
      carpetAreaSqft: parsed.carpetAreaSqft ?? null,
      builtUpAreaSqft: parsed.builtUpAreaSqft ?? null,
      superBuiltUpAreaSqft: parsed.superBuiltUpAreaSqft ?? null,
      plotAreaSqft: parsed.plotAreaSqft ?? null,
      floorNumber: parsed.floorNumber ?? null,
      totalFloors: parsed.totalFloors ?? null,
      coveredParkingCount: parsed.coveredParkingCount,
      openParkingCount: parsed.openParkingCount,
      furnishingStatus: parsed.furnishingStatus ?? null,
      facing: parsed.facing ?? null,
      possessionStatus: parsed.possessionStatus,
      availableFrom: parsed.availableFrom ? new Date(parsed.availableFrom) : null,
      propertyAgeYears: parsed.propertyAgeYears ?? null,
      reraRegistrationNo: parsed.reraRegistrationNo?.trim() || null,
      societyName: parsed.societyName?.trim() || null,
      privateAddress: parsed.privateAddress?.trim() || null,
      publicLocationSummary,
      contactPreference: parsed.contactPreference,
      advertiserDisplayName: advertiserName,
      highlightsText: parsed.highlightsText,
      ...(nextStatus === "PENDING_MODERATION" ? { submittedAt: new Date() } : {}),
      ...(nextStatus === "ACTIVE" && existingRow ? await (await import("@/modules/listing-payments/periods")).activateListingPeriod(existingRow.id) : {}),
      ...(nextStatus === "ACTIVE" && !existingRow?.publishedAt
        ? { publishedAt: new Date() }
        : {}),
    };

    let propertyId: string;
    let propertySlug: string;
    let propertyVersion: number;
    let referenceCode: string;

    if (existingRow && queuePendingRevision) {
      const revisionCandidate = {
        ...commonData,
        availableFrom: commonData.availableFrom ? commonData.availableFrom.toISOString() : null,
        amenityIds: validAmenityIds,
        media: normalizedMedia.map((m) => ({
          assetId: m.assetId ?? null,
          url: m.url,
          altText: m.altText ?? fallbackTitle,
          caption: m.caption ?? null,
          mediaType: m.mediaType,
          mimeType: m.mimeType ?? null,
          sizeBytes: m.sizeBytes ?? null,
          sortOrder: m.sortOrder,
          isPrimary: m.isPrimary,
          width: m.width ?? null,
          height: m.height ?? null,
          mediaCategory: m.mediaCategory ?? null,
          floorPlanTitle: m.floorPlanTitle ?? null,
          floorPlanAreaSqft: m.floorPlanAreaSqft ?? null,
        })),
      };

      const updatedRev = await tx.property.update({
        where: { id: existingRow.id },
        data: {
          pendingRevision: revisionCandidate as unknown as Prisma.InputJsonValue,
          pendingRevisionSubmittedAt: new Date(),
          pendingRevisionNote: statusReason,
          version: { increment: 1 },
        },
        select: { id: true, slug: true, referenceCode: true, version: true, status: true },
      });
      propertyId = updatedRev.id;
      propertySlug = updatedRev.slug;
      referenceCode = updatedRev.referenceCode;
      propertyVersion = updatedRev.version;

      await tx.propertyModerationHistory.create({
        data: {
          propertyId,
          actorId: actor.userId!,
          action: "REVISION_SUBMITTED",
          fromStatus: existingRow.status as ListingStatus,
          toStatus: existingRow.status as ListingStatus,
          reason: statusReason,
        },
      });

      await createUserNotification({
        userId: existingRow.ownerId,
        type: "LISTING_MODERATION",
        title: "Listing Revision Queued for Moderation",
        body:
          existingRow.status === "ACTIVE"
            ? `Your edits to "${existingRow.title}" were saved for moderation review while your live listing remains published.`
            : `Your edits to "${existingRow.title}" were saved for moderation review. The approved version stays unchanged until then.`,
        actionUrl: `/dashboard/owner/properties/${propertyId}`,
        metadata: { propertyId, referenceCode },
        tx,
      });
    } else if (existingRow) {
      const updated = await tx.property.update({
        where: { id: existingRow.id },
        data: {
          ...commonData,
          pendingRevision: Prisma.DbNull,
          pendingRevisionSubmittedAt: null,
          pendingRevisionNote: null,
          version: { increment: 1 },
          amenities: {
            set: validAmenityIds.map((id) => ({ id })),
          },
          media: {
            deleteMany: {},
            create: normalizedMedia.map((m) => ({
              assetId: m.assetId ?? null,
              url: m.url,
              altText: m.altText ?? fallbackTitle,
              caption: m.caption ?? null,
              mediaType: m.mediaType,
              mimeType: m.mimeType ?? null,
              sizeBytes: m.sizeBytes ?? null,
              sortOrder: m.sortOrder,
              isPrimary: m.isPrimary,
              width: m.width ?? null,
              height: m.height ?? null,
              mediaCategory: m.mediaCategory ?? null,
              floorPlanTitle: m.floorPlanTitle ?? null,
              floorPlanAreaSqft: m.floorPlanAreaSqft ?? null,
            })),
          },
        },
        select: { id: true, slug: true, referenceCode: true, version: true, status: true },
      });
      propertyId = updated.id;
      propertySlug = updated.slug;
      referenceCode = updated.referenceCode;
      propertyVersion = updated.version;
    } else {
      const ids = generateListingIdentifiers(
        fallbackTitle,
        localityRow.name,
        cityRow.name
      );
      const created = await tx.property.create({
        data: {
          slug: ids.slug,
          referenceCode: ids.referenceCode,
          ownerId: actor.userId!,
          listedById: actor.userId!,
          ...commonData,
          amenities: {
            connect: validAmenityIds.map((id) => ({ id })),
          },
          media: {
            create: normalizedMedia.map((m) => ({
              assetId: m.assetId ?? null,
              url: m.url,
              altText: m.altText ?? fallbackTitle,
              caption: m.caption ?? null,
              mediaType: m.mediaType,
              mimeType: m.mimeType ?? null,
              sizeBytes: m.sizeBytes ?? null,
              sortOrder: m.sortOrder,
              isPrimary: m.isPrimary,
              width: m.width ?? null,
              height: m.height ?? null,
              mediaCategory: m.mediaCategory ?? null,
              floorPlanTitle: m.floorPlanTitle ?? null,
              floorPlanAreaSqft: m.floorPlanAreaSqft ?? null,
            })),
          },
        },
        select: { id: true, slug: true, referenceCode: true, version: true, status: true },
      });
      propertyId = created.id;
      propertySlug = created.slug;
      referenceCode = created.referenceCode;
      propertyVersion = created.version;
    }

    if (!queuePendingRevision) {
      await syncEntityMediaReferences(
        tx,
        "PROPERTY_MEDIA",
        propertyId,
        normalizedMedia
          .filter((m) => Boolean(m.assetId))
          .map((m, idx) => ({
            assetId: m.assetId!,
            fieldKey: `${m.mediaType.toLowerCase()}_${idx}`,
            label: `${fallbackTitle} (${m.mediaType})`,
            href: nextStatus === "ACTIVE" ? `/property/${propertySlug}` : `/admin/properties/${propertyId}`,
            isPublished: nextStatus === "ACTIVE",
          }))
      );
    }

    if (!existingRow || existingRow.status !== nextStatus) {
      await tx.propertyStatusHistory.create({
        data: {
          propertyId,
          changedById: actor.userId!,
          fromStatus: existingRow ? (existingRow.status as ListingStatus) : null,
          toStatus: nextStatus,
          reason: statusReason,
        },
      });
      if (nextStatus === "PENDING_MODERATION") {
        await tx.propertyModerationHistory.create({
          data: {
            propertyId,
            actorId: actor.userId!,
            action: existingRow?.status === "CHANGES_REQUESTED" ? "RESUBMITTED" : "SUBMITTED",
            fromStatus: existingRow ? (existingRow.status as ListingStatus) : null,
            toStatus: nextStatus,
            reason: statusReason,
          },
        });
        await createUserNotification({
          userId: existingRow?.ownerId ?? actor.userId!,
          type: "LISTING_MODERATION",
          title: "Property Submitted for Verification",
          body: `Listing "${fallbackTitle}" (${referenceCode}) is now in the property25 moderation queue.`,
          actionUrl: `/dashboard/owner/properties/${propertyId}`,
          metadata: { propertyId, referenceCode, status: nextStatus },
          tx,
        });
      }
    }

    if (
      verifiedOrgId &&
      prisma.propertyAssignment &&
      typeof prisma.propertyAssignment.findFirst === "function"
    ) {
      const effectiveAssigneeId =
        targetAssigneeUserId ??
        (!existingRow && orgMembershipRole === "AGENT" ? actor.userId! : null);

      if (effectiveAssigneeId) {
        const currentPrimary = await tx.propertyAssignment.findFirst({
          where: { propertyId, organizationId: verifiedOrgId, isActive: true },
          select: { id: true, assignedToUserId: true },
        });
        if (!currentPrimary || currentPrimary.assignedToUserId !== effectiveAssigneeId) {
          await tx.propertyAssignment.updateMany({
            where: { propertyId, isActive: true },
            data: { isActive: false, unassignedAt: new Date(), unassignedById: actor.userId! },
          });
          await tx.propertyAssignment.create({
            data: {
              propertyId,
              organizationId: verifiedOrgId,
              assignedToUserId: effectiveAssigneeId,
              assignedByUserId: actor.userId!,
              isActive: true,
              note: "Assigned during listing creation/update",
            },
          });
          if (effectiveAssigneeId !== actor.userId) {
            await createUserNotification({
              userId: effectiveAssigneeId,
              type: "SYSTEM_ANNOUNCEMENT",
              title: "New Agency Property Assigned",
              body: `"${fallbackTitle}" (${referenceCode}) has been assigned to you.`,
              actionUrl: `/dashboard/broker/properties/${propertyId}`,
              metadata: { propertyId, referenceCode, organizationId: verifiedOrgId },
              tx,
            });
          }
        }
      }
    }

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        organizationId: verifiedOrgId,
        action: queuePendingRevision
          ? "property.listing.pending_revision_saved"
          : existingRow
            ? parsed.mode === "SUBMIT"
              ? "property.listing.submit"
              : "property.listing.update"
            : parsed.mode === "SUBMIT"
              ? "property.listing.create_and_submit"
              : "property.listing.create_draft",
        entityType: "Property",
        entityId: propertyId,
        previousState: existingRow ? { status: existingRow.status, version: existingRow.version } : undefined,
        nextState: {
          status: nextStatus,
          version: propertyVersion,
          purpose: parsed.listingPurposeCode,
          propertyTypeId: typeDef.id,
          queuePendingRevision,
        },
      },
    });

    if (parsed.mode === "SUBMIT" && nextStatus === "PENDING_MODERATION") await (await import("@/modules/listing-payments/service")).recordBrokerSubmission(actor, propertyId);
    return {
      id: propertyId,
      slug: propertySlug,
      referenceCode,
      status: nextStatus as ListingStatusValue,
      version: propertyVersion,
      requiresModeration: nextStatus === "PENDING_MODERATION" || queuePendingRevision,
      hasPendingRevision: queuePendingRevision,
    };
  });

  return result;
}

export async function executeOwnerPropertyStatusAction(
  actor: AuthorizationActor,
  propertyId: string,
  rawInput: unknown
) {
  const input = ownerPropertyStatusActionSchema.parse(rawInput);
  if ((input.action === "SUBMIT" || input.action === "RESUBMIT") && (actor.roles.includes("BROKER") || actor.roles.includes("AGENCY_ADMIN")) && !actor.roles.includes("SUPER_ADMIN")) {
    const draft = await getEditablePropertyDraft(actor, propertyId);
    return saveOrSubmitPropertyListing(actor, { ...draft, mode: "SUBMIT", expectedVersion: input.expectedVersion ?? draft.version });
  }
  const settings = await getPropertyPostingSettings();
  const { existing } = await assertPropertyMutationAccess(actor, propertyId);

  if (
    input.expectedVersion !== undefined &&
    existing.version !== input.expectedVersion
  ) {
    throw new PropertyConflictError(
      "Listing changed in another session. Refresh before changing its status."
    );
  }

  const currentStatus = existing.status as ListingStatusValue;
  let targetStatus: ListingStatusValue;

  switch (input.action) {
    case "SUBMIT":
    case "RESUBMIT":
      await (await import("@/modules/listing-payments/service")).assertPaidBrokerSubmission(actor, propertyId);
      if (
        currentStatus !== "DRAFT" &&
        currentStatus !== "CHANGES_REQUESTED" &&
        currentStatus !== "REJECTED"
      ) {
        throw new PropertyValidationError(
          `Cannot submit listing from "${currentStatus}" state.`
        );
      }
      if (!existing.title || existing.title.length < 10) {
        throw new PropertyValidationError("Add a valid title before submitting for review.");
      }
      if (settings.requireCoverImage && existing.media.filter((m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN").length === 0) {
        throw new PropertyValidationError("Upload at least one property photo before submitting for review.");
      }
      targetStatus = settings.requireModeration || actor.roles.includes("BROKER") || actor.roles.includes("AGENCY_ADMIN") || actor.roles.includes("OWNER") ? "PENDING_MODERATION" : "ACTIVE";
      break;
    case "PAUSE":
      if (!settings.allowPausePublished) {
        throw new PropertyValidationError("Pausing published listings is disabled by administrator settings.");
      }
      if (currentStatus !== "ACTIVE" && currentStatus !== "UNDER_OFFER") {
        throw new PropertyValidationError("Only published listings can be paused.");
      }
      targetStatus = "PAUSED";
      break;
    case "RESUME":
      if (currentStatus !== "PAUSED") {
        throw new PropertyValidationError("Only paused listings can be resumed.");
      }
      targetStatus = "ACTIVE";
      break;
    case "MARK_SOLD":
      if (currentStatus !== "ACTIVE" && currentStatus !== "PAUSED" && currentStatus !== "UNDER_OFFER") {
        throw new PropertyValidationError("Only active or paused listings can be marked Sold.");
      }
      targetStatus = "SOLD";
      break;
    case "MARK_RENTED":
      if (currentStatus !== "ACTIVE" && currentStatus !== "PAUSED" && currentStatus !== "UNDER_OFFER") {
        throw new PropertyValidationError("Only active or paused listings can be marked Rented.");
      }
      targetStatus = "RENTED";
      break;
    case "REOPEN_DRAFT":
      if (currentStatus !== "REJECTED" && currentStatus !== "CHANGES_REQUESTED") {
        throw new PropertyValidationError("Only rejected or change-requested listings can reopen as Draft.");
      }
      targetStatus = "DRAFT";
      break;
    case "ARCHIVE":
      targetStatus = "ARCHIVED";
      break;
  }

  const statusResult = await prisma.$transaction(async (tx) => {
    if (actor.roles.includes("OWNER") && ["SUBMIT","RESUBMIT","RESUME"].includes(input.action)) await (await import("@/modules/listing-payments/owner-entitlement")).assertOwnerSubmission(actor,propertyId);
    const updated = await tx.property.update({
      where: { id: existing.id },
      data: {
        status: targetStatus,
        version: { increment: 1 },
        ...(targetStatus === "PENDING_MODERATION" ? { submittedAt: new Date() } : {}),
        ...(targetStatus === "PAUSED" ? { pausedAt: new Date() } : {}),
        ...(targetStatus === "ACTIVE" ? { pausedAt: null, publishedAt: existing.publishedAt ?? new Date() } : {}),
      },
      select: {
        id: true,
        slug: true,
        status: true,
        version: true,
      },
    });

    await (await import("@/modules/listing-payments/owner-entitlement")).releaseOwnerEntitlement(existing.id,targetStatus,updated.version);
    await tx.propertyStatusHistory.create({
      data: {
        propertyId: existing.id,
        changedById: actor.userId!,
        fromStatus: existing.status,
        toStatus: targetStatus,
        reason: input.reason ?? input.action,
      },
    });

    if (targetStatus === "PENDING_MODERATION" || targetStatus === "PAUSED") {
      await tx.propertyModerationHistory.create({
        data: {
          propertyId: existing.id,
          actorId: actor.userId!,
          action: input.action,
          fromStatus: existing.status,
          toStatus: targetStatus,
          reason: input.reason ?? null,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: `property.owner.${input.action.toLowerCase()}`,
        entityType: "Property",
        entityId: existing.id,
        previousState: { status: existing.status, version: existing.version },
        nextState: { status: updated.status, version: updated.version },
      },
    });

    const ownerNotificationMap: Record<string, { title: string; body: string }> = {
      SUBMIT: {
        title: "Property Submitted for Verification",
        body: `Your listing "${existing.title}" has been submitted for moderation review.`,
      },
      RESUBMIT: {
        title: "Property Resubmitted for Moderation",
        body: `Your updated listing "${existing.title}" has been resubmitted for moderation.`,
      },
      PAUSE: {
        title: "Listing Paused",
        body: `Your listing "${existing.title}" is now paused and hidden from public search.`,
      },
      RESUME: {
        title: "Listing Resumed Publicly",
        body: `Your listing "${existing.title}" is back live on property25 search.`,
      },
      MARK_SOLD: {
        title: "Listing Marked as Sold",
        body: `Congratulations! "${existing.title}" has been marked Sold and moved to closed archive.`,
      },
      MARK_RENTED: {
        title: "Listing Marked as Rented",
        body: `Congratulations! "${existing.title}" has been marked Rented and moved to closed archive.`,
      },
    };

    const notice = ownerNotificationMap[input.action];
    if (notice) {
      await createUserNotification({
        userId: existing.ownerId,
        type: "LISTING_MODERATION",
        title: notice.title,
        body: notice.body,
        actionUrl: `/dashboard/owner/properties/${existing.id}`,
        metadata: { propertyId: existing.id, status: updated.status, action: input.action },
        tx,
      });
    }

    return updated;
  });
  invalidatePublicMarketplaceCache({
    tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES],
  });
  return statusResult;
}

export async function getEditablePropertyDraft(
  actor: AuthorizationActor,
  propertyId: string
) {
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection string is not configured.");
  }
  await assertPropertyMutationAccess(actor, propertyId);

  const row = await prisma.property.findUnique({
    where: { id: propertyId },
    include: {
      location: {
        select: {
          id: true,
          city: true,
          state: true,
          locality: true,
          subLocality: true,
          pincode: true,
          latitude: true,
          longitude: true,
          cityRefId: true,
          localityRefId: true,
          subLocalityRefId: true,
        },
      },
      media: { orderBy: [{ sortOrder: "asc" }] },
      amenities: { select: { id: true } },
      moderationHistory: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  if (!row || row.deletedAt !== null) {
    throw new PropertyNotFoundError("Property listing was not found.");
  }

  const cityMeta = row.location.cityRefId
    ? await prisma.city.findUnique({
      where: { id: row.location.cityRefId },
      select: { stateId: true, districtId: true },
    })
    : null;

  return {
    id: row.id,
    slug: row.slug,
    referenceCode: row.referenceCode,
    status: row.status as ListingStatusValue,
    version: row.version,
    moderationReason: row.moderationReason,
    listingPurposeCode:
      (row.listingPurposeCode as "BUY" | "RENT" | "LEASE") ??
      (row.transactionType === "RENT" || row.transactionType === "PG" ? "RENT" : "BUY"),
    categoryDefinitionId: row.categoryDefinitionId ?? null,
    propertyTypeDefinitionId: row.propertyTypeDefinitionId ?? null,
    stateId: cityMeta?.stateId ?? null,
    districtId: cityMeta?.districtId ?? null,
    cityId: row.location.cityRefId ?? "",
    localityId: row.location.localityRefId ?? "",
    subLocalityId: row.location.subLocalityRefId ?? null,
    cityName: row.location.city,
    localityName: row.location.locality,
    subLocalityName: row.location.subLocality,
    societyName: row.societyName ?? "",
    privateAddress: row.privateAddress ?? "",
    pincode: row.location.pincode ?? "",
    latitude: row.location.latitude ? Number(row.location.latitude.toString()) : null,
    longitude: row.location.longitude ? Number(row.location.longitude.toString()) : null,
    title: row.title,
    description: row.description,
    highlightsText: row.highlightsText,
    price: Number(row.price.toString()),
    priceFrequency:
      (row.priceFrequency as "ONE_TIME" | "MONTHLY" | "YEARLY") ?? "ONE_TIME",
    securityDeposit: row.securityDeposit ? Number(row.securityDeposit.toString()) : null,
    maintenanceMonthly: row.maintenanceMonthly
      ? Number(row.maintenanceMonthly.toString())
      : null,
    isPriceNegotiable: row.isPriceNegotiable,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    balconies: row.balconies,
    carpetAreaSqft: row.carpetAreaSqft ? Number(row.carpetAreaSqft.toString()) : null,
    builtUpAreaSqft: row.builtUpAreaSqft ? Number(row.builtUpAreaSqft.toString()) : null,
    superBuiltUpAreaSqft: row.superBuiltUpAreaSqft
      ? Number(row.superBuiltUpAreaSqft.toString())
      : null,
    plotAreaSqft: row.plotAreaSqft ? Number(row.plotAreaSqft.toString()) : null,
    floorNumber: row.floorNumber,
    totalFloors: row.totalFloors,
    coveredParkingCount: row.coveredParkingCount,
    openParkingCount: row.openParkingCount,
    furnishingStatus: row.furnishingStatus,
    facing: row.facing,
    possessionStatus: row.possessionStatus,
    availableFrom: row.availableFrom?.toISOString().split("T")[0] ?? "",
    propertyAgeYears: row.propertyAgeYears,
    reraRegistrationNo: row.reraRegistrationNo ?? "",
    contactPreference:
      (row.contactPreference as "PLATFORM_ENQUIRY" | "BUSINESS_PHONE" | "CALLBACK_ONLY") ??
      "PLATFORM_ENQUIRY",
    advertiserDisplayName: row.advertiserDisplayName ?? "",
    organizationId: row.organizationId,
    projectId: row.projectId,
    amenityIds: row.amenities.map((a) => a.id),
    dynamicAttributes:
      row.dynamicAttributes && typeof row.dynamicAttributes === "object"
        ? (row.dynamicAttributes as Record<string, unknown>)
        : {},
    media: row.media.map((m) => ({
      id: m.id,
      assetId: m.assetId,
      url: m.url,
      mediaType: m.mediaType,
      mimeType: m.mimeType,
      sizeBytes: m.sizeBytes,
      sortOrder: m.sortOrder,
      isPrimary: m.isPrimary,
      altText: m.altText ?? "",
      caption: m.caption ?? "",
      mediaCategory: m.mediaCategory ?? "",
      floorPlanTitle: m.floorPlanTitle ?? "",
      floorPlanAreaSqft: m.floorPlanAreaSqft,
      width: m.width,
      height: m.height,
    })),
    moderationHistory: row.moderationHistory.map((h) => ({
      id: h.id,
      action: h.action,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      reason: h.reason,
      createdAt: h.createdAt.toISOString(),
    })),
  };
}

export interface ManagedPropertyRowDto {
  id: string;
  slug: string;
  referenceCode: string;
  title: string;
  status: ListingStatusValue;
  version: number;
  purposeCode: string;
  categoryName: string;
  propertyTypeName: string;
  city: string;
  locality: string;
  price: number;
  priceFrequency: string | null;
  coverImageUrl: string | null;
  mediaCount: number;
  viewsTotal: number;
  uniqueViewsTotal: number;
  enquiryCount: number;
  favoriteCount: number;
  hasPendingRevision: boolean;
  moderationReason: string | null;
  isVerified: boolean;
  updatedAt: string;
  publishedAt: string | null;
  expiresAt?: string | null;
  organizationId?: string | null;
  organizationName?: string | null;
  assignedToUserId?: string | null;
  assignedToName?: string | null;
  ownerName?: string | null;
}

export async function listManagedProperties(
  actor: AuthorizationActor,
  filters?: {
    status?: string;
    ids?: string[];
    statuses?: string[];
    category?: string;
    city?: string;
    q?: string;
    sort?: string;
    scope?: string;
    assignedToUserId?: string;
    page?: number;
    pageSize?: number;
  }
) {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to view your properties.", 401);
  }
  assertFutureModuleAvailable(actor, "Property Listing Management");
  if (!isDatabaseConfigured()) {
    return {
      items: [] as ManagedPropertyRowDto[],
      totalCount: 0,
      statusCounts: {} as Record<string, number>,
      page: 1,
      pageSize: 12,
      totalPages: 0,
    };
  }

  const manageableOrgIds = actor.organizations
    .filter(
      (org) =>
        org.isActive &&
        hasPermission(actor, "property:manage_org_inventory", org.organizationId)
    )
    .map((org) => org.organizationId);

  const scope = filters?.scope ?? "all";
  let scopeWhere: Prisma.PropertyWhereInput;

  if (scope === "mine") {
    scopeWhere = {
      deletedAt: null,
      OR: [{ ownerId: actor.userId }, { listedById: actor.userId }],
    };
  } else if (scope === "assigned") {
    scopeWhere = {
      deletedAt: null,
      assignments: {
        some: {
          assignedToUserId: actor.userId,
          isActive: true,
          organization: {
            deletedAt: null,
            status: { not: "SUSPENDED" },
            memberships: { some: { userId: actor.userId, status: "ACTIVE" } },
          },
        },
      },
    };
  } else if (scope === "agency") {
    scopeWhere =
      manageableOrgIds.length > 0
        ? { deletedAt: null, organizationId: { in: manageableOrgIds } }
        : {
          deletedAt: null,
          id: "__no_agency_access__",
        };
  } else {
    scopeWhere = {
      deletedAt: null,
      OR: [
        { ownerId: actor.userId },
        { listedById: actor.userId },
        ...(manageableOrgIds.length > 0
          ? [{ organizationId: { in: manageableOrgIds } }]
          : []),
        {
          assignments: {
            some: {
              assignedToUserId: actor.userId,
              isActive: true,
              organization: {
                deletedAt: null,
                status: { not: "SUSPENDED" },
                memberships: { some: { userId: actor.userId, status: "ACTIVE" } },
              },
            },
          },
        },
      ],
    };
  }

  const queryWhere: Prisma.PropertyWhereInput = {
    ...scopeWhere,
    ...(filters?.ids ? { id: { in: filters.ids } } : {}),
    ...(filters?.statuses ? { status: { in: filters.statuses } } : {}),
    ...(filters?.status && filters.status !== "ALL"
      ? { status: filters.status as ListingStatus }
      : {}),
    ...(filters?.category && filters.category !== "ALL"
      ? { category: filters.category as PropertyCategory }
      : {}),
    ...(filters?.assignedToUserId
      ? {
        assignments: {
          some: { assignedToUserId: filters.assignedToUserId, isActive: true },
        },
      }
      : {}),
    ...(filters?.city?.trim()
      ? { location: { city: { contains: filters.city.trim(), mode: "insensitive" } } }
      : {}),
    ...(filters?.q?.trim()
      ? {
        AND: [
          {
            OR: [
              { title: { contains: filters.q.trim(), mode: "insensitive" } },
              { referenceCode: { contains: filters.q.trim(), mode: "insensitive" } },
            ],
          },
        ],
      }
      : {}),
  };

  if (filters?.status === "EXPIRED") {
    delete queryWhere.status;
    queryWhere.AND = [...(Array.isArray(queryWhere.AND) ? queryWhere.AND : []), {OR:[{status:"EXPIRED"},{status:{in:["ACTIVE","PAUSED","UNDER_OFFER"]},expiresAt:{lte:new Date()}}]}];
  } else if (filters?.status === "ACTIVE") {
    queryWhere.AND = [...(Array.isArray(queryWhere.AND) ? queryWhere.AND : []), {OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]}];
  }
  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.max(1, Math.min(30, filters?.pageSize ?? 12));
  const orderBy: Prisma.PropertyOrderByWithRelationInput[] =
    filters?.sort === "price_asc"
      ? [{ price: "asc" }, { updatedAt: "desc" }]
      : filters?.sort === "price_desc"
        ? [{ price: "desc" }, { updatedAt: "desc" }]
        : filters?.sort === "views_desc"
          ? [{ viewsTotal: "desc" }, { updatedAt: "desc" }]
          : filters?.sort === "created_desc" ? [{ createdAt: "desc" }] : [{ updatedAt: "desc" }];

  const [rows, totalCount, grouped] = await Promise.all([
    prisma.property.findMany({
      where: queryWhere,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        location: { select: { city: true, locality: true } },
        categoryDefinition: { select: { name: true } },
        propertyTypeDefinition: { select: { name: true } },
        organization: { select: { id: true, name: true } },
        owner: { select: { fullName: true } },
        assignments: {
          where: { isActive: true },
          take: 1,
          select: {
            assignedToUserId: true,
            assignedTo: { select: { fullName: true } },
          },
        },
        media: {
          where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
          select: { url: true },
        },
        _count: { select: { media: true, enquiries: true, savedBy: true } },
      },
    }),
    prisma.property.count({ where: queryWhere }),
    prisma.property.groupBy({
      by: ["status"],
      where: scopeWhere,
      _count: { _all: true },
    }),
  ]);

  const statusCounts: Record<string, number> = {};
  for (const g of grouped) {
    statusCounts[g.status] = g._count._all;
  }

  return {
    items: rows.map((row): ManagedPropertyRowDto => {
      const counts = row._count as { media?: number; enquiries?: number; savedBy?: number };
      const activeAssignment = Array.isArray(row.assignments) ? row.assignments[0] : undefined;
      return {
        id: row.id,
        slug: row.slug,
        referenceCode: row.referenceCode,
        title: row.title,
        status: row.status as ListingStatusValue,
        version: row.version,
        purposeCode: row.listingPurposeCode ?? row.transactionType,
        categoryName: row.categoryDefinition?.name ?? row.category,
        propertyTypeName: row.propertyTypeDefinition?.name ?? row.propertyType,
        city: row.location.city,
        locality: row.location.locality,
        price: Number(row.price.toString()),
        priceFrequency: row.priceFrequency,
        coverImageUrl: row.media[0]?.url ?? null,
        mediaCount: counts.media ?? 0,
        viewsTotal: row.viewsTotal ?? 0,
        uniqueViewsTotal: row.uniqueViewsTotal ?? 0,
        enquiryCount: counts.enquiries ?? 0,
        favoriteCount: counts.savedBy ?? 0,
        hasPendingRevision: Boolean(row.pendingRevisionSubmittedAt),
        moderationReason: row.moderationReason,
        isVerified: row.isVerified,
        updatedAt: row.updatedAt.toISOString(),
        publishedAt: row.publishedAt?.toISOString() ?? null,
        expiresAt: row.expiresAt?.toISOString() ?? null,
        organizationId: row.organization?.id ?? row.organizationId ?? null,
        organizationName: row.organization?.name ?? null,
        assignedToUserId: activeAssignment?.assignedToUserId ?? null,
        assignedToName: activeAssignment?.assignedTo?.fullName ?? null,
        ownerName: row.owner?.fullName ?? null,
      };
    }),
    totalCount,
    statusCounts,
    page,
    pageSize,
    totalPages: Math.ceil(totalCount / pageSize),
  };
}
