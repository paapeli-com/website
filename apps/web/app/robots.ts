import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

/**
 * Crawlers are welcome everywhere.
 *
 * The assessment funnel (/AI-Readiness-Assessment/start and its steps)
 * is kept out of the index by its own noindex meta tag, not here. A
 * Disallow would stop Google from fetching those pages, so it would
 * never see the noindex, and Search Console reported the page as
 * "Indexed, though blocked by robots.txt". Do not add it back.
 *
 * Note that Cloudflare can serve its own managed robots.txt in front of
 * this one; if the deployed /robots.txt has no Sitemap line, that switch
 * is on in the dashboard and this file never reaches a crawler.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
