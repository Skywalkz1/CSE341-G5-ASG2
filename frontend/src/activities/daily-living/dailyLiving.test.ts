import "@testing-library/jest-dom/vitest";
import { DIFFICULTY_LEVELS, type LearningPreferencesDTO } from "@bijak-ppdk/shared";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { audioEngine } from "../../ui_components/AudioEngine";
import { DailyLivingActivity } from "./DailyLivingActivity";
import {
  DAILY_LIVING_PRELOAD_ASSETS,
  DAILY_LIVING_ROUNDS_BY_DIFFICULTY,
  ROUTINE_STEPS_CATALOGUE,
  evaluateDailyLivingStep,
  getRoutineStepById,
} from "./data";

const DEFAULT_PREFS: LearningPreferencesDTO = {
  audioInstructions: true,
  textToSpeech: true,
  calmMode: false,
  speechRate: 0.9,
};

describe("daily-living pure data and evaluator", () => {
  it("returns correct: true when selected step matches expected next step for string and object inputs", () => {
    expect(evaluateDailyLivingStep({ expectedStepId: "hands-wet" }, "hands-wet")).toEqual({
      correct: true,
    });
    expect(
      evaluateDailyLivingStep(
        { expectedStepId: "teeth-paste", retryCount: 0 },
        { selectedStepId: "teeth-paste" },
      ),
    ).toEqual({ correct: true });
  });

  it("gives a gentle clue without highlightOptionId on first out-of-order tap (retryCount: 0)", () => {
    const result = evaluateDailyLivingStep(
      { expectedStepId: "hands-wet", retryCount: 0 },
      { selectedStepId: "hands-dry" },
    );

    expect(result.correct).toBe(false);
    expect(result.hintMessage).toBeDefined();
    expect(result.hintMessage?.toLowerCase()).not.toContain("wrong");
    expect(result.highlightOptionId).toBeUndefined();
  });

  it("adds highlightOptionId for the expected next step on second retry and stateless retries", () => {
    const secondRetry = evaluateDailyLivingStep(
      { expectedStepId: "bag-books", retryCount: 1 },
      { selectedStepId: "bag-zip" },
    );
    expect(secondRetry.correct).toBe(false);
    expect(secondRetry.highlightOptionId).toBe("bag-books");
    expect(secondRetry.hintMessage?.toLowerCase()).not.toContain("wrong");

    const stateless = evaluateDailyLivingStep({ expectedStepId: "teeth-brush" }, "teeth-rinse");
    expect(stateless.correct).toBe(false);
    expect(stateless.highlightOptionId).toBe("teeth-brush");
    expect(stateless.hintMessage?.toLowerCase()).not.toContain("wrong");
  });

  it("defines 12 illustrated routine steps and 3 ordered rounds across EASY, MEDIUM, and HARD", () => {
    const preloadSet = new Set(DAILY_LIVING_PRELOAD_ASSETS);
    expect(ROUTINE_STEPS_CATALOGUE).toHaveLength(12);

    for (const step of ROUTINE_STEPS_CATALOGUE) {
      expect(step.imageSrc.startsWith("/illustrations/routine-")).toBe(true);
      expect(preloadSet.has(step.imageSrc)).toBe(true);
      expect(getRoutineStepById(step.id)).toBe(step);
    }

    for (const level of DIFFICULTY_LEVELS) {
      const rounds = DAILY_LIVING_ROUNDS_BY_DIFFICULTY[level];
      expect(rounds).toHaveLength(3);

      const expectedStepCount = level === "EASY" ? 3 : 4;
      for (const round of rounds) {
        expect(round.orderedStepIds).toHaveLength(expectedStepCount);
        expect(round.cardOrderIds).toHaveLength(expectedStepCount);
        expect(new Set(round.orderedStepIds)).toEqual(new Set(round.cardOrderIds));
      }
    }
  });
});

describe("DailyLivingActivity UI", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("taps steps in order across all 3 EASY routines and reports latency and 100% score", async () => {
    const onInteractionLatency = vi.fn();
    const onComplete = vi.fn();

    render(
      createElement(DailyLivingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency,
        onComplete,
      }),
    );

    const easyRounds = DAILY_LIVING_ROUNDS_BY_DIFFICULTY.EASY;
    for (let rIdx = 0; rIdx < easyRounds.length; rIdx += 1) {
      const round = easyRounds[rIdx]!;
      for (const stepId of round.orderedStepIds) {
        const step = getRoutineStepById(stepId)!;
        const btn = screen.getByRole("button", { name: new RegExp(step.label, "i") });
        fireEvent.pointerDown(btn);
        fireEvent.click(btn);
      }

      const isLast = rIdx === easyRounds.length - 1;
      fireEvent.click(
        screen.getByRole("button", {
          name: isLast ? /Finish & Collect Star/i : /Next Routine/i,
        }),
      );
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0]![0]).toMatchObject({
      correct: true,
      isActivityComplete: true,
      score: 100,
      accuracyPct: 100,
      attemptsCount: 9,
    });
    await waitFor(() => {
      expect(onInteractionLatency).toHaveBeenCalled();
    });
  });

  it("shows gentle clue on first out-of-order tap and Hint pill on second retry without Wrong copy", () => {
    render(
      createElement(DailyLivingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    const firstRound = DAILY_LIVING_ROUNDS_BY_DIFFICULTY.EASY[0]!;
    const expectedFirst = getRoutineStepById(firstRound.orderedStepIds[0]!)!;
    const laterStep = getRoutineStepById(firstRound.orderedStepIds[2]!)!;

    fireEvent.click(screen.getByRole("button", { name: new RegExp(laterStep.label, "i") }));
    const banner = screen.getByRole("status");
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    const expectedBtn = screen.getByRole("button", { name: new RegExp(expectedFirst.label, "i") });
    expect(within(expectedBtn).queryByText("Hint")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: new RegExp(laterStep.label, "i") }));
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    expect(within(expectedBtn).getByText("Hint")).toBeInTheDocument();
  });

  it("reads routine instructions aloud when Hear It Again is tapped", () => {
    const speakSpy = vi.spyOn(audioEngine, "speak").mockResolvedValue();

    render(
      createElement(DailyLivingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: /Hear It Again/i }));
    expect(speakSpy).toHaveBeenCalledTimes(1);
  });
});
