import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { waitForMotionToSettle } from "./helpers/motion";

const SELF_HOSTED_FONTS = [
  "/fonts/Lexend-Variable.woff2",
  "/fonts/Nunito-Variable.woff2",
  "/fonts/Inter-Variable.woff2",
];

test("Sprint 0 smoke: Warm Classroom Storybook tokens, Calm Mode toggle, offline fonts, and axe-core AA", async ({
  page,
}) => {
  const externalRequests: string[] = [];
  page.on("request", (req) => {
    const url = req.url();
    if (url.startsWith("http://") || url.startsWith("https://")) {
      const { hostname } = new URL(url);
      if (hostname !== "localhost" && hostname !== "127.0.0.1") {
        externalRequests.push(url);
      }
    }
  });

  await page.goto("/");

  await expect(page.locator("main#main-content")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: /Bijak PPDK/i })).toBeVisible();

  const standardStyles = await page.evaluate(() => {
    const htmlBg = getComputedStyle(document.documentElement).backgroundColor;
    const card = document.querySelector("main section");
    const cardTransition = card ? getComputedStyle(card).transitionDuration : null;
    return { htmlBg, cardTransition };
  });
  expect(standardStyles.htmlBg).toBe("rgb(214, 201, 178)");
  expect(standardStyles.cardTransition).toBe("0.16s");

  await waitForMotionToSettle(page);
  const standardAxe = await new AxeBuilder({ page }).analyze();
  expect(standardAxe.violations).toEqual([]);

  await page.evaluate(() => {
    document.documentElement.dataset.calmMode = "true";
  });

  const calmStyles = await page.evaluate(() => {
    const htmlBg = getComputedStyle(document.documentElement).backgroundColor;
    const card = document.querySelector("main section");
    const cardTransition = card ? getComputedStyle(card).transitionDuration : null;
    return { htmlBg, cardTransition };
  });
  expect(calmStyles.htmlBg).toBe("rgb(196, 204, 198)");
  expect(calmStyles.cardTransition).toBe("0s");

  await waitForMotionToSettle(page);
  const calmAxe = await new AxeBuilder({ page }).analyze();
  expect(calmAxe.violations).toEqual([]);

  for (const fontPath of SELF_HOSTED_FONTS) {
    const response = await page.request.get(fontPath);
    expect(response.status(), `Expected 200 for ${fontPath}`).toBe(200);
    const body = await response.body();
    expect(body.byteLength, `Expected >10KB WOFF2 for ${fontPath}`).toBeGreaterThan(10000);
  }

  expect(externalRequests).toEqual([]);
});
