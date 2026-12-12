import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Property25 Design System",
  robots: { index: false, follow: false },
};

export default async function DesignSystemPage() {
  if (process.env.NODE_ENV === "development") {
    const { DesignSystemShowcase } = await import("./showcase");
    return <DesignSystemShowcase />;
  }

  notFound();
}
