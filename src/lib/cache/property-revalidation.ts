import { revalidatePath } from "next/cache";

/**
 * Consistently invalidates all public discovery and Super Admin property surfaces
 * whenever a listing is created, updated, published, paused, or archived.
 */
export function revalidatePropertySurfaces(options?: {
  propertyId?: string | null;
  slug?: string | null;
}) {
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/search");
  revalidatePath("/cities");
  revalidatePath("/cities/[citySlug]", "page");
  revalidatePath("/cities/[citySlug]/[localitySlug]", "page");
  revalidatePath("/projects");
  revalidatePath("/compare");
  revalidatePath("/sitemap.xml");

  if (options?.slug) {
    revalidatePath(`/property/${options.slug}`);
  } else {
    revalidatePath("/property/[slug]", "page");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/properties");
  revalidatePath("/admin/properties/pending");
  if (options?.propertyId) {
    revalidatePath(`/admin/properties/${options.propertyId}`);
    revalidatePath(`/admin/properties/${options.propertyId}/edit`);
    revalidatePath(`/admin/properties/${options.propertyId}/preview`);
  }
}
