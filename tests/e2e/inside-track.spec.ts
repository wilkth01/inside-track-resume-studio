import { test, expect, type Page } from "@playwright/test";
import { db } from "./helpers";

const status = (page: Page) => page.locator("p[aria-live='polite']").filter({ hasText: /Station|Overview/ }).first();
const station = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name.replace(/[&()]/g, ".")}\\b.*, station \\d+ of 12`) });

async function startFresh(page: Page) {
  await page.goto("/build");
  await page.getByRole("button", { name: /No, Start Fresh/ }).click();
  await page.getByRole("link", { name: /Take the Inside Track/ }).click();
  await page.waitForURL(/\/build\/inside-track/);
}

async function completeAndContinue(page: Page, next: string) {
  await page.getByRole("button", { name: /Complete and Continue/ }).click();
  await expect(status(page)).toContainText(next);
}

test("Inside Track: all 12 stations, phrasing help, skills tray, overview jumps, finish, pathway switch", async ({ page }) => {
  await startFresh(page);
  // Intro plays once per session and can be skipped.
  const skip = page.getByRole("button", { name: "Skip Intro" });
  await expect(skip).toBeVisible();
  await skip.click();
  await expect(skip).toBeHidden();
  await expect(page.getByRole("group", { name: "My Inside Track map" })).toBeVisible();
  await expect(page.getByText("Complete Name and Major & Minor to finish.").first()).toBeVisible();

  // Keyboard: focus the Name station and open it with Enter.
  await station(page, "Name").focus();
  await page.keyboard.press("Enter");
  await expect(status(page)).toContainText("Station 1 of 12: Name");
  await expect(page.getByRole("heading", { name: "Name", level: 2 })).toBeFocused();

  // Completing needs real input.
  await page.getByRole("button", { name: /Complete and Continue/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Add your name." })).toBeVisible();
  await page.getByLabel("Full Name").fill("Casey Trackwell");
  await page.getByLabel("Email").fill("casey.trackwell@widener.edu");
  await completeAndContinue(page, "Station 2 of 12");

  await page.getByLabel("Degree").fill("Bachelor of Arts");
  await page.getByLabel("Major", { exact: true }).fill("Communication Studies");
  await page.getByLabel("Graduation Date").fill("May 2027");
  await completeAndContinue(page, "Station 3 of 12");

  await page.getByLabel("A Role You're Aiming For").fill("Marketing Coordinator");
  await completeAndContinue(page, "Station 4 of 12");

  // Research: skip.
  await page.getByRole("button", { name: /Skip This Station/ }).click();
  await expect(status(page)).toContainText("Station 5 of 12: Paid Jobs");

  // Paid Jobs: notes in my own words, Help Me Phrase This, add a bullet, confirm a suggested skill.
  await page.getByRole("button", { name: "Add an Entry" }).click();
  await page.getByLabel("Title or Role").fill("Barista");
  await page.getByLabel("Organization").fill("Campus Grounds Cafe");
  await page.getByLabel("Notes in Your Own Words").fill("I made drinks for students during the morning rush and trained new hires on the register.");
  await page.getByRole("button", { name: "Help Me Phrase This" }).click();
  const addBtn = page.getByRole("button", { name: /^Add bullet:/ }).first();
  await expect(addBtn).toBeVisible();
  await addBtn.click();
  await expect(page.getByLabel("Bullet 1", { exact: true })).toHaveValue(/students/);
  const tray = page.getByRole("region", { name: /Skills Shown/ });
  await expect(tray).toContainText("Skills appear here");
  const suggested = page.locator("button.tag-suggested[aria-pressed='false']").first();
  await expect(suggested).toBeVisible();
  await suggested.click();
  await expect(tray.getByLabel(/^1 confirmed$/)).toBeVisible();
  await completeAndContinue(page, "Station 6 of 12");

  // Skip 6-10 (Internships, Leadership, Civic, Extracurriculars, Global), in traced order.
  for (const next of ["Leadership Experiences", "Civic Engagement", "Extracurriculars", "Global Experiences", "Short-term Plans"]) {
    await page.getByRole("button", { name: /Skip This Station/ }).click();
    await expect(status(page)).toContainText(next);
  }
  await page.getByLabel("What's Next for You").fill("A first job in marketing");
  await page.getByRole("button", { name: "Use a Summary From My Plans" }).click();
  await expect(page.getByLabel("Summary")).toHaveValue("Communication Studies student seeking first job in marketing");
  await completeAndContinue(page, "Station 12 of 12: Longer-term Plans");
  await page.getByLabel("Where You'd Love to Be").fill("Leading a brand team");
  await page.getByRole("button", { name: /Complete This Station/ }).click();

  // Back in overview: completed boxes say so, and Finish appears in the footer band.
  await expect(status(page)).toContainText("Overview");
  await expect(station(page, "Paid Jobs")).toHaveAccessibleName(/1 entry.*complete$/);
  await expect(station(page, "Name")).toHaveAccessibleName(/Casey Trackwell.*complete$/);
  await expect(page.getByRole("button", { name: "Finish My Resume" })).toBeVisible();

  // Non-linear jump from overview, then Escape returns focus to the station.
  await station(page, "Leadership Experiences").click();
  await expect(status(page)).toContainText("Station 7 of 12");
  await page.keyboard.press("Escape");
  await expect(status(page)).toContainText("Overview. Marker at Leadership Experiences");
  await expect(station(page, "Leadership Experiences")).toBeFocused();

  // Live preview shows the work.
  await page.getByRole("button", { name: "Show Live Preview" }).click();
  await expect(page.getByRole("region", { name: "Live preview" })).toContainText("Casey Trackwell");
  await page.getByRole("button", { name: "Close live preview" }).click();

  // Progress and events were saved.
  await expect(page.getByText("All changes saved")).toBeVisible();
  const id = new URL(page.url()).searchParams.get("id") ?? "";
  const conn = db();
  const events = conn.prepare("SELECT COUNT(*) AS n FROM UsageEvent WHERE type = 'inside_track_station_completed'").get() as { n: number };
  conn.close();
  expect(events.n).toBeGreaterThanOrEqual(6);

  // Switching pathways keeps the data.
  await page.getByRole("navigation", { name: "Switch pathway" }).getByRole("link", { name: "Fill It In" }).click();
  await page.waitForURL(/\/build\/form/);
  await expect(page.getByLabel("Full Name")).toHaveValue("Casey Trackwell");
  await expect(page.getByLabel("Bullet 1", { exact: true })).toHaveValue(/students/);
  void id;

  // Finish goes to templates.
  await page.getByRole("navigation", { name: "Switch pathway" }).getByRole("link", { name: "Inside Track" }).click();
  await expect(page.getByRole("button", { name: "Skip Intro" })).toBeHidden();
  await page.getByRole("button", { name: "Finish My Resume" }).click();
  await page.waitForURL(/\/build\/finish/);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("no intro, marker jumps, stations still work", async ({ page }) => {
    await startFresh(page);
    await expect(page.getByRole("group", { name: "My Inside Track map" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Skip Intro" })).toHaveCount(0);
    await station(page, "Global Experiences").click();
    await expect(status(page)).toContainText("Station 10 of 12: Global Experiences");
    const t = await page.locator(".it-marker").getAttribute("transform");
    expect(t).toBe("translate(794 474)");
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("vertical track with a full-height sheet", async ({ page }) => {
    await startFresh(page);
    await expect(page.getByRole("list", { name: "Inside Track stations" })).toBeVisible();
    await station(page, "Name").click();
    const sheet = page.getByRole("dialog", { name: "Name entry panel" });
    await expect(sheet).toBeVisible();
    await sheet.getByLabel("Full Name").fill("Mobile Tester");
    await sheet.getByRole("button", { name: "Back to Map" }).click();
    await expect(sheet).toBeHidden();
    await expect(station(page, "Name")).toBeFocused();
  });
});
