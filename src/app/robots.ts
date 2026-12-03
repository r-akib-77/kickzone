import type { MetadataRoute } from "next";
import { KICKZONE } from "@/config/kickzone";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${KICKZONE.siteUrl}/sitemap.xml`,
    host: KICKZONE.siteUrl,
  };
}
