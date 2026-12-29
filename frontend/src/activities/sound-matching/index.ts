import type { ActivityPlugin } from "../types";
import { SOUND_PRELOAD_ASSETS, evaluateSoundRound } from "./data";
import { SoundMatchingActivity } from "./SoundMatchingActivity";

export const soundMatchingPlugin: ActivityPlugin = {
  slug: "sound-matching",
  activityType: "SOUND_MATCHING",
  title: "Sound Matching",
  description: "Listen to friendly animal and musical sounds and tap the picture.",
  defaultPoints: 10,
  preloadAssets: [...SOUND_PRELOAD_ASSETS],
  launch: SoundMatchingActivity,
  evaluate: evaluateSoundRound,
};
