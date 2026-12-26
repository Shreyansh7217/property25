import { createPublicCachedLoader, PUBLIC_CACHE_TAGS } from "@/lib/cache/public-cache";
import { searchCities } from "@/modules/locations/service";

type DirectoryCities = Awaited<ReturnType<typeof searchCities>>;

/** A failed read must not be remembered, so the cached loader throws instead of storing it. */
class DirectoryUnavailableError extends Error {
  constructor(readonly result: DirectoryCities) {
    super("The city directory could not be read.");
  }
}

const loadDirectoryCities = createPublicCachedLoader(
  async (popularOnly: boolean, limit: number): Promise<DirectoryCities> => {
    const result = await searchCities("", { popularOnly, includeRegions: true, limit });
    if (result.dbStatus !== "connected") throw new DirectoryUnavailableError(result);
    return result;
  },
  ["locations:directory-cities:v1"],
  { revalidateSeconds: 300, tags: [PUBLIC_CACHE_TAGS.LOCATIONS] }
);

/** The cities offered in the header and on the homepage. The same public list for every visitor. */
export async function getCachedDirectoryCities({
  popularOnly,
  limit,
}: {
  popularOnly: boolean;
  limit: number;
}): Promise<DirectoryCities> {
  try {
    return await loadDirectoryCities(popularOnly, limit);
  } catch (error) {
    if (error instanceof DirectoryUnavailableError) return error.result;
    throw error;
  }
}
