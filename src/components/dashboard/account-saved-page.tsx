import { SavedPropertiesView } from "@/components/dashboard/saved-properties-view";
import type { getCurrentActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { listUserSavedProperties } from "@/modules/properties/saved-property-service";

/** The account's saved list. The dashboard and the public `/saved` page both show it. */
export async function AccountSavedPage({
  actor,
  purpose,
  withSearches = true,
}: {
  actor: Awaited<ReturnType<typeof getCurrentActor>>;
  purpose?: string;
  /** Off where saved searches have a page of their own. */
  withSearches?: boolean;
}) {
  const dbReady = isDatabaseConfigured() && Boolean(actor.userId);
  const [result, savedSearches, unreadNotifications] = await Promise.all([
    listUserSavedProperties(actor),
    withSearches && dbReady && actor.userId
      ? prisma.savedSearch.findMany({
          where: { userId: actor.userId, isActive: true },
          orderBy: { updatedAt: "desc" },
          take: 12,
          select: {
            id: true,
            name: true,
            purposeCode: true,
            serializedQuery: true,
            alertFrequency: true,
          },
        })
      : Promise.resolve([]),
    dbReady && actor.userId
      ? prisma.notification.count({
          where: { userId: actor.userId, readAt: null, archivedAt: null },
        })
      : Promise.resolve(0),
  ]);

  return (
    <SavedPropertiesView
      // A list that changed on the server starts the view afresh.
      key={result.items.map((item) => item.id).join(",")}
      initialItems={result.items}
      initialUnavailableItems={result.unavailableItems}
      initialNotes={Object.fromEntries(Object.entries(result.savedMeta).map(([id, meta]) => [id, meta.notes]))}
      initialSavedSearches={withSearches ? savedSearches : undefined}
      initialPurposeFilter={purpose === "rent" || purpose === "buy" ? purpose : "all"}
      unreadNotifications={unreadNotifications}
      dbStatus={result.dbStatus}
    />
  );
}
