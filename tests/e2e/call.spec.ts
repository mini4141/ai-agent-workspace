import { expect, test } from "@playwright/test";

test("two tabs join the call widget and the peers connect", async ({ context }) => {
  const room = `room-${Date.now()}`;
  const [a, b] = [await context.newPage(), await context.newPage()];
  for (const page of [a, b]) {
    await page.goto("/");
    await page.evaluate((r) => document.querySelector("call-widget")!.setAttribute("room", r), room);
  }
  await a.getByTestId("join").click();
  await expect(a.getByTestId("call-state")).toHaveText("joining");
  await b.getByTestId("join").click();
  await expect(a.getByTestId("call-state")).toHaveText("connected", { timeout: 20_000 });
  await expect(b.getByTestId("call-state")).toHaveText("connected", { timeout: 20_000 });
});
