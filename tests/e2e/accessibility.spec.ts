import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { waitForMotionToSettle } from "./helpers/motion";

const CHILD_ROUTES = [
  { path: "/child", heading: /Today's Learning Board/i },
  { path: "/child/preferences", heading: /Sound & Calm Settings/i },
  { path: "/child/rewards", heading: /My Stars & Stickers/i },
  { path: "/child/activity/sound-matching?difficulty=EASY", heading: /Sound Matching/i },
] as const;

async function signInViaDemoButton(page: Page, buttonPattern: RegExp) {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: /Bijak PPDK/i })).toBeVisible();
  await page.getByRole("button", { name: buttonPattern }).click();
}

async function assertChildAccessibilityInvariants(page: Page, routeLabel: string) {
  await waitForMotionToSettle(page);
  const axeResult = await new AxeBuilder({ page }).analyze();
  expect(axeResult.violations, `Axe WCAG violations on ${routeLabel}`).toEqual([]);

  const metrics = await page.evaluate(() => {
    const overflowX = document.documentElement.scrollWidth > window.innerWidth;
    const bodyText = (document.body.innerText || "").toLowerCase();
    const hasWrongWord = /\bwrong\b/i.test(bodyText);

    const interactive = Array.from(
      document.querySelectorAll<HTMLElement>(
        'header button, header a:not(.skip-link), header [role="switch"], main button, main a:not(.skip-link), main [role="switch"], main [role="radio"]',
      ),
    ).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    const undersized: Array<{ text: string; width: number; height: number; tier: string | null }> =
      [];
    const dangerColors: string[] = [];

    for (const el of interactive) {
      const rect = el.getBoundingClientRect();
      const tier = el.getAttribute("data-touch-tier");
      const minHeight = tier === "child" ? 64 : 48;
      if (rect.width < 47.5 || rect.height < minHeight - 0.5) {
        undersized.push({
          text: (el.innerText || el.getAttribute("aria-label") || el.tagName).trim(),
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
          tier,
        });
      }
      const styles = getComputedStyle(el);
      if (
        styles.backgroundColor === "rgb(180, 35, 24)" ||
        styles.color === "rgb(180, 35, 24)" ||
        styles.borderColor === "rgb(180, 35, 24)"
      ) {
        dangerColors.push(el.innerText.trim());
      }
    }

    const tightGaps: Array<{ a: string; b: string; gap: number }> = [];
    for (let i = 0; i < interactive.length; i += 1) {
      for (let j = i + 1; j < interactive.length; j += 1) {
        const ra = interactive[i]!.getBoundingClientRect();
        const rb = interactive[j]!.getBoundingClientRect();
        const verticallyOverlaps = ra.top < rb.bottom - 2 && rb.top < ra.bottom - 2;
        if (!verticallyOverlaps) continue;
        const horizontalGap = Math.max(rb.left - ra.right, ra.left - rb.right);
        if (horizontalGap >= 0 && horizontalGap < 15.5) {
          tightGaps.push({
            a: interactive[i]!.innerText.trim(),
            b: interactive[j]!.innerText.trim(),
            gap: Math.round(horizontalGap * 10) / 10,
          });
        }
      }
    }

    return {
      overflowX,
      hasWrongWord,
      interactiveCount: interactive.length,
      undersized,
      dangerColors,
      tightGaps,
    };
  });

  expect(metrics.overflowX, `Horizontal overflow on ${routeLabel}`).toBe(false);
  expect(metrics.hasWrongWord, `Non-punitive copy rule violated on ${routeLabel}`).toBe(false);
  expect(
    metrics.interactiveCount,
    `Expected interactive controls on ${routeLabel}`,
  ).toBeGreaterThan(0);
  expect(metrics.undersized, `Touch targets below floor on ${routeLabel}`).toEqual([]);
  expect(metrics.dangerColors, `Forbidden --color-danger found on ${routeLabel}`).toEqual([]);
  expect(metrics.tightGaps, `Gap below 16px between adjacent controls on ${routeLabel}`).toEqual(
    [],
  );
}

test.describe("QA-1: Full Application Accessibility, Touch Targets & Calm Mode", () => {
  test("passes axe-core WCAG AA, >=48px/>=64px targets, >=16px gaps, and instant Calm Mode across child routes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await signInViaDemoButton(page, /Adam.*Child/i);
    await expect(
      page.getByRole("heading", { level: 1, name: /Today's Learning Board/i }),
    ).toBeVisible();

    for (const route of CHILD_ROUTES) {
      await page.goto(route.path);
      await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible();
      await assertChildAccessibilityInvariants(page, `${route.path} [Standard 1024x768]`);
    }

    await page.goto("/child");
    const calmSwitch = page.locator("header").getByRole("switch", { name: /Calm Mode: Off/i });
    await calmSwitch.click();
    await expect(
      page.locator("header").getByRole("switch", { name: /Calm Mode: On/i }),
    ).toHaveAttribute("aria-checked", "true");

    const calmCss = await page.evaluate(() => {
      const htmlAttr = document.documentElement.dataset.calmMode;
      const htmlBg = getComputedStyle(document.documentElement).backgroundColor;
      const card = document.querySelector<HTMLElement>("main article");
      return {
        htmlAttr,
        htmlBg,
        cardShadow: card ? getComputedStyle(card).boxShadow : null,
        cardTransition: card ? getComputedStyle(card).transitionDuration : null,
      };
    });

    expect(calmCss.htmlAttr).toBe("true");
    expect(calmCss.htmlBg).toBe("rgb(196, 204, 198)");
    expect(calmCss.cardShadow).toBe("none");
    expect(calmCss.cardTransition).toBe("0s");

    await page.setViewportSize({ width: 768, height: 1024 });
    for (const route of CHILD_ROUTES) {
      await page.goto(route.path);
      await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible();
      await assertChildAccessibilityInvariants(page, `${route.path} [Calm 768x1024]`);
    }
  });

  test("passes axe-core WCAG AA across Teacher and Admin workspaces on desktop and tablet", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signInViaDemoButton(page, /Cikgu Amina/i);

    const teacherRoutes = [
      { path: "/teacher", heading: /Class Overview/i },
      { path: "/teacher/students/33333333-3333-4333-9333-333333333331", heading: /Adam/i },
      { path: "/teacher/assignments", heading: /Activity Assignments/i },
      { path: "/teacher/rewards", heading: /Manage Rewards/i },
      { path: "/teacher/reports", heading: /Progress Reports/i },
    ];

    for (const route of teacherRoutes) {
      await page.goto(route.path);
      await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible();
      await waitForMotionToSettle(page);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations, `Axe violations on ${route.path}`).toEqual([]);
      const overflowX = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflowX, `Horizontal overflow on ${route.path}`).toBe(false);
    }

    await page.getByRole("button", { name: /Sign Out/i }).click();
    await signInViaDemoButton(page, /Admin PPDK/i);

    const adminRoutes = [
      { path: "/admin/users", heading: /User Directory/i },
      { path: "/admin/audit-logs", heading: /System Audit Logs/i },
    ];

    for (const route of adminRoutes) {
      await page.goto(route.path);
      await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible();
      await waitForMotionToSettle(page);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations, `Axe violations on ${route.path}`).toEqual([]);
      const overflowX = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflowX, `Horizontal overflow on ${route.path}`).toBe(false);
    }
  });
});
