import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off: every page here reads per-user data from SQLite, and the
  // previous (dynamic-by-default) model is simpler for a local demo.
  cacheComponents: false,
  // End-to-end tests run a second dev server with their own build folder and database.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["@libsql/client", "libsql", "@prisma/adapter-libsql", "unpdf", "mammoth"],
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
