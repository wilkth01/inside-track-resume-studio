import { test, expect } from "@playwright/test";
import { pasteAndContinue, startReview, query } from "./helpers";

test.describe("Review path", () => {
  test("upload a PDF and get a rubric review", async ({ page }) => {
    await page.goto("/review");
    await page.locator("#resume-file").setInputFiles("tests/fixtures/sample.pdf");
    const preview = page.getByRole("list", { name: "Resume text as we read it" });
    await expect(preview).toContainText("Jordan Example");
    await expect(preview).toContainText("Trained 6 new employees");
    await page.getByRole("button", { name: "Continue to Review Type" }).click();
    await page.getByText("Rubric Review", { exact: true }).click();
    await startReview(page);
    await expect(page.getByText("Rubric Review").first()).toBeVisible();
    // The uploaded PDF shows as it looks, with a text view alongside.
    await expect(page.getByRole("heading", { name: "Your Resume as Uploaded" })).toBeVisible();
    await expect(page.getByRole("img", { name: /Page 1 of 1 of your uploaded resume/ })).toBeVisible();
    await page.getByRole("button", { name: "Text View" }).click();
    await expect(page.getByRole("list", { name: "Your resume, line by line" })).toContainText("Jordan Example");
    // Category scores link to their criteria.
    for (const c of ["General", "Formatting", "Content"]) await expect(page.getByRole("button", { name: new RegExp(`^${c}`) })).toBeVisible();
    await page.getByRole("button", { name: /^Content/ }).click();
    await expect(page.getByRole("tab", { name: "Rubric" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: /Content \d+\/100/ })).toBeFocused();
  });

  test("upload a DOCX and get a rubric + keywords review", async ({ page }) => {
    await page.goto("/review");
    await page.locator("#resume-file").setInputFiles("tests/fixtures/sample.docx");
    const preview = page.getByRole("list", { name: "Resume text as we read it" });
    await expect(preview).toContainText("Created 12 email newsletters");
    await page.getByRole("button", { name: "Continue to Review Type" }).click();
    await page.getByText("Rubric + Keywords", { exact: true }).click();
    await page.getByLabel("Your Field").selectOption({ label: "Business & Finance" });
    await startReview(page);
    // Word files are converted to PDF when Word or LibreOffice is available; otherwise the text view explains why.
    const original = page.getByRole("button", { name: "Original Document" });
    await expect(original.or(page.getByText("We couldn't turn sample.docx into a PDF"))).toBeVisible();
    if (await original.isVisible()) {
      await expect(page.getByText("sample.docx, converted to PDF")).toBeVisible();
      await page.getByRole("button", { name: /^Line 8, Fix This/ }).click();
      await expect(page.getByRole("article", { name: "Feedback for line 8" })).toBeVisible();
    }
    await page.getByRole("tab", { name: "Keywords" }).click();
    await expect(page.getByRole("region", { name: "Business & Finance" })).toBeVisible();
    await expect(page.getByText("of the field's keywords appear in your resume")).toBeVisible();
  });

  test("paste text and match a sample job posting", async ({ page }) => {
    await pasteAndContinue(page);
    await page.getByText("Match a Job Posting", { exact: true }).click();
    await startReview(page);
    await page.getByRole("tab", { name: "Keywords" }).click();
    await expect(page.getByText("Required qualifications shown")).toBeVisible();
    await expect(page.getByRole("region", { name: "Required Qualifications" })).toBeVisible();
  });

  test("accept, edit and dismiss are applied and logged; chat streams; re-review shows the change", async ({ page }) => {
    await pasteAndContinue(page);
    await startReview(page);
    const reviewId = page.url().split("/").pop()!;

    // j moves to the first marked line
    await page.keyboard.press("j");
    const card = page.locator("article[aria-label^='Feedback for line']").filter({ visible: true });
    await expect(card).toBeVisible();

    // Accept the first suggestion that has a rewrite
    await page.getByRole("button", { name: /^Line 8,/ }).click();
    await card.getByRole("button", { name: "Accept" }).click();
    await expect(card.getByText("Accepted", { exact: true })).toBeVisible();

    // Edit line 9
    await page.getByRole("button", { name: /^Line 9,/ }).click();
    await card.getByRole("button", { name: "Edit", exact: true }).click();
    await card.getByLabel(/Your Version of Line 9/).fill("Trained new employees on register and food safety procedures");
    await card.getByRole("button", { name: "Save My Edit" }).click();
    await expect(card.getByText("Edited", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Line 9, revised: Trained new employees on register/ })).toBeVisible();

    // Dismiss line 10
    await page.getByRole("button", { name: /^Line 10,/ }).click();
    await card.getByRole("button", { name: "Dismiss" }).click();
    await expect(card.getByText("Dismissed", { exact: true })).toBeVisible();

    const rows = await query<{ action: string }>("select action from SuggestionAction where reviewId = ? order by createdAt", [reviewId]);
    expect(rows.map((r) => r.action)).toEqual(["ACCEPTED", "EDITED", "DISMISSED"]);
    const [events] = await query<{ n: number }>("select count(*) as n from UsageEvent where type = 'suggestion_action' and payload like ?", [`%${reviewId}%`]);
    expect(Number(events.n)).toBe(3);

    // Persisted after reload
    await page.reload();
    await expect(page.getByRole("button", { name: /^Line 9, revised:/ })).toBeVisible();

    // Chat streams an answer
    await page.getByRole("button", { name: "Ask About This Review" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Ask About This Review" });
    await dialog.getByRole("button", { name: "What should I fix first?" }).click();
    await expect(dialog.locator("li").nth(1)).toContainText(/\w+ \w+ \w+/);
    await expect(dialog.getByRole("button", { name: "Send question" })).not.toHaveAttribute("aria-busy", "true", { timeout: 20_000 });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Re-review shows the score change
    await page.getByRole("button", { name: "Re-Review My Edits" }).click();
    await page.waitForURL((u) => !u.pathname.endsWith(reviewId));
    await expect(page.getByText(/since last review/)).toBeVisible();
    await expect(page.getByText(/Your score went from \d+ to \d+ after your edits/)).toBeVisible();
  });

  test("download revised DOCX and open in builder", async ({ page }) => {
    await pasteAndContinue(page);
    await startReview(page);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download Revised DOCX" }).click()]);
    expect(download.suggestedFilename()).toBe("Revised-Resume.docx");
    await page.getByRole("button", { name: "Open in Builder" }).click();
    await page.waitForURL(/\/build\?resume=/);
  });
});
