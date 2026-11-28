
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = "https://ravsglob.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/api/admin/",
          "/api/webhooks/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
