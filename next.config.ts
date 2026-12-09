import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off: every page here reads per-user data from SQLite, and the
  // previous (dynamic-by-default) model is simpler for a local demo.
  cacheComponents: false,
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3", "unpdf", "mammoth"],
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
