import { revalidatePath } from "next/cache";
import { invalidateMongooseAdapterCache } from "@/lib/db/mongoose-adapter";

/**
 * Targeted cache invalidation for Project & Developer mutations (BE-04 Phase 40).
 * Only revalidates affected project, developer, and city/locality pages without
 * globally disabling Next.js caching.
 */
export function revalidateProjectSurfaces(options?: {
  projectId?: string | null;
  projectSlug?: string | null;
  previousProjectSlug?: string | null;
  developerSlug?: string | null;
  citySlug?: string | null;
  localitySlug?: string | null;
}) {
  invalidateMongooseAdapterCache("Project");
  invalidateMongooseAdapterCache("Tower");
  invalidateMongooseAdapterCache("Unit");
  invalidateMongooseAdapterCache("Organization");

  try {
    revalidatePath("/projects");
    revalidatePath("/developers");
    revalidatePath("/sitemap.xml");

    if (options?.projectSlug) {
      revalidatePath(`/projects/${options.projectSlug}`);
    } else {
      revalidatePath("/projects/[slug]", "page");
    }

    if (options?.previousProjectSlug && options.previousProjectSlug !== options.projectSlug) {
      revalidatePath(`/projects/${options.previousProjectSlug}`);
    }

    if (options?.developerSlug) {
      revalidatePath(`/developers/${options.developerSlug}`);
    } else {
      revalidatePath("/developers/[slug]", "page");
    }

    if (options?.citySlug) {
      revalidatePath(`/cities/${options.citySlug}`);
      if (options.localitySlug) {
        revalidatePath(`/cities/${options.citySlug}/${options.localitySlug}`);
      }
    }

    revalidatePath("/admin/projects");
    revalidatePath("/admin/developers");
    if (options?.projectId) {
      revalidatePath(`/admin/projects/${options.projectId}/edit`);
      revalidatePath(`/admin/projects/${options.projectId}/preview`);
    }
  } catch {
    // Revalidation safely no-ops outside Next.js request context (e.g. CLI / Vitest unit tests)
  }
}
