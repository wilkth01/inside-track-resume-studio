import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "./generated/prisma/client";

// libSQL ships prebuilt N-API binaries (Windows, macOS, Linux) that work on any Node version,
// so `npm install` needs no C++ build tools. better-sqlite3 failed to compile on Windows + Node 26.
function makeClient() {
  const url = process.env.DATABASE_URL || "file:./dev.db";
  const adapter = new PrismaLibSql({ url });
  return new PrismaClient({ adapter });
}

const g = globalThis as unknown as { __prisma?: PrismaClient };
export const db: PrismaClient = g.__prisma ?? makeClient();
if (process.env.NODE_ENV !== "production") g.__prisma = db;

/** Prisma Json columns come back as unknown-ish; this narrows with a cast at one boundary. */
export function asJson<T>(v: unknown): T {
  return v as T;
}
