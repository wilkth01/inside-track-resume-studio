import { test, expect } from "@playwright/test";

test.describe("Build entry and Finish", () => {
  test("start fresh shows the three pathways", async ({ page }) => {
    await page.goto("/build");
    await page.getByRole("button", { name: /No, Start Fresh/ }).click();
    await expect(page.getByRole("heading", { name: "How Much Guidance Do You Want?" })).toBeVisible();
    for (const t of ["Coach Me Through It", "Take the Inside Track", "I'll Fill It In"]) await expect(page.getByRole("link", { name: new RegExp(t) })).toBeVisible();
  });

  test("upload pre-fills from a parsed resume, then Finish renders all four templates, exports and sends to review", async ({ page }) => {
    await page.goto("/build");
    await page.getByRole("button", { name: /Yes, Start From Mine/ }).click();
    await page.locator("#build-file").setInputFiles("tests/fixtures/sample.docx");
    await expect(page.getByRole("heading", { name: "Here's What We Found" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Taylor Sample")).toBeVisible();
    await expect(page.getByText(/Marketing Intern, Delco Demo Credit Union/)).toBeVisible();
    await page.getByRole("button", { name: "Looks Right, Pick a Pathway" }).click();

    await page.goto("/build/finish");
    const preview = page.getByRole("region", { name: "Full-page resume preview" });
    await expect(preview.getByRole("heading", { name: "Taylor Sample" })).toBeVisible();
    for (const t of ["Professional", "Creative", "Academic CV", "Basic"]) {
      await page.getByRole("radio", { name: t }).check({ force: true });
      await expect(preview.getByRole("heading", { name: "Taylor Sample" })).toBeVisible();
      if (t === "Professional") await expect(preview.getByRole("heading", { name: "Relevant Experience" })).toBeVisible();
      if (t === "Creative") await expect(page.getByText(/read two-column layouts poorly/)).toBeVisible();
    }
    await expect(page.getByRole("status").filter({ hasText: "All changes saved" })).toBeVisible();

    // Print to PDF: letter size, only the resume (no app chrome), one page for a one-page resume.
    for (const t of ["Basic", "Creative"]) {
      await page.getByRole("radio", { name: t }).check({ force: true });
      const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1");
      expect(pdf.match(/\/Type\s*\/Page[^s]/g)?.length, `${t} page count`).toBe(1);
      expect(pdf).toMatch(/\/MediaBox\s*\[0 0 612 792\]/);
    }

    // Section reorder
    await page.getByRole("button", { name: "Move Experience up" }).click();
    await expect(page.locator("ol li").filter({ hasText: "Experience" }).first()).toContainText("1");

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download Word (.docx)" }).click()]);
    expect(download.suggestedFilename()).toBe("Taylor-Sample-Resume.docx");

    // Print-to-PDF: letter size, only the resume (no site chrome)
    await page.emulateMedia({ media: "print" });
    const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
    expect(pdf).toMatch(/MediaBox \[0 0 612 792\]/);
    expect((pdf.match(/\/Type \/Page\b/g) ?? []).length).toBe(1);
    await page.emulateMedia({ media: "screen" });

    await page.getByRole("link", { name: "Send to Review" }).click();
    await expect(page.getByRole("heading", { name: "Choose a Review" })).toBeVisible();
    await page.getByRole("button", { name: "Start My Review" }).click();
    await page.waitForURL(/\/review\/[a-z0-9]+$/, { timeout: 60_000 });
    await expect(page.getByRole("list", { name: "Your resume, line by line" })).toContainText("Taylor Sample");
  });
});
