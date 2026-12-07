import { expect, test } from "@playwright/test";

// Reproducible screenshots. PHASE=local writes proof/phase1-local, PHASE=cloud writes proof/phase2-cloud.
const cloud = process.env.PHASE === "cloud";
const dir = cloud ? "proof/phase2-cloud/screenshots" : "proof/phase1-local/screenshots";
const shot = (name: string) => ({ path: `${dir}/${name}`, fullPage: true });

test("headline flow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("notes").locator("li").first()).toBeVisible();
  if (!cloud) await page.screenshot(shot("01-workspace.png"));

  await page.getByTestId("prompt").fill("find notes about the report");
  await page.getByTestId("send").click();
  await expect(page.getByTestId("agent-text").first()).toContainText("found");

  await page.getByTestId("prompt").fill("remind me to review the report tomorrow");
  await page.getByTestId("send").click();
  await expect(page.getByTestId("agent-text").last()).toContainText("Done");
  await expect(page.getByTestId("task-row").first()).toContainText("agent");
  await page.screenshot(shot(cloud ? "01-cloud-agent-task.png" : "02-agent-task.png"));
});

test("call widget", async ({ context }) => {
  const room = `capture-${Date.now()}`;
  const [a, b] = [await context.newPage(), await context.newPage()];
  for (const page of [a, b]) {
    await page.goto("/");
    await page.evaluate((r) => document.querySelector("call-widget")!.setAttribute("room", r), room);
  }
  await a.getByTestId("join").click();
  await b.getByTestId("join").click();
  await expect(a.getByTestId("call-state")).toHaveText("connected", { timeout: 20_000 });
  await expect(b.getByTestId("call-state")).toHaveText("connected", { timeout: 20_000 });
  await a.waitForTimeout(1500); // let the fake camera render a few frames
  await a.screenshot(shot(cloud ? "02-cloud-call.png" : "03-call.png"));
});

test("grafana dashboard", async ({ page }) => {
  test.skip(cloud, "Grafana runs locally only");
  await page.goto("http://localhost:3007/d/aaw-overview/ai-agent-workspace?orgId=1&kiosk&from=now-10m&to=now");
  await page.waitForTimeout(8000); // Prometheus scrapes every 5s
  await page.screenshot(shot("04-grafana.png"));
});
