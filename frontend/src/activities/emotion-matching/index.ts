import type { ActivityPlugin } from "../types";
import { EMOTION_PRELOAD_ASSETS, evaluateEmotionRound } from "./data";
import { EmotionMatchingActivity } from "./EmotionMatchingActivity";

export const emotionMatchingPlugin: ActivityPlugin = {
  slug: "emotion-matching",
  activityType: "EMOTION_MATCHING",
  title: "Face-to-Emotion",
  description: "Match friendly facial expressions to emotion words with voice read-aloud.",
  defaultPoints: 10,
  preloadAssets: [...EMOTION_PRELOAD_ASSETS],
  launch: EmotionMatchingActivity,
  evaluate: evaluateEmotionRound,
};
