import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminPropertiesConsole } from "@/components/admin/admin-properties-console";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { LISTING_STATUS_VALUES } from "@/validations/property-admin";

export const dynamic = "force-dynamic";

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  try {
    assertPermission(await getCurrentActor(), "property:moderate");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Property listing inventory & moderation" />;
    }
    throw error;
  }

  const sp = await searchParams;
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  const rawStatus = pick(sp.status);
  const validStatuses = new Set<string>(["ALL", ...LISTING_STATUS_VALUES]);
  const initialStatus =
    rawStatus && validStatuses.has(rawStatus.toUpperCase())
      ? rawStatus.toUpperCase()
      : "ALL";

  const rawCategory = pick(sp.category)?.toUpperCase();
  const validCategories = new Set(["ALL", "RESIDENTIAL", "COMMERCIAL", "PLOT_LAND", "PG_COLIVING"]);
  const initialCategory = rawCategory && validCategories.has(rawCategory) ? rawCategory : "ALL";

  const rawTx = pick(sp.transactionType)?.toUpperCase();
  const validTx = new Set(["ALL", "BUY", "RENT", "LEASE", "PG", "PLOT", "COMMERCIAL"]);
  const initialTransactionType = rawTx && validTx.has(rawTx) ? rawTx : "ALL";

  const rawFeatured = pick(sp.featured) ?? pick(sp.featuredOnly);
  const initialFeaturedOnly =
    rawFeatured === "true" || rawFeatured === "false" ? rawFeatured : "ALL";

  const rawVerified = pick(sp.verified) ?? pick(sp.verifiedOnly);
  const initialVerifiedOnly =
    rawVerified === "true" || rawVerified === "false" ? rawVerified : "ALL";

  const initialQuery = (pick(sp.q) ?? "").slice(0, 120);

  const rawSort = pick(sp.sort);
  const validSorts = new Set(["updated_desc", "created_desc", "price_desc", "price_asc", "status_asc"]);
  const initialSort = rawSort && validSorts.has(rawSort) ? rawSort : "updated_desc";
  const initialPage = Math.min(Math.max(1, Number.parseInt(pick(sp.page) ?? "1", 10) || 1), 1000);

  return (
    <AdminPropertiesConsole
      initialStatus={initialStatus}
      initialCategory={initialCategory}
      initialTransactionType={initialTransactionType}
      initialFeaturedOnly={initialFeaturedOnly}
      initialVerifiedOnly={initialVerifiedOnly}
      initialQuery={initialQuery}
      initialSort={initialSort}
      initialPage={initialPage}
    />
  );
}
