import { test, expect } from "@playwright/test";

test("landing page leads to both paths", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Inside Track");
  await expect(page.getByText("Placeholder figures for CDD to confirm")).toBeVisible();
  await page.getByRole("link", { name: "Start a Review" }).click();
  await page.waitForURL(/\/review$/);
  await page.goto("/");
  await page.getByRole("link", { name: "Start Building" }).click();
  await page.waitForURL(/\/build$/);
});

test("a demo student signs in and sees their resume and past reviews", async ({ page }) => {
  await page.goto("/signin");
  await page.getByRole("button", { name: "Sign in as Dana Kowalski" }).click();
  await page.waitForURL(/\/my$/);
  await expect(page.getByRole("banner")).toContainText("Signed in as Dana Kowalski");
  const saved = page.getByRole("region", { name: "Saved Resumes" });
  await expect(saved.getByRole("heading", { level: 3 }).first()).toBeVisible();
  const reviews = page.getByRole("table", { name: /Past reviews/ });
  await expect(reviews.getByRole("row")).not.toHaveCount(1);
  await reviews.getByRole("link", { name: /Open review/ }).first().click();
  await expect(page.getByRole("heading", { name: "Overall Score" })).toBeVisible();
  await page.goto("/signin");
  await page.getByRole("button", { name: "Sign Out" }).click();
  await expect(page.getByRole("banner")).toContainText("Sign In");
});

test("guest work moves to the account on sign-in, and a resume can be deleted", async ({ page }) => {
  await page.goto("/build");
  await page.getByRole("button", { name: /No, Start Fresh/ }).click();
  await page.getByRole("link", { name: /I'll Fill It In/ }).click();
  await page.getByLabel("Full Name").fill("Guest Mover");
  await expect(page.getByText("All changes saved")).toBeVisible();

  await page.goto("/my");
  await expect(page.getByText("You're using the tool as a guest.")).toBeVisible();
  await page.goto("/signin");
  await expect(page.getByText(/saved item/)).toBeVisible();
  await page.getByLabel("Full Name").fill("Morgan Example");
  await page.getByLabel("Email").fill("morgan.example@widener.edu");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await page.waitForURL(/\/my$/);
  const saved = page.getByRole("region", { name: "Saved Resumes" });
  await expect(saved.getByRole("listitem")).toHaveCount(1);

  await saved.getByRole("button", { name: /^Delete / }).click();
  await page.getByRole("button", { name: "Yes, Delete" }).click();
  await expect(page.getByText("No Resumes Yet")).toBeVisible();
});
