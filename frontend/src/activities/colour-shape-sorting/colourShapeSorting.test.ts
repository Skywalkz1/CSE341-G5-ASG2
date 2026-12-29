import "@testing-library/jest-dom/vitest";
import { DIFFICULTY_LEVELS, type LearningPreferencesDTO } from "@bijak-ppdk/shared";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ColourShapeSortingActivity } from "./ColourShapeSortingActivity";
import {
  SORTING_ROUNDS_BY_DIFFICULTY,
  SORT_COLOURS,
  evaluateSortingRound,
} from "./data";

const DEFAULT_PREFS: LearningPreferencesDTO = {
  audioInstructions: true,
  textToSpeech: true,
  calmMode: false,
  speechRate: 0.9,
};

describe("colour-shape-sorting pure data and evaluator", () => {
  it("returns correct: true when selected bin matches target for string and object inputs", () => {
    expect(evaluateSortingRound({ targetBinId: "red-circle" }, "red-circle")).toEqual({
      correct: true,
    });
    expect(
      evaluateSortingRound(
        { targetBinId: "blue-square", targetLabel: "Blue Square", retryCount: 0 },
        { selectedBinId: "blue-square" },
      ),
    ).toEqual({ correct: true });
  });

  it("gives gentle colour and shape guidance on first retry without highlightOptionId", () => {
    const result = evaluateSortingRound(
      { targetBinId: "red-circle", targetLabel: "Red Circle", retryCount: 0 },
      { selectedBinId: "blue-square" },
    );

    expect(result.correct).toBe(false);
    expect(result.hintMessage).toContain("Red Circle");
    expect(result.hintMessage?.toLowerCase()).not.toContain("wrong");
    expect(result.highlightOptionId).toBeUndefined();
  });

  it("sets highlightOptionId on second retry and stateless retries without Wrong copy", () => {
    const secondRetry = evaluateSortingRound(
      { targetBinId: "green-triangle", targetLabel: "Green Triangle", retryCount: 1 },
      { selectedBinId: "gold-star" },
    );
    expect(secondRetry.correct).toBe(false);
    expect(secondRetry.highlightOptionId).toBe("green-triangle");
    expect(secondRetry.hintMessage?.toLowerCase()).not.toContain("wrong");

    const statelessRetry = evaluateSortingRound({ targetBinId: "blue-star" }, "gold-star");
    expect(statelessRetry.correct).toBe(false);
    expect(statelessRetry.highlightOptionId).toBe("blue-star");
    expect(statelessRetry.hintMessage?.toLowerCase()).not.toContain("wrong");
  });

  it("defines 3 valid rounds per difficulty with safe storybook colours", () => {
    for (const colour of Object.values(SORT_COLOURS)) {
      expect(colour.fillHex.toUpperCase()).not.toBe("#941F17");
      expect(colour.fillHex.toUpperCase()).not.toBe("#B42318");
      expect(colour.borderHex.toUpperCase()).not.toBe("#941F17");
      expect(colour.borderHex.toUpperCase()).not.toBe("#B42318");
    }

    for (const level of DIFFICULTY_LEVELS) {
      const rounds = SORTING_ROUNDS_BY_DIFFICULTY[level];
      expect(rounds).toHaveLength(3);

      const expectedBinCount = level === "EASY" ? 2 : 3;
      for (const round of rounds) {
        expect(round.bins).toHaveLength(expectedBinCount);
        const binIds = round.bins.map((bin) => bin.id);
        expect(new Set(binIds).size).toBe(expectedBinCount);
        expect(binIds).toContain(round.item.targetBinId);
      }
    }
  });
});

describe("ColourShapeSortingActivity UI", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders shape silhouettes with labels, supports progressive hints, and completes EASY rounds", async () => {
    const onInteractionLatency = vi.fn();
    const onComplete = vi.fn();

    render(
      createElement(ColourShapeSortingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency,
        onComplete,
      }),
    );

    const activeSection = screen.getByRole("region", { name: "Shape to sort" });
    expect(activeSection.querySelector("svg")).not.toBeNull();
    expect(within(activeSection).getByText("Red Circle")).toBeInTheDocument();

    const binsSection = screen.getByRole("region", { name: "Sorting bins" });
    for (const bin of Array.from(binsSection.querySelectorAll("button[data-bin-id]"))) {
      expect(bin.querySelector("svg")).not.toBeNull();
      expect(bin.textContent?.trim().length).toBeGreaterThan(0);
    }

    // Complete all 3 EASY rounds on first attempt
    fireEvent.pointerDown(screen.getByRole("button", { name: "Red Circle" }));
    fireEvent.click(screen.getByRole("button", { name: "Red Circle" }));
    expect(screen.getByRole("status")).toHaveTextContent("Well done! You sorted the Red Circle.");
    fireEvent.click(screen.getByRole("button", { name: /Next Shape/i }));

    fireEvent.click(screen.getByRole("button", { name: "Green Triangle" }));
    fireEvent.click(screen.getByRole("button", { name: /Next Shape/i }));

    fireEvent.click(screen.getByRole("button", { name: "Blue Square" }));
    fireEvent.click(screen.getByRole("button", { name: /Finish & Collect Star/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0]![0]).toMatchObject({
      correct: true,
      isActivityComplete: true,
      score: 100,
      accuracyPct: 100,
      attemptsCount: 3,
    });
    await waitFor(() => {
      expect(onInteractionLatency).toHaveBeenCalled();
    });
  });

  it("shows Hint pill on second gentle retry without Wrong copy", () => {
    render(
      createElement(ColourShapeSortingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Blue Square" }));
    const banner = screen.getByRole("status");
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    const targetBin = screen.getByRole("button", { name: "Red Circle" });
    expect(within(targetBin).queryByText("Hint")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Blue Square" }));
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    expect(within(targetBin).getByText("Hint")).toBeInTheDocument();
  });
});
