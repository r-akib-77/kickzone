import type { MetadataRoute } from "next";
import { KICKZONE } from "@/config/kickzone";

export const dynamic = "force-static";

const routes = [
  { path: "", priority: 1 },
  { path: "book", priority: 0.9 },
  { path: "pricing", priority: 0.8 },
  { path: "facilities", priority: 0.8 },
  { path: "gallery", priority: 0.7 },
  { path: "contact", priority: 0.7 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map(({ path, priority }) => ({
    url: path ? `${KICKZONE.siteUrl}/${path}/` : `${KICKZONE.siteUrl}/`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority,
  }));
}
