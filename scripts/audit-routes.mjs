// Visits every route at three widths: full-page screenshots to screenshots/final/, console errors/warnings and axe-core
// violations to the terminal and screenshots/audit.json. Needs the dev server running on BASE (default http://localhost:3000)
// with seeded demo data and ADMIN_PASSWORD in .env.local. Usage: npm run screenshots [-- routeFilter [widths]]
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const ROOT = process.cwd();
const BASE = process.env.BASE || "http://localhost:3000";
const [, , filter = "", widthsArg = "1440,768,390"] = process.argv;
const widths = widthsArg.split(",").map(Number);
const axeSrc = readFileSync(`${ROOT}/node_modules/axe-core/axe.min.js`, "utf8");
const adminPw = readFileSync(`${ROOT}/.env.local`, "utf8").match(/^ADMIN_PASSWORD=(.*)$/m)[1].trim();
mkdirSync(`${ROOT}/screenshots/final`, { recursive: true });
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});

async function ctxFor(kind, w) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("its-inside-track-intro", "1"); } catch {} });
  if (kind === "dana") await ctx.request.post(`${BASE}/api/auth/signin`, { data: { demoEmail: "dkowalski@demo.widener.edu" } });
  if (kind === "staff") await ctx.request.post(`${BASE}/api/admin/login`, { data: { password: adminPw } });
  return ctx;
}

// Discover ids
const probe = await ctxFor("dana", 1440);
const p0 = await probe.newPage();
await p0.goto(`${BASE}/my`);
const reviewHref = await p0.getByRole("link", { name: /Open review/ }).first().getAttribute("href");
const resumeHref = await p0.getByRole("link", { name: /Keep editing/i }).first().getAttribute("href");
const resumeId = new URL(resumeHref, BASE).searchParams.get("id");
await probe.close();
const sp = await ctxFor("staff", 1440);
const p1 = await sp.newPage();
await p1.goto(`${BASE}/admin/users`);
const userHref = await p1.getByRole("link", { name: "Dana Kowalski" }).getAttribute("href");
await p1.goto(`${BASE}/admin/rubric`);
const rubricHref = await p1.getByRole("link", { name: /Resume Rubric v1/ }).getAttribute("href");
await p1.goto(`${BASE}/admin/keywords`);
const kwHref = await p1.getByRole("link", { name: "Weak Phrases" }).getAttribute("href");
await sp.close();

const ROUTES = [
  ["landing", "/", "guest"], ["review-start", "/review", "guest"], ["review-results", reviewHref, "dana"],
  ["build-start", "/build", "guest"], ["build-form", `/build/form?id=${resumeId}`, "dana"], ["build-coach", `/build/coach?id=${resumeId}`, "dana"],
  ["build-inside-track", `/build/inside-track?id=${resumeId}`, "dana"], ["build-finish", `/build/finish?id=${resumeId}`, "dana"],
  ["signin", "/signin", "guest"], ["my-resumes", "/my", "dana"], ["styleguide", "/styleguide", "guest"], ["not-found", "/nope", "guest"],
  ["admin-login", "/admin/login", "guest"], ["admin-dashboard", "/admin", "staff"], ["admin-users", "/admin/users", "staff"], ["admin-user-detail", userHref, "staff"],
  ["admin-rubric", "/admin/rubric", "staff"], ["admin-rubric-version", rubricHref, "staff"], ["admin-calibration", "/admin/rubric/calibration", "staff"],
  ["admin-keywords", "/admin/keywords", "staff"], ["admin-keyword-list", kwHref, "staff"], ["admin-postings", "/admin/postings", "staff"], ["admin-settings", "/admin/settings", "staff"],
].filter(([n]) => n.includes(filter));

const report = {};
for (const [name, path, kind] of ROUTES) {
  for (const w of widths) {
    const ctx = await ctxFor(kind, w);
    const page = await ctx.newPage();
    const msgs = [];
    page.on("console", (m) => { if (["error", "warning"].includes(m.type())) msgs.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
    page.on("pageerror", (e) => msgs.push("pageerror: " + e.message));
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(name.includes("inside-track") ? 2500 : 900);
    await page.screenshot({ path: `${ROOT}/screenshots/final/${name}-${w}.png`, fullPage: true });
    let axe = [];
    if (w === 1440 || w === 390) {
      await page.addScriptTag({ content: axeSrc });
      const res = await page.evaluate(async () => await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] }));
      axe = res.violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
    }
    report[`${name}@${w}`] = { console: msgs, axe };
    if (msgs.length || axe.length) console.log(`== ${name}@${w}\n` + [...msgs, ...axe].join("\n"));
    await ctx.close();
  }
}
writeFileSync(`${ROOT}/screenshots/audit.json`, JSON.stringify(report, null, 1));
await browser.close();
console.log("done", Object.keys(report).length);
