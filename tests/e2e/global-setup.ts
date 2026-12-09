import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

/** Fresh, seeded SQLite database for every end-to-end run (mock LLM, fictional data). */
export default function globalSetup() {
  for (const f of ["e2e.db", "e2e.db-journal", "e2e.db-wal", "e2e.db-shm"]) rmSync(f, { force: true });
  const env = { ...process.env, DATABASE_URL: "file:./e2e.db", LLM_PROVIDER: "mock" };
  execSync("npx prisma migrate deploy", { stdio: "inherit", env });
  execSync("npx tsx --conditions=react-server prisma/seed.ts", { stdio: "inherit", env });
}
