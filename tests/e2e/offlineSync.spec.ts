import { expect, test } from "@playwright/test";

test.describe("QA-3: Offline Resilience (Queue Locally -> Reconnect -> Auto-Sync)", () => {
  test("completes an activity offline without crashing, shows pending badge, and auto-syncs on reconnect", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });

    // 1. Sign in as Adam while online so schedule is cached in IndexedDB
    await page.goto("/login");
    await page.getByRole("button", { name: /Adam.*Child/i }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: /Today's Learning Board/i }),
    ).toBeVisible();
    await expect(page.getByText("Online")).toBeVisible();

    // Navigate into Sound Matching Easy before going offline
    await page.goto("/child/activity/sound-matching?difficulty=EASY");
    await expect(page.getByRole("heading", { level: 1, name: "Sound Matching" })).toBeVisible();

    // 2. Drop network connection (Offline mode)
    await context.setOffline(true);
    await expect(page.getByText(/Offline/i)).toBeVisible();

    // 3. Complete all 3 rounds offline without any crash
    await page.getByRole("button", { name: "Cat" }).click();
    await page.getByRole("button", { name: /Next Sound/i }).click();

    await page.getByRole("button", { name: "Drum" }).click();
    await page.getByRole("button", { name: /Next Sound/i }).click();

    await page.getByRole("button", { name: "Bird" }).click();
    await page.getByRole("button", { name: /Finish & Collect Star/i }).click();

    // Positive reward preview still displays offline and badge shows 1 saved on tablet
    await expect(page.getByText(/Well done!/i)).toBeVisible();
    await expect(page.getByText(/Offline · 1 saved on tablet/i)).toBeVisible();

    // 4. Restore network connection — OfflineSyncService auto-syncs pending queue
    await context.setOffline(false);
    await expect(page.getByText("Online")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/saved on tablet/i)).toHaveCount(0);
  });
});
