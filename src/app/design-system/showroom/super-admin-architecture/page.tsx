import { notFound } from "next/navigation";
import { SuperAdminArchitecturePreviewClient } from "./super-admin-architecture-preview-client";

export const dynamic = "force-dynamic";

export default function SuperAdminArchitectureShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <SuperAdminArchitecturePreviewClient />;
}
