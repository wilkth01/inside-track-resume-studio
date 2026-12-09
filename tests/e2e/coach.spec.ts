import { test, expect, type Page } from "@playwright/test";

async function say(page: Page, text: string) {
  const count = await page.locator("section[aria-label='Conversation with your coach'] li").count();
  await page.getByLabel("Your answer").fill(text);
  await page.getByRole("button", { name: "Send answer" }).click();
  await expect(page.locator("section[aria-label='Conversation with your coach'] li")).toHaveCount(count + 2);
}
async function quick(page: Page, label: string) {
  const count = await page.locator("section[aria-label='Conversation with your coach'] li").count();
  await page.getByLabel("Quick replies").getByRole("button", { name: label, exact: true }).click();
  await expect(page.locator("section[aria-label='Conversation with your coach'] li")).toHaveCount(count + 2);
}

test("coach pathway completes a full resume end to end, and resumes on return", async ({ page }) => {
  await page.goto("/build");
  await page.getByRole("button", { name: /No, Start Fresh/ }).click();
  await page.getByRole("link", { name: /Coach Me Through It/ }).click();
  const coach = page.locator("section[aria-label='Conversation with your coach']");
  await expect(coach).toContainText("what's your full name");

  await say(page, "Riley Example");
  await say(page, "riley.example@widener.edu, 610-555-0199");
  await say(page, "Psychology, minor in Biology");
  await quick(page, "Bachelor of Science");
  await say(page, "May 2028");

  // Leave and come back: the session resumes where it was.
  await page.reload();
  await expect(coach).toContainText("What kinds of roles or fields are you interested in?");
  await expect(page.getByText("Station 3 of 12: Exploring My Options")).toBeVisible();

  await say(page, "Clinical research");
  await quick(page, "Yes");
  await say(page, "Research assistant in the cognition lab");
  await say(page, "Sept 2025 - Present");
  await say(page, "I run study sessions with participants and enter data into SPSS");
  await say(page, "We collected data from 60 participants this semester");
  await quick(page, "Critical Thinking");

  const card = page.locator("text=Proposed Bullet").first().locator("..");
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Add to Resume" }).click();
  await expect(page.getByText(/^Added: /)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Skills Shown/ })).toContainText(/[1-9]/);
  await expect(page.locator("section[aria-labelledby='tray-h']")).toContainText("Critical Thinking");

  await quick(page, "Move on");
  for (let i = 0; i < 6; i++) await quick(page, "Not yet");
  await say(page, "Graduate school in clinical psychology");
  await quick(page, "Skip");
  await quick(page, "Use This Summary");
  await expect(coach).toContainText("Your resume is ready");

  const preview = page.getByRole("region", { name: "Live resume preview" });
  await expect(preview.getByRole("heading", { name: "Riley Example" })).toBeVisible();
  await expect(preview).toContainText("Research assistant");
  await expect(preview).toContainText("Psychology");
  await expect(preview).toContainText(/Run study sessions|Ran study sessions/i);

  await page.getByRole("button", { name: "Choose a Template" }).first().click();
  await expect(page.getByRole("heading", { name: "Choose a Template and Download" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Full-page resume preview" })).toContainText("Riley Example");
});
