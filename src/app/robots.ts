import type { MetadataRoute } from "next";
import {
  getPublishedSeoGlobalConfig,
  isStagingNoindexEnvironment,
} from "@/modules/seo/service";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );

  if (isStagingNoindexEnvironment(globalSeo)) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: ["/"],
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard/",
          "/account/",
          "/complete-profile",
          "/design-system/",
          "/broker/login",
          "/broker/onboarding",
          "/broker/status",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/verify-email",
          "/dev-mail",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
