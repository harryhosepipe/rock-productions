// @ts-check
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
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
