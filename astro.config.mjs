// @ts-check
import { defineConfig } from "astro/config";

// Vercel supplies the production domain, including a custom domain once one is attached,
// so canonical links, social previews, and the sitemap always point at the live website.
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || "rock-productions.vercel.app";

// https://astro.build/config
export default defineConfig({
  site: `https://${productionHost}`,
  image: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/youin7wv/production/**",
      },
    ],
  },
  redirects: {
    "/version-1": "/",
  },
});
