// Production start for the hosted staff beta (used by the Dockerfile).
// 1. Applies database migrations (safe to run on every start).
// 2. Seeds the fictional demo data, but only when the database has no users yet.
// 3. Starts Next.js on $PORT.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

const url = process.env.DATABASE_URL || "file:./dev.db";
if (url.startsWith("file:")) {
  const file = url.slice("file:".length);
  mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`))));
  });
}

await run("npx", ["prisma", "migrate", "deploy"]);

const client = createClient({ url });
let users = 0;
try {
  const r = await client.execute('SELECT COUNT(*) AS n FROM "User"');
  users = Number(r.rows[0]?.n ?? 0);
} finally {
  client.close();
}
if (users === 0) {
  console.log("Empty database: seeding fictional demo data (mock AI, no API calls).");
  await run("npm", ["run", "db:seed"]);
} else {
  console.log(`Database has ${users} users; skipping seed.`);
}

const port = process.env.PORT || "3000";
const next = spawn("npx", ["next", "start", "-p", port, "-H", "0.0.0.0"], { stdio: "inherit" });
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => next.kill(sig));
next.on("exit", (code) => process.exit(code ?? 0));
