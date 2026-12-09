import { expect, type Page } from "@playwright/test";
import { createClient } from "@libsql/client";

export const SAMPLE_TEXT = `Jordan Example
jordan.example@widener.edu | 610-555-0100 | Chester, PA

EDUCATION
Widener University, Chester, PA  May 2027
B.S. Biology, GPA 3.2

EXPERIENCE
Shift Lead, Campus Cafe, Chester, PA  Sept 2024 - Present
• Responsible for opening the cafe and counting the register
• I helped with training new employees
• Handled customer complaints during busy lunch shifts
Volunteer, Chester Food Bank  2023 - 2024
• Sorted donations and packed boxes for families

SKILLS
Microsoft Excel, customer service, teamwork`;

/** Reads the e2e database directly (same libSQL driver the app uses; no native build step). */
export async function query<T>(sql: string, args: Array<string | number> = []): Promise<T[]> {
  const client = createClient({ url: "file:e2e.db" });
  try {
    return (await client.execute({ sql, args })).rows as unknown as T[];
  } finally {
    client.close();
  }
}

export async function pasteAndContinue(page: Page, text = SAMPLE_TEXT) {
  await page.goto("/review");
  await page.getByRole("tab", { name: "Paste Text" }).click();
  await page.getByLabel("Resume Text").fill(text);
  await expect(page.getByRole("list", { name: "Resume text as we read it" })).toBeVisible();
  await page.getByRole("button", { name: "Continue to Review Type" }).click();
}

export async function startReview(page: Page) {
  await page.getByRole("button", { name: "Start My Review" }).click();
  await page.waitForURL(/\/review\/[a-z0-9]+$/, { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Overall Score" })).toBeVisible();
}
