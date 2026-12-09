import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "./generated/prisma/client";

function makeClient() {
  const url = (process.env.DATABASE_URL || "file:./dev.db").replace(/^file:/, "");
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

const g = globalThis as unknown as { __prisma?: PrismaClient };
export const db: PrismaClient = g.__prisma ?? makeClient();
if (process.env.NODE_ENV !== "production") g.__prisma = db;

/** Prisma Json columns come back as unknown-ish; this narrows with a cast at one boundary. */
export function asJson<T>(v: unknown): T {
  return v as T;
}
