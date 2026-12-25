import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Property25 Production Component Showroom",
  robots: { index: false, follow: false },
};

export default async function ComponentShowroomPage() {
  if (process.env.NODE_ENV === "development") {
    const { ComponentShowroomClient } = await import("./showroom-client");
    return <ComponentShowroomClient />;
  }

  notFound();
}
