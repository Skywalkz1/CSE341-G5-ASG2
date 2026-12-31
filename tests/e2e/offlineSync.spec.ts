import { expect, test } from "@playwright/test";

test.describe("QA-3: Offline Resilience (Queue Locally -> Reconnect -> Auto-Sync -> Teacher Dashboard)", () => {
  test("completes an activity offline, keeps First-Then board usable offline, auto-syncs on reconnect, and appears on Teacher Dashboard with zero duplicates", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });

    // 1. Check baseline completed count on Teacher Dashboard before offline session
    await page.goto("/login");
    await page.getByRole("button", { name: /Cikgu Amina.*Teacher/i }).click();
    await expect(page.getByRole("heading", { level: 1, name: /Class Overview/i })).toBeVisible();

    const baselineRows = await page.locator("section[aria-labelledby='recent-progress-heading'] tbody tr").count();

    // Switch to Adam (clear sessionStorage only, keeping persisted DB state)
    await page.evaluate(() => sessionStorage.clear());
    await page.goto("/login");
    await page.getByRole("button", { name: /Adam.*Child/i }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: /Today's Learning Board/i }),
    ).toBeVisible();
    await expect(page.getByText("Online")).toBeVisible();

    // Open First activity (Sound Matching Easy) before going offline
    await page.goto("/child/activity/sound-matching?difficulty=EASY");
    await expect(page.getByRole("heading", { level: 1, name: "Sound Matching" })).toBeVisible();

    // 2. Drop network connection (Offline mode)
    await context.setOffline(true);
    await expect(page.getByText(/Offline/i)).toBeVisible();

    // 3. Complete all 3 rounds offline without crashing
    await page.getByRole("button", { name: "Cat" }).click();
    await page.getByRole("button", { name: /Next Sound/i }).click();

    await page.getByRole("button", { name: "Drum" }).click();
    await page.getByRole("button", { name: /Next Sound/i }).click();

    await page.getByRole("button", { name: "Bird" }).click();
    await page.getByRole("button", { name: /Finish & Collect Star/i }).click();

    // Positive reward preview still displays offline and badge shows 1 saved on tablet
    await expect(page.getByText(/Well done!/i)).toBeVisible();
    await expect(page.getByText(/Offline · 1 saved on tablet/i)).toBeVisible();

    // 4. Navigate back to First-Then board while still offline (reads from IndexedDB cache)
    await page.getByRole("button", { name: /Back to Board/i }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: /Today's Learning Board/i }),
    ).toBeVisible();
    await expect(page.getByText(/Offline · 1 saved on tablet/i)).toBeVisible();

    // 5. Restore network connection — OfflineSyncService auto-syncs pending queue
    await context.setOffline(false);
    await expect(page.getByText("Online")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/saved on tablet/i)).toHaveCount(0);

    // 6. Sign in as Cikgu Amina and confirm the synced record appears once (zero duplicates)
    await page.evaluate(() => sessionStorage.clear());
    await page.goto("/login");
    await page.getByRole("button", { name: /Cikgu Amina.*Teacher/i }).click();
    await expect(page.getByRole("heading", { level: 1, name: /Class Overview/i })).toBeVisible();

    const recentTable = page.locator("section[aria-labelledby='recent-progress-heading'] tbody tr");
    await expect(recentTable).toHaveCount(baselineRows + 1);
    await expect(recentTable.first()).toContainText("Adam");
    await expect(recentTable.first()).toContainText("Sound Matching");
  });
});
