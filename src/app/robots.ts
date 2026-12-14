import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Public pages are open to search engines. The portal is private and also marked noindex. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/portal"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
