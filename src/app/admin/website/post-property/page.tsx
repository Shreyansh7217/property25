import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { PostPropertyCmsEditor } from "@/components/admin/post-property-cms-editor";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminPostPropertyCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Post Property Page CMS" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Post Property Page CMS"
      eyebrow="Content Management"
      description="Step guidance, upload tips, messages, FAQs and search details for the Post Property page."
    >
      <PostPropertyCmsEditor />
    </AdminShell>
  );
}
