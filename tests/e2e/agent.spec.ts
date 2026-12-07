import { expect, test } from "@playwright/test";

test("a reminder prompt becomes a saved task through an MCP tool call", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("notes").locator("li").first()).toBeVisible();

  const title = `Review the report ${Date.now() % 100000}`;
  await page.getByTestId("prompt").fill(`remind me to ${title.toLowerCase()} tomorrow`);
  await page.getByTestId("send").click();

  await expect(page.getByTestId("tool-call")).toContainText("create_task");
  await expect(page.getByTestId("agent-text")).toContainText("Done");
  await expect(page.getByTestId("task-row").filter({ hasText: title }).first()).toContainText("agent");
});
