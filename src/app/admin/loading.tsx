import { AdminExecutiveSkeleton } from "@/components/admin/admin-enterprise-primitives";

// The admin layout keeps the sidebar and header on screen; only the page body is loading.
export default function AdminLoading() {
  return <AdminExecutiveSkeleton />;
}
