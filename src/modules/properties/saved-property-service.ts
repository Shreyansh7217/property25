import { cache } from "react";
import { Prisma } from "@/lib/db/types";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { assertFutureModuleAvailable, isAdminActor } from "@/lib/config/launch-mode";
import {
  assertFeatureEnabledServer,
  isFeatureEnabledServer,
} from "@/modules/features/service";
import {
  buildPublicActivePropertyWhere,
  mapPropertyToSummary,
  PUBLIC_PROPERTY_INCLUDE,
} from "@/modules/properties/service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import type { DatabaseConnectionStatus, PropertySummary } from "@/types";

const MAX_SAVED_PROPERTIES_PER_USER = 100;

export const savePropertyInputSchema = z
  .object({
    propertyId: z.string().trim().min(4).max(64),
    notes: z.string().trim().max(300).optional().nullable(),
  })
  .strict();

export interface UnavailableSavedPropertyItem {
  propertyId: string;
  savedAt: string;
  notes: string | null;
  statusLabel: string;
}

export interface SavedPropertiesListResult {
  items: PropertySummary[];
  unavailableItems: UnavailableSavedPropertyItem[];
  savedMeta: Record<string, { savedAt: string; notes: string | null }>;
  totalCount: number;
  dbStatus: DatabaseConnectionStatus;
}

type AuthenticatedActor = AuthorizationActor & {
  userId: string;
  isAuthenticated: true;
};

async function assertSavedPropertyAccess(
  actor: AuthorizationActor | null
): Promise<AuthenticatedActor> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Please sign in to save and view favorite properties.",
      401,
      "UNAUTHENTICATED"
    );
  }
  assertFutureModuleAvailable(actor, "Saved Properties");

  if (!isAdminActor(actor)) {
    const [buyerEnabled, tenantEnabled] = await Promise.all([
      isFeatureEnabledServer("buyer_dashboard"),
      isFeatureEnabledServer("tenant_dashboard"),
    ]);
    if (!buyerEnabled && !tenantEnabled) {
      await assertFeatureEnabledServer("buyer_dashboard", actor, {
        allowAdminBypass: true,
        customLabel: "Buyer & Tenant Saved Properties",
      });
    }
  }

  return actor as AuthenticatedActor;
}

function unavailableLabelForStatus(status?: string | null, deleted?: boolean): string {
  if (deleted) return "Listing removed";
  switch (status) {
    case "SOLD":
      return "Listing marked as Sold";
    case "RENTED":
      return "Listing marked as Rented";
    case "PAUSED":
      return "Listing temporarily paused";
    case "ARCHIVED":
      return "Listing archived";
    default:
      return "Listing no longer publicly available";
  }
}

export async function getUserSavedPropertyIds(
  actor: AuthorizationActor | null
): Promise<string[]> {
  if (!actor || !actor.isAuthenticated || !actor.userId || !isDatabaseConfigured()) {
    return [];
  }

  try {
    const rows = await prisma.savedProperty.findMany({
      where: {
        userId: actor.userId,
        property: buildPublicActivePropertyWhere(),
      },
      select: { propertyId: true },
      take: 500,
    });
    return rows.map((r) => r.propertyId);
  } catch {
    return [];
  }
}

/** One read per request, shared by the layout and the page. */
export const getCachedSavedPropertyIds = cache(getUserSavedPropertyIds);

/**
 * Lists a user's saved properties with strict publication safety (BE-07 Phase 15):
 * - Public ACTIVE properties appear in `items`.
 * - Unpublished, paused, sold, rented, archived, or deleted listings NEVER expose private
 *   draft titles, descriptions, prices, or links — they appear only as safe unavailable
 *   placeholders in `unavailableItems` so the user can remove stale shortlist references.
 */
export async function listUserSavedProperties(
  actor: AuthorizationActor | null
): Promise<SavedPropertiesListResult> {
  const user = await assertSavedPropertyAccess(actor);

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      unavailableItems: [],
      savedMeta: {},
      totalCount: 0,
      dbStatus: "unconfigured",
    };
  }

  try {
    const rows = await prisma.savedProperty.findMany({
      where: { userId: user.userId },
      include: {
        property: {
          include: {
            ...PUBLIC_PROPERTY_INCLUDE,
            owner: { select: { roles: true, status: true, deletedAt: true } },
          },
        },
      },
      orderBy: [{ createdAt: "desc" }],
      take: MAX_SAVED_PROPERTIES_PER_USER,
    });

    const savedMeta: SavedPropertiesListResult["savedMeta"] = {};
    const items: PropertySummary[] = [];
    const unavailableItems: UnavailableSavedPropertyItem[] = [];
    const now = new Date();

    for (const row of rows) {
      const prop = row.property as
        | (typeof row.property & {
            status?: string;
            deletedAt?: Date | null;
            expiresAt?: Date | null;
            owner?: { status?: string; deletedAt?: Date | null } | null;
          })
        | null;

      const isPubliclyActive =
        Boolean(prop) &&
        prop?.status === "ACTIVE" &&
        prop?.deletedAt == null &&
        // An expired listing has no public page either; it used to be shown here as available.
        (prop?.expiresAt == null || prop.expiresAt > now) &&
        // Without its advertiser a listing cannot be shown, and must not take the whole list down.
        prop?.owner?.status === "ACTIVE" &&
        prop.owner.deletedAt == null;

      if (isPubliclyActive && prop) {
        items.push(mapPropertyToSummary(prop));
        savedMeta[row.propertyId] = {
          savedAt: row.createdAt.toISOString(),
          notes: row.notes,
        };
      } else {
        unavailableItems.push({
          propertyId: row.propertyId,
          savedAt: row.createdAt.toISOString(),
          notes: row.notes,
          statusLabel:
            prop?.status === "ACTIVE" && !prop.deletedAt && prop.expiresAt && prop.expiresAt <= now
              ? "Listing expired"
              : unavailableLabelForStatus(prop?.status, Boolean(prop?.deletedAt)),
        });
      }
    }

    return {
      items,
      unavailableItems,
      savedMeta,
      totalCount: items.length,
      dbStatus: "connected",
    };
  } catch (error) {
    console.error("[saved-properties] The list could not be read:", error instanceof Error ? error.name : "UnknownError");
    return {
      items: [],
      unavailableItems: [],
      savedMeta: {},
      totalCount: 0,
      dbStatus: "unreachable",
    };
  }
}

export async function savePropertyForUser(
  actor: AuthorizationActor | null,
  rawInput: unknown
): Promise<{ saved: true; propertyId: string; createdAt: string }> {
  const user = await assertSavedPropertyAccess(actor);
  assertPermission(user, "property:save");

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database is required to save favorite properties.");
  }

  const input = savePropertyInputSchema.parse(rawInput);

  // Ensure the target property genuinely exists and is publicly ACTIVE
  const targetProperty = await prisma.property.findFirst({
    where: buildPublicActivePropertyWhere({ id: input.propertyId }),
    select: { id: true, referenceCode: true },
  });

  if (!targetProperty) {
    throw new PropertyNotFoundError(
      "This property listing does not exist or is no longer active."
    );
  }

  const existing = await prisma.savedProperty.findUnique({
    where: {
      userId_propertyId: {
        userId: user.userId,
        propertyId: targetProperty.id,
      },
    },
  });

  if (existing) {
    return {
      saved: true,
      propertyId: existing.propertyId,
      createdAt: existing.createdAt.toISOString(),
    };
  }

  const currentCount = await prisma.savedProperty.count({
    where: { userId: user.userId },
  });
  if (currentCount >= MAX_SAVED_PROPERTIES_PER_USER) {
    throw new PropertyConflictError(
      `You can keep up to ${MAX_SAVED_PROPERTIES_PER_USER} saved properties. Remove an older favorite first.`
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.savedProperty.create({
      data: {
        userId: user.userId,
        propertyId: targetProperty.id,
        notes: input.notes ?? null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.userId,
        action: "property.saved.create",
        entityType: "SavedProperty",
        entityId: row.id,
        previousState: Prisma.DbNull,
        nextState: {
          propertyId: targetProperty.id,
          referenceCode: targetProperty.referenceCode,
        },
      },
    });

    return row;
  });

  return {
    saved: true,
    propertyId: created.propertyId,
    createdAt: created.createdAt.toISOString(),
  };
}

export const savedPropertyNoteSchema = z
  .object({ notes: z.string().trim().max(300, "Keep the note under 300 characters.").nullable() })
  .strict();

/** A private note on one saved property. Only the account that saved it can read or change it. */
export async function updateSavedPropertyNote(
  actor: AuthorizationActor | null,
  propertyId: string,
  rawInput: unknown
): Promise<{ propertyId: string; notes: string | null }> {
  const user = await assertSavedPropertyAccess(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database is required to update saved properties.");
  }
  const input = savedPropertyNoteSchema.parse(rawInput);
  const notes = input.notes || null;
  const updated = await prisma.savedProperty.updateMany({
    where: { userId: user.userId, propertyId },
    data: { notes },
  });
  if (updated.count !== 1) {
    throw new PropertyNotFoundError("Saved property was not found in your account.");
  }
  return { propertyId, notes };
}

export async function removeSavedPropertyForUser(
  actor: AuthorizationActor | null,
  propertyId: string
): Promise<{ removed: true; propertyId: string }> {
  const user = await assertSavedPropertyAccess(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database is required to remove saved properties.");
  }

  const existing = await prisma.savedProperty.findFirst({
    where: {
      userId: user.userId,
      propertyId,
    },
  });

  if (!existing) {
    throw new PropertyNotFoundError("Saved property was not found in your account.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.savedProperty.delete({ where: { id: existing.id } });
    await tx.auditLog.create({
      data: {
        actorId: user.userId,
        action: "property.saved.remove",
        entityType: "SavedProperty",
        entityId: existing.id,
        previousState: { propertyId: existing.propertyId },
        nextState: Prisma.DbNull,
      },
    });
  });

  return { removed: true, propertyId };
}
