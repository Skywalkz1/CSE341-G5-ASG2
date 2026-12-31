import type { Page } from "@playwright/test";

/**
 * Waits until entrance animations have finished, so axe-core checks the contrast people
 * actually read rather than text that is still fading in. GSAP fades through inline opacity,
 * so the page has settled once those values stop changing for half a second. Position is
 * ignored because the login illustration floats continuously.
 */
export async function waitForMotionToSettle(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const readOpacity = () =>
          Array.from(
            document.querySelectorAll<HTMLElement>("[style]"),
            (el) => `${el.style.opacity}/${el.style.visibility}`,
          ).join();
        const startedAt = performance.now();
        let previous = readOpacity();
        let changedAt = startedAt;
        const check = () => {
          const now = performance.now();
          const current = readOpacity();
          if (current !== previous) {
            previous = current;
            changedAt = now;
          }
          if (now - changedAt >= 500) resolve();
          else if (now - startedAt > 8000) reject(new Error("Animations did not finish."));
          else requestAnimationFrame(check);
        };
        check();
      }),
  );
}
