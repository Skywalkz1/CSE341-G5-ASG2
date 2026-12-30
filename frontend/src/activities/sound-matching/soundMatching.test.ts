import "@testing-library/jest-dom/vitest";
import { DIFFICULTY_LEVELS, type LearningPreferencesDTO } from "@bijak-ppdk/shared";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { audioEngine } from "../../ui_components/AudioEngine";
import { SoundMatchingActivity } from "./SoundMatchingActivity";
import {
  SOUND_CATALOGUE,
  SOUND_PRELOAD_ASSETS,
  SOUND_ROUNDS_BY_DIFFICULTY,
  evaluateSoundRound,
  getSoundItemById,
} from "./data";

const DEFAULT_PREFS: LearningPreferencesDTO = {
  audioInstructions: true,
  textToSpeech: true,
  calmMode: false,
  speechRate: 0.9,
};

describe("sound-matching pure data and evaluator", () => {
  it("returns correct: true when selected option matches target for string and object inputs", () => {
    expect(evaluateSoundRound({ targetSoundId: "cat" }, "cat")).toEqual({ correct: true });
    expect(
      evaluateSoundRound({ targetSoundId: "piano", retryCount: 0 }, { selectedSoundId: "piano" }),
    ).toEqual({ correct: true });
  });

  it("returns a gentle sound clue without highlightOptionId on first retry (retryCount: 0)", () => {
    const result = evaluateSoundRound(
      { targetSoundId: "cat", retryCount: 0 },
      { selectedSoundId: "dog" },
    );

    expect(result.correct).toBe(false);
    expect(result.hintMessage).toBeDefined();
    expect(result.hintMessage?.toLowerCase()).not.toContain("wrong");
    expect(result.highlightOptionId).toBeUndefined();
  });

  it("adds highlightOptionId on second retry and stateless retries without Wrong copy", () => {
    const secondRetry = evaluateSoundRound(
      { targetSoundId: "drum", retryCount: 1 },
      { selectedSoundId: "bell" },
    );
    expect(secondRetry.correct).toBe(false);
    expect(secondRetry.highlightOptionId).toBe("drum");
    expect(secondRetry.hintMessage?.toLowerCase()).not.toContain("wrong");

    const statelessRetry = evaluateSoundRound({ targetSoundId: "bird" }, "cow");
    expect(statelessRetry.correct).toBe(false);
    expect(statelessRetry.highlightOptionId).toBe("bird");
    expect(statelessRetry.hintMessage?.toLowerCase()).not.toContain("wrong");
  });

  it("defines Animal and Instrument rounds across all 3 difficulties with preloaded wav assets", () => {
    const preloadSet = new Set(SOUND_PRELOAD_ASSETS);
    expect(SOUND_CATALOGUE).toHaveLength(10);

    const categories = new Set(SOUND_CATALOGUE.map((item) => item.category));
    expect(categories).toEqual(new Set(["animal", "instrument"]));

    for (const item of SOUND_CATALOGUE) {
      expect(item.imageSrc).toBe(`/illustrations/sound-${item.id}.svg`);
      expect(item.audioSrc).toBe(`/audio/${item.id}.wav`);
      expect(preloadSet.has(item.audioSrc)).toBe(true);
      expect(getSoundItemById(item.id)).toBe(item);
    }

    for (const level of DIFFICULTY_LEVELS) {
      const rounds = SOUND_ROUNDS_BY_DIFFICULTY[level];
      expect(rounds).toHaveLength(3);

      const expectedCount = level === "EASY" ? 3 : 4;
      const roundCategories = new Set<string>();

      for (const round of rounds) {
        expect(round.optionIds).toHaveLength(expectedCount);
        expect(new Set(round.optionIds).size).toBe(expectedCount);
        expect(round.optionIds).toContain(round.targetSoundId);
        const target = getSoundItemById(round.targetSoundId);
        expect(target).toBeDefined();
        if (target) roundCategories.add(target.category);
      }

      expect(roundCategories.has("animal")).toBe(true);
      expect(roundCategories.has("instrument")).toBe(true);
    }
  });
});

describe("SoundMatchingActivity UI", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("plays the target audio cue when Hear It Again is tapped (including Calm Mode)", () => {
    const playCueSpy = vi.spyOn(audioEngine, "playCue").mockResolvedValue();
    const calmPrefs: LearningPreferencesDTO = { ...DEFAULT_PREFS, calmMode: true };

    render(
      createElement(SoundMatchingActivity, {
        difficulty: "EASY",
        preferences: calmPrefs,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    const firstTarget = getSoundItemById(SOUND_ROUNDS_BY_DIFFICULTY.EASY[0]!.targetSoundId)!;
    playCueSpy.mockClear();

    fireEvent.click(screen.getByRole("button", { name: /Hear It Again/i }));
    expect(playCueSpy).toHaveBeenCalledWith(firstTarget.audioSrc, calmPrefs);
  });

  it("completes all 3 EASY rounds and reports latency and 100% score", async () => {
    vi.spyOn(audioEngine, "playCue").mockResolvedValue();
    const onInteractionLatency = vi.fn();
    const onComplete = vi.fn();

    render(
      createElement(SoundMatchingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency,
        onComplete,
      }),
    );

    for (let idx = 0; idx < SOUND_ROUNDS_BY_DIFFICULTY.EASY.length; idx += 1) {
      const round = SOUND_ROUNDS_BY_DIFFICULTY.EASY[idx]!;
      const target = getSoundItemById(round.targetSoundId)!;
      const btn = screen.getByRole("button", { name: new RegExp(target.label, "i") });

      fireEvent.pointerDown(btn);
      fireEvent.click(btn);
      expect(screen.getByRole("status")).toHaveTextContent(new RegExp(target.label, "i"));

      const isLast = idx === SOUND_ROUNDS_BY_DIFFICULTY.EASY.length - 1;
      fireEvent.click(
        screen.getByRole("button", {
          name: isLast ? /Finish & Collect Star/i : /Next Sound/i,
        }),
      );
    }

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

  it("shows gentle retry clue first and Hint badge on second retry without Wrong copy", () => {
    vi.spyOn(audioEngine, "playCue").mockResolvedValue();

    render(
      createElement(SoundMatchingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    const round = SOUND_ROUNDS_BY_DIFFICULTY.EASY[0]!;
    const target = getSoundItemById(round.targetSoundId)!;
    const distractorIds = round.optionIds.filter((id) => id !== round.targetSoundId);
    const firstDistractor = getSoundItemById(distractorIds[0]!)!;
    const secondDistractor = getSoundItemById(distractorIds[1]!)!;

    fireEvent.click(screen.getByRole("button", { name: new RegExp(firstDistractor.label, "i") }));
    const banner = screen.getByRole("status");
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    const targetBtn = screen.getByRole("button", { name: new RegExp(target.label, "i") });
    expect(within(targetBtn).queryByText("Hint")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: new RegExp(secondDistractor.label, "i") }));
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");
    expect(within(targetBtn).getByText("Hint")).toBeInTheDocument();
  });
});
