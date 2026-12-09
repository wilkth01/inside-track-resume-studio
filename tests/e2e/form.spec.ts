import { test, expect } from "@playwright/test";

test("form pathway completes a resume", async ({ page }) => {
  await page.goto("/build");
  await page.getByRole("button", { name: /No, Start Fresh/ }).click();
  await page.getByRole("link", { name: /I'll Fill It In/ }).click();
  await expect(page.getByRole("heading", { name: "Fill It In", level: 1 })).toBeVisible();
  const preview = page.getByRole("region", { name: "Live resume preview" });

  await page.getByLabel("Full Name").fill("Morgan Testcase");
  const email = page.getByLabel("Email");
  await email.fill("morgan-at-example");
  await email.blur();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Check this email address.")).toBeVisible();
  await email.fill("morgan@example.edu");
  await expect(email).not.toHaveAttribute("aria-invalid", "true");
  await expect(preview.getByRole("heading", { name: "Morgan Testcase" })).toBeVisible();

  await page.getByRole("button", { name: "Add Education" }).click();
  await page.getByLabel("Degree").fill("B.S. Computer Science");
  await page.getByLabel("Graduation Date").fill("May 2028");

  await page.getByRole("button", { name: "Add Experience" }).click();
  await page.getByLabel("Title or Role").fill("Tutor");
  await page.getByLabel("Organization").fill("Demo Writing Center");
  await page.getByLabel("Bullet 1", { exact: true }).fill("I was responsible for helping students with essays");
  await page.getByRole("button", { name: "Check This Bullet" }).click();
  const results = page.getByRole("list", { name: "Check results for bullet 1" });
  await expect(results).toContainText("Start with an action verb");
  await page.getByRole("button", { name: "Suggest a Rewrite" }).click();
  await page.getByRole("button", { name: "Use This" }).first().click();
  await expect(page.getByLabel("Bullet 1", { exact: true })).not.toHaveValue(/I was responsible/);

  await page.getByRole("button", { name: "Add a Bullet" }).click();
  await page.getByLabel("Bullet 2", { exact: true }).fill("Tutored 15 students a week in first-year writing");
  // keyboard reorder: move bullet 2 above bullet 1
  const handle = page.getByRole("button", { name: /Drag to reorder bullets for Tutor item 2/ });
  await handle.focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(250);
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(400);
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Bullet 1", { exact: true })).toHaveValue("Tutored 15 students a week in first-year writing");

  await page.getByLabel("Technical").fill("Python, Java, Git");
  await expect(preview).toContainText("Tutored 15 students a week");
  await expect(preview).toContainText("Python, Java, Git");
  await expect(page.getByRole("status").filter({ hasText: "All changes saved" })).toBeVisible();

  await page.getByRole("button", { name: "Finish and Download" }).click();
  await expect(page.getByRole("heading", { name: "Choose a Template and Download" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Full-page resume preview" })).toContainText("Tutored 15 students a week");
});
