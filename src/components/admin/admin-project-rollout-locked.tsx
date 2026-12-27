import { AdminLockedModule } from "@/components/admin/admin-locked-module";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Default-Deny Server-Rendered Locked View for BE-04 Admin Project & Developer Routes
 * (Phases 01 & 33). Rendered whenever `ENABLE_ADMIN_PROJECT_MANAGEMENT !== "true"`.
 */
export function AdminProjectRolloutLockedScreen({
  areaTitle = "Projects & Developers Management",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Property Operations"
      description="This module is not open in the current release."
    >
      <AdminLockedModule
        testId="project-rollout-locked-screen"
        heading={`${areaTitle} is not open yet`}
        needs="It can be opened once its rollout is approved and switched on in the server settings."
        note="Projects and builders cannot be viewed or changed here until then. Property listings are not affected."
        action={{
          href: "/admin/properties",
          label: "Manage Properties",
        }}
      />
    </AdminShell>
  );
}
