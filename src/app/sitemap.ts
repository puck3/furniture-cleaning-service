import type { MetadataRoute } from "next";

import { SITE_URL } from "@/data/contacts";

const sitemap = (): MetadataRoute.Sitemap => [
  {
    url: SITE_URL,
    lastModified: new Date(),
    changeFrequency: "yearly",
    priority: 1,
  },
];

export default sitemap;