import "@testing-library/jest-dom/vitest";
import { DIFFICULTY_LEVELS, type LearningPreferencesDTO } from "@bijak-ppdk/shared";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { audioEngine } from "../../ui_components/AudioEngine";
import { EmotionMatchingActivity } from "./EmotionMatchingActivity";
import {
  EMOTION_CATALOGUE,
  EMOTION_PRELOAD_ASSETS,
  EMOTION_ROUNDS_BY_DIFFICULTY,
  evaluateEmotionRound,
  getEmotionById,
} from "./data";

const DEFAULT_PREFS: LearningPreferencesDTO = {
  audioInstructions: true,
  textToSpeech: true,
  calmMode: false,
  speechRate: 0.9,
};

describe("emotion-matching pure data and evaluator", () => {
  it("returns correct: true when selected emotion matches target for string and object inputs", () => {
    expect(evaluateEmotionRound({ targetEmotionId: "happy" }, "happy")).toEqual({
      correct: true,
    });
    expect(
      evaluateEmotionRound({ targetEmotionId: "calm", retryCount: 0 }, { selectedEmotionId: "calm" }),
    ).toEqual({ correct: true });
  });

  it("gives a facial clue without highlighting on the first retry (retryCount: 0)", () => {
    const result = evaluateEmotionRound(
      { targetEmotionId: "sad", retryCount: 0 },
      { selectedEmotionId: "happy" },
    );

    expect(result.correct).toBe(false);
    expect(result.hintMessage).toContain("gentle tear");
    expect(result.hintMessage?.toLowerCase()).not.toContain("wrong");
    expect(result.highlightOptionId).toBeUndefined();
  });

  it("adds highlightOptionId on second retry and stateless retries with non-punitive copy", () => {
    const secondRetry = evaluateEmotionRound(
      { targetEmotionId: "scared", retryCount: 1 },
      { selectedEmotionId: "calm" },
    );
    expect(secondRetry.correct).toBe(false);
    expect(secondRetry.highlightOptionId).toBe("scared");
    expect(secondRetry.hintMessage).toContain("hands by the cheeks");
    expect(secondRetry.hintMessage?.toLowerCase()).not.toContain("wrong");

    const statelessRetry = evaluateEmotionRound({ targetEmotionId: "angry" }, "happy");
    expect(statelessRetry.correct).toBe(false);
    expect(statelessRetry.highlightOptionId).toBe("angry");
    expect(statelessRetry.hintMessage?.toLowerCase()).not.toContain("wrong");
  });

  it("defines 3 valid curated rounds per difficulty with matching catalogue and preload paths", () => {
    const preloadSet = new Set(EMOTION_PRELOAD_ASSETS);

    expect(EMOTION_CATALOGUE).toHaveLength(6);
    for (const emotion of EMOTION_CATALOGUE) {
      expect(emotion.imageSrc.startsWith("/illustrations/emotion-")).toBe(true);
      expect(preloadSet.has(emotion.imageSrc)).toBe(true);
      expect(getEmotionById(emotion.id)).toBe(emotion);
    }

    for (const level of DIFFICULTY_LEVELS) {
      const rounds = EMOTION_ROUNDS_BY_DIFFICULTY[level];
      expect(rounds).toHaveLength(3);

      const expectedOptionCount = level === "EASY" ? 3 : 4;
      for (const round of rounds) {
        expect(round.optionIds).toHaveLength(expectedOptionCount);
        expect(new Set(round.optionIds).size).toBe(expectedOptionCount);
        expect(round.optionIds).toContain(round.targetEmotionId);

        for (const optionId of round.optionIds) {
          expect(getEmotionById(optionId)).toBeDefined();
        }
      }
    }
  });
});

describe("EmotionMatchingActivity UI", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("completes all 3 EASY rounds and reports latency and score", async () => {
    const onInteractionLatency = vi.fn();
    const onComplete = vi.fn();

    render(
      createElement(EmotionMatchingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency,
        onComplete,
      }),
    );

    // Round 1: Happy
    fireEvent.pointerDown(screen.getByRole("button", { name: "Happy" }));
    fireEvent.click(screen.getByRole("button", { name: "Happy" }));
    expect(screen.getByRole("status")).toHaveTextContent("Well done! That face is Happy.");
    fireEvent.click(screen.getByRole("button", { name: /Next Face/i }));

    // Round 2: Sad
    fireEvent.click(screen.getByRole("button", { name: "Sad" }));
    expect(screen.getByRole("status")).toHaveTextContent("Well done! That face is Sad.");
    fireEvent.click(screen.getByRole("button", { name: /Next Face/i }));

    // Round 3: Calm
    fireEvent.click(screen.getByRole("button", { name: "Calm" }));
    expect(screen.getByRole("status")).toHaveTextContent("Well done! That face is Calm.");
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

  it("applies progressive retry scaffolding without Wrong copy", () => {
    render(
      createElement(EmotionMatchingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    // First retry: clue only, no Hint pill yet
    fireEvent.click(screen.getByRole("button", { name: "Sad" }));
    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent("arched smiling eyes and a wide smile");
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    const happyBtn = screen.getByRole("button", { name: "Happy" });
    expect(within(happyBtn).queryByText("Hint")).not.toBeInTheDocument();

    // Second retry: Hint pill appears on Happy button
    fireEvent.click(screen.getByRole("button", { name: "Angry" }));
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    expect(within(happyBtn).getByText("Hint")).toBeInTheDocument();
  });

  it("reads individual emotion labels aloud via TTS button", () => {
    const speakSpy = vi.spyOn(audioEngine, "speak").mockResolvedValue();

    render(
      createElement(EmotionMatchingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Hear Happy" }));
    expect(speakSpy).toHaveBeenCalledWith("Happy", DEFAULT_PREFS);
  });
});
