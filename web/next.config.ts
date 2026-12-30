import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Slim Docker/Coolify runtime image: only traced server + static assets.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Phone photos of menus and transfer proofs are often 3-8 MB before we compress them server-side.
      bodySizeLimit: "12mb",
    },
  },
  serverExternalPackages: ["sharp"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
