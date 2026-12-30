import { describe, expect, it } from "vitest";
import { colourShapeSortingPlugin } from "./colour-shape-sorting";
import { emotionMatchingPlugin } from "./emotion-matching";
import { moneyShoppingPlugin } from "./money-shopping";
import { activityRegistry, getActivityPlugin, listActivityPlugins } from "./registry";
import { soundMatchingPlugin } from "./sound-matching";
import type { ActivityPlugin } from "./types";

const StubActivityView: ActivityPlugin["launch"] = () => null;

describe("ActivityPlugin registry", () => {
  it("registers sound-matching, money-shopping, and emotion-matching as active plugins", () => {
    expect(activityRegistry["sound-matching"]).toBe(soundMatchingPlugin);
    expect(activityRegistry["money-shopping"]).toBe(moneyShoppingPlugin);
    expect(activityRegistry["emotion-matching"]).toBe(emotionMatchingPlugin);
    expect(getActivityPlugin("sound-matching")).toBe(soundMatchingPlugin);
  it("registers money-shopping, emotion-matching, and colour-shape-sorting as active plugins", () => {
    expect(activityRegistry["money-shopping"]).toBe(moneyShoppingPlugin);
    expect(activityRegistry["emotion-matching"]).toBe(emotionMatchingPlugin);
    expect(activityRegistry["colour-shape-sorting"]).toBe(colourShapeSortingPlugin);
    expect(getActivityPlugin("money-shopping")).toBe(moneyShoppingPlugin);
    expect(getActivityPlugin("emotion-matching")).toBe(emotionMatchingPlugin);
    expect(getActivityPlugin("colour-shape-sorting")).toBe(colourShapeSortingPlugin);
    expect(listActivityPlugins().map((plugin) => plugin.slug)).toEqual([
      "sound-matching",
      "money-shopping",
      "emotion-matching",
      "colour-shape-sorting",
    ]);
  });

  it("returns undefined for unregistered slugs", () => {
    expect(getActivityPlugin("unregistered-plugin")).toBeUndefined();
  });

  it("supports objects implementing the locked ActivityPlugin interface", () => {
    const mockPlugin: ActivityPlugin = {
      slug: "sound-matching",
      activityType: "SOUND_MATCHING",
      title: "Sound Matching",
      description: "Match animal and instrument sounds.",
      defaultPoints: 10,
      preloadAssets: [],
      launch: StubActivityView,
      evaluate: (_roundState, input) => {
        if (input === "cat") {
          return { correct: true };
        }
        return {
          correct: false,
          hintMessage: "Good try! Let's listen and try again.",
          highlightOptionId: "cat",
        };
      },
    };

    expect(mockPlugin.evaluate({}, "cat")).toEqual({ correct: true });
    expect(mockPlugin.evaluate({}, "dog")).toEqual({
      correct: false,
      hintMessage: "Good try! Let's listen and try again.",
      highlightOptionId: "cat",
    });
  });
});
