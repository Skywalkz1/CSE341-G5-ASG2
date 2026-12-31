import { expect, test, type Page } from "@playwright/test";

async function signInAsAdam(page: Page) {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: /Bijak PPDK/i })).toBeVisible();
  await page.getByRole("button", { name: /Adam.*Child/i }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: /Today's Learning Board/i }),
  ).toBeVisible();
}

async function readHudTelemetry(page: Page): Promise<{ lastMs: number; p95Ms: number }> {
  const hud = page.getByTestId("latency-hud");
  await expect(hud).toBeVisible();
  const text = (await hud.innerText()).trim();
  const match = /Last:\s*([\d.]+)ms\s*\|\s*p95:\s*([\d.]+)ms/i.exec(text);
  expect(match, `Expected measured latency sample in HUD, got: "${text}"`).not.toBeNull();
  return {
    lastMs: Number(match![1]),
    p95Ms: Number(match![2]),
  };
}

test.describe("QA-4: <100ms Child Interaction & Audio Feedback Latency", () => {
  test("hides LatencyHud by default and keeps p95 < 100ms across Sound Matching & Daily Living", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await signInAsAdam(page);

    await page.goto("/child/activity/sound-matching?difficulty=EASY");
    await expect(page.getByRole("heading", { level: 1, name: "Sound Matching" })).toBeVisible();
    await expect(page.getByTestId("latency-hud")).toHaveCount(0);

    await page.goto("/child/activity/sound-matching?difficulty=EASY&debugLatency=1");
    await expect(page.getByTestId("latency-hud")).toContainText("Last: --");

    // Round 1: gentle retry tap + correct tap (Cat)
    await page.getByRole("button", { name: "Cow" }).click();
    await page.getByRole("button", { name: "Cat" }).click();
    await page.getByRole("button", { name: /Next Sound/i }).click();

    // Round 2: Drum
    await page.getByRole("button", { name: "Drum" }).click();
    await page.getByRole("button", { name: /Next Sound/i }).click();

    // Round 3: Bird
    await page.getByRole("button", { name: "Bird" }).click();

    const soundMetrics = await readHudTelemetry(page);
    expect(soundMetrics.lastMs).toBeLessThan(100);
    expect(soundMetrics.p95Ms).toBeLessThan(100);

    await page.getByRole("button", { name: /Finish & Collect Star/i }).click();
    await expect(page.getByText(/Well done!/i)).toBeVisible();

    // Daily Living Routines (ordered step tapping)
    await page.goto("/child/activity/daily-living?difficulty=EASY&debugLatency=1");
    await expect(
      page.getByRole("heading", { level: 1, name: "Daily Living Routines" }),
    ).toBeVisible();

    const easyRoutineSteps = [
      ["Wet Hands", "Rub Soap", "Dry Towel"],
      ["Add Toothpaste", "Brush Teeth", "Rinse Mouth"],
      ["Pack Books", "Add Pencil Case", "Zip School Bag"],
    ] as const;

    for (let r = 0; r < easyRoutineSteps.length; r += 1) {
      for (const label of easyRoutineSteps[r]!) {
        await page.getByRole("button", { name: label }).click();
      }
      if (r < easyRoutineSteps.length - 1) {
        await page.getByRole("button", { name: /Next Routine/i }).click();
      }
    }

    const dailyMetrics = await readHudTelemetry(page);
    expect(dailyMetrics.lastMs).toBeLessThan(100);
    expect(dailyMetrics.p95Ms).toBeLessThan(100);

    await page.getByRole("button", { name: /Finish & Collect Star/i }).click();
    await expect(page.getByText(/Well done!/i)).toBeVisible();
  });

  test("maintains p95 tap-to-feedback latency < 100ms under Slow 3G throttling and full offline mode", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await signInAsAdam(page);

    await page.goto("/child/activity/sound-matching?difficulty=MEDIUM&debugLatency=1");
    await expect(page.getByRole("heading", { level: 1, name: "Sound Matching" })).toBeVisible();

    const cdp = await context.newCDPSession(page);
    try {
      // Simulate high-latency Slow 3G network on Round 1
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 450,
        downloadThroughput: 50 * 1024,
        uploadThroughput: 20 * 1024,
      });

      await page.getByRole("button", { name: "Cat" }).click();
      await page.getByRole("button", { name: "Dog" }).click();
      const throttledMetrics = await readHudTelemetry(page);
      expect(throttledMetrics.p95Ms).toBeLessThan(100);

      await page.getByRole("button", { name: /Next Sound/i }).click();

      // Switch completely offline for Rounds 2 & 3 + completion celebration
      await context.setOffline(true);

      await page.getByRole("button", { name: "Piano" }).click();
      await page.getByRole("button", { name: /Next Sound/i }).click();

      await page.getByRole("button", { name: "Duck" }).click();
      const offlineMetrics = await readHudTelemetry(page);
      expect(offlineMetrics.lastMs).toBeLessThan(100);
      expect(offlineMetrics.p95Ms).toBeLessThan(100);

      await page.getByRole("button", { name: /Finish & Collect Star/i }).click();
      await expect(page.getByText(/Well done!/i)).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  });
});
