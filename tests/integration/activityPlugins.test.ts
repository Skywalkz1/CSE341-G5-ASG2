import "@testing-library/jest-dom/vitest";
import { ACTIVITY_TYPES, type LearningPreferencesDTO } from "@bijak-ppdk/shared";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  activityRegistry,
  getActivityPlugin,
  listActivityPlugins,
} from "../../frontend/src/activities/registry";
import runnerSource from "../../frontend/src/pages/child/ActivityRunnerPage.tsx?raw";

const DEFAULT_PREFS: LearningPreferencesDTO = {
  audioInstructions: true,
  textToSpeech: true,
  calmMode: false,
  speechRate: 0.9,
};

const MISMATCH_CASES: Record<string, { roundState: unknown; input: unknown }> = {
  "money-shopping": { roundState: { targetSen: 30 }, input: { paidSen: 100 } },
  "emotion-matching": { roundState: { targetEmotionId: "happy" }, input: "sad" },
  "colour-shape-sorting": { roundState: { targetBinId: "red-circle" }, input: "blue-square" },
};

describe("QA-2: ActivityPlugin Modularity & Contract Compliance", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("registers all 3 Slice 4 plugins consistently across registry helpers", () => {
    const expectedSlugs = ["money-shopping", "emotion-matching", "colour-shape-sorting"];
    const registeredSlugs = listActivityPlugins().map((plugin) => plugin.slug);

    for (const slug of expectedSlugs) {
      expect(registeredSlugs).toContain(slug);
      expect(activityRegistry[slug]).toBeDefined();
      expect(getActivityPlugin(slug)).toBe(activityRegistry[slug]);
    }
  });

  it("enforces ActivityPlugin shape and non-punitive evaluate() across every registered plugin", () => {
    const plugins = listActivityPlugins();
    expect(plugins.length).toBeGreaterThanOrEqual(3);

    for (const plugin of plugins) {
      expect(plugin.slug.trim().length).toBeGreaterThan(0);
      expect(ACTIVITY_TYPES).toContain(plugin.activityType);
      expect(plugin.title.trim().length).toBeGreaterThan(0);
      expect(plugin.description.trim().length).toBeGreaterThan(0);
      expect(plugin.defaultPoints).toBeGreaterThan(0);
      expect(Array.isArray(plugin.preloadAssets)).toBe(true);
      expect(typeof plugin.launch).toBe("function");
      expect(typeof plugin.evaluate).toBe("function");

      const mismatchCase = MISMATCH_CASES[plugin.slug] ?? {
        roundState: {},
        input: "__invalid__",
      };
      const result = plugin.evaluate(mismatchCase.roundState, mismatchCase.input);
      expect(result.correct).toBe(false);
      if (result.hintMessage !== undefined) {
        expect(result.hintMessage.toLowerCase()).not.toContain("wrong");
      }
    }
  });

  it("keeps ActivityRunnerPage 100% free of hardcoded activity slug branches", () => {
    const allCanonicalSlugs = [
      "sound-matching",
      "daily-living",
      "money-shopping",
      "emotion-matching",
      "colour-shape-sorting",
    ];

    for (const slug of allCanonicalSlugs) {
      expect(runnerSource).not.toContain(slug);
    }
  });

  it("renders colour-shape-sorting bins with colour, shape SVG, text label, and completes all 3 EASY rounds", () => {
    const plugin = getActivityPlugin("colour-shape-sorting");
    expect(plugin).toBeDefined();
    if (!plugin) return;

    const onComplete = vi.fn();
    render(
      createElement(plugin.launch, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete,
      }),
    );

    const binsSection = screen.getByRole("region", { name: "Sorting bins" });
    const bins = Array.from(binsSection.querySelectorAll("button[data-bin-id]"));
    expect(bins.length).toBeGreaterThanOrEqual(2);

    // WCAG SC 1.4.1: every bin must include an inline SVG silhouette and a visible text label.
    for (const bin of bins) {
      expect(bin.querySelector("svg")).not.toBeNull();
      expect(bin.textContent?.trim().length).toBeGreaterThan(0);
    }

    // Round 1 (Red Circle): test gentle progressive retry before solving.
    fireEvent.click(screen.getByRole("button", { name: "Blue Square" }));
    const banner = screen.getByRole("status");
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");

    // Second tap on Blue Square triggers the Hint pill on Red Circle.
    fireEvent.click(screen.getByRole("button", { name: "Blue Square" }));
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    const redCircleBin = screen.getByRole("button", { name: /Red Circle/i });
    expect(within(redCircleBin).getByText("Hint")).toBeInTheDocument();

    fireEvent.click(redCircleBin);
    fireEvent.click(screen.getByRole("button", { name: /Next Shape/i }));

    // Round 2: Green Triangle
    fireEvent.click(screen.getByRole("button", { name: /Green Triangle/i }));
    fireEvent.click(screen.getByRole("button", { name: /Next Shape/i }));

    // Round 3: Blue Square
    fireEvent.click(screen.getByRole("button", { name: /Blue Square/i }));
    fireEvent.click(screen.getByRole("button", { name: /Finish & Collect Star/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0]![0]).toMatchObject({
      correct: true,
      isActivityComplete: true,
    });
  });
});
