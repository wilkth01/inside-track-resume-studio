import { test, expect, type Page } from "@playwright/test";
import { pasteAndContinue, startReview } from "./helpers";

// Runs after account.spec and before the student specs (one worker, file order). The last test resets the demo.
test.describe.configure({ mode: "serial" });

async function staffSignIn(page: Page) {
  await page.goto("/admin");
  await page.waitForURL(/\/admin\/login/);
  await page.getByLabel("Staff Password").fill("wrong");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "isn't right" })).toBeVisible();
  await page.getByLabel("Staff Password").fill("e2e-staff");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/admin$/);
}

test.describe("Staff admin", () => {
  test.beforeEach(async ({ page }) => {
    page.on("dialog", (d) => void d.accept());
  });

  test("staff pages and APIs are closed to students", async ({ page }) => {
    await page.goto("/admin/keywords");
    await page.waitForURL(/\/admin\/login/);
    const res = await page.request.post("/api/admin/reset", { data: { confirm: "RESET" } });
    expect(res.status()).toBe(403);
  });

  test("dashboard: sign in, table toggle, CSV, Results lowest", async ({ page }) => {
    await staffSignIn(page);
    await expect(page.getByRole("heading", { name: "Where Students Struggle" })).toBeVisible();
    const card = page.getByRole("region", { name: "Where Students Struggle" });
    await card.getByRole("button", { name: "Show Table" }).click();
    const firstRow = card.getByRole("table").getByRole("row").nth(1);
    await expect(firstRow).toContainText("Results & Quantification");
    const csv = await page.request.get("/api/admin/csv?chart=criterionAverages");
    expect(csv.headers()["content-type"]).toContain("text/csv");
    expect((await csv.text()).split("\r\n")[1]).toContain("Results & Quantification");
  });

  test("users: filter by major and open a read-only review", async ({ page }) => {
    await staffSignIn(page);
    await page.goto("/admin/users");
    const rows = page.getByRole("table").getByRole("row");
    const before = await rows.count();
    await page.getByLabel("Major").selectOption({ index: 1 });
    await expect.poll(() => rows.count()).toBeLessThan(before);
    await page.getByLabel("Major").selectOption({ index: 0 });
    await page.getByLabel("Search Name or Email").fill("Dana");
    await page.getByRole("link", { name: "Dana Kowalski" }).click();
    await page.getByRole("link", { name: /Open \(Read-Only\)/ }).first().click();
    await expect(page.getByRole("heading", { name: "Overall Score" })).toBeVisible();
    await expect(page.getByText(/read-only/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Accept/ })).toHaveCount(0);
  });

  test("rubric: draft, edit, calibrate, publish; the next review uses the new version", async ({ page }) => {
    await staffSignIn(page);
    await page.goto("/admin/rubric");
    await page.getByRole("button", { name: "New Draft" }).first().click();
    await page.waitForURL(/\/admin\/rubric\/[a-z0-9]+$/);
    await page.getByLabel("Notes").fill("E2E: test draft");
    await page.getByRole("button", { name: "Save Draft" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Draft saved." })).toBeVisible();
    await page.getByRole("button", { name: "Calibrate" }).click();
    await expect(page.getByRole("heading", { name: "Calibration Results" })).toBeVisible();
    await expect(page.getByText("within one level")).toBeVisible();
    await page.getByRole("button", { name: "Publish" }).click();
    await page.getByLabel("What Changed (required)").fill("E2E publish check");
    await page.getByRole("button", { name: "Yes, Publish Version 2" }).click();
    await page.waitForURL(/\/admin\/rubric\?published=/);
    await expect(page.getByRole("status").filter({ hasText: "Published" })).toBeVisible();

    await pasteAndContinue(page);
    await startReview(page);
    await expect(page.getByText("Resume Rubric v2")).toBeVisible();
  });

  test("keywords: add, edit and delete a term; export; approve a suggestion", async ({ page }) => {
    await staffSignIn(page);
    await page.goto("/admin/keywords");
    await page.getByRole("link", { name: "Engineering" }).click();
    await page.getByLabel("Term", { exact: true }).first().fill("Finite Element Analysis");
    await page.getByLabel("Synonyms").first().fill("FEA; finite elements");
    await page.getByRole("button", { name: "Add Term" }).click();
    await expect(page.getByText("Also matches: FEA, finite elements")).toBeVisible();
    await page.getByLabel("Term", { exact: true }).first().fill("FEA");
    await page.getByRole("button", { name: "Add Term" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "already in this list" })).toBeVisible();

    await page.getByRole("button", { name: "Edit Finite Element Analysis" }).click();
    const editTerm = page.locator("li").filter({ has: page.getByRole("button", { name: "Save Term" }) }).getByLabel("Term", { exact: true });
    await editTerm.fill("Finite Element Method");
    await page.getByRole("button", { name: "Save Term" }).click();
    await expect(page.getByText("Finite Element Method", { exact: true })).toBeVisible();

    const csv = await page.request.get(page.url().replace("/admin/keywords/", "/api/admin/keywords/") + "/csv");
    expect(await csv.text()).toContain("Finite Element Method,FEA; finite elements,1,");

    await page.getByRole("button", { name: "Delete Finite Element Method" }).click();
    await expect(page.getByText("Finite Element Method", { exact: true })).toHaveCount(0);

    await page.goto("/admin/keywords");
    await expect(page.getByRole("heading", { name: /Suggested Terms \(\d+\)/ })).toBeVisible();
    await page.getByRole("button", { name: "Approve HEC-RAS" }).click();
    await expect(page.getByRole("button", { name: "Approve HEC-RAS" })).toHaveCount(0);
    await page.getByRole("link", { name: "Engineering" }).click();
    await expect(page.getByText("HEC-RAS", { exact: true })).toBeVisible();
    await page.goto("/admin/keywords");
    await page.getByRole("button", { name: "Dismiss Poster" }).click();
    await expect(page.getByRole("button", { name: "Dismiss Poster" })).toHaveCount(0);
  });

  test("postings: add a sample that students can choose, then delete it", async ({ page }) => {
    await staffSignIn(page);
    await page.goto("/admin/postings");
    await page.getByLabel("Posting Text").fill(`Lab Technician Co-op
Demo Materials Lab, Chester, PA

Responsibilities
- Prepare and test concrete samples
- Record results in the lab database

Requirements
- Pursuing a BS in Civil Engineering
- Experience with ASTM test methods

Preferred
- OSHA 10-Hour certification`);
    await page.getByRole("button", { name: "Analyze and Add Posting" }).click();
    await expect(page.getByRole("status").filter({ hasText: 'Added "Lab Technician Co-op"' })).toBeVisible();

    await pasteAndContinue(page);
    await page.getByText("Match a Job Posting", { exact: true }).click();
    await expect(page.getByLabel("Sample posting").locator("option", { hasText: "Lab Technician Co-op, Demo Materials Lab" })).toHaveCount(1);
    await page.goto("/admin/postings");
    await page.getByRole("button", { name: "Delete Lab Technician Co-op" }).click();
    await expect(page.getByText("Lab Technician Co-op", { exact: true })).toHaveCount(0);
  });

  test("settings: status, usage, retention preview and delete, then reset", async ({ page }) => {
    await staffSignIn(page);
    await page.goto("/admin/settings");
    await expect(page.getByText("Mock (offline, no key)").first()).toBeVisible();
    await expect(page.getByRole("table", { name: /LLM calls/ })).toContainText("scoreResume");
    await expect(page.getByText("Seeded Example").first()).toBeVisible();

    await page.getByLabel("Days to Keep").fill("30");
    await page.getByRole("button", { name: "Preview" }).click();
    await expect(page.getByText(/Older than 30 days: \d+ reviews/)).toBeVisible();
    await page.getByRole("button", { name: "Delete Student Data Older Than 30 Days" }).click();
    await expect(page.getByText(/^Deleted \d+ reviews/)).toBeVisible();

    const reset = page.getByRole("button", { name: "Reset Demo Data" });
    await expect(reset).toBeDisabled();
    await page.getByLabel("Type RESET to Confirm").fill("RESET");
    await reset.click();
    await expect(page.getByText("Demo data reset.")).toBeVisible({ timeout: 60_000 });
    await page.goto("/admin/rubric");
    await expect(page.getByText("Resume Rubric v2")).toHaveCount(0);
  });
});
