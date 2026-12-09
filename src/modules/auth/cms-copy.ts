import { Prisma } from "@/lib/db/types";
import { prisma } from "@/lib/db/client";
import { isDatabaseConfigured } from "@/lib/db/client";

export async function getAuthPageCopy(slug: string, fallback: { title: string; summary: string }) {
  if (!isDatabaseConfigured()) return fallback;
  try {
    const page = await prisma.cmsPage.findFirst({
      where: { slug, status: "PUBLISHED", noIndex: true, publishedContent: { not: Prisma.DbNull } },
      select: { publishedContent: true },
    });
    const content = page?.publishedContent;
    if (!content || typeof content !== "object" || Array.isArray(content)) return fallback;
    const record = content as Record<string, unknown>;
    return {
      title: typeof record.title === "string" && record.title.trim() ? record.title : fallback.title,
      summary: typeof record.summary === "string" && record.summary.trim() ? record.summary : fallback.summary,
    };
  } catch { return fallback; }
}
