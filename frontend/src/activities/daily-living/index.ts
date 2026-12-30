import type { ActivityPlugin } from "../types";
import { DailyLivingActivity } from "./DailyLivingActivity";
import { DAILY_LIVING_PRELOAD_ASSETS, evaluateDailyLivingStep } from "./data";

export const dailyLivingPlugin: ActivityPlugin = {
  slug: "daily-living",
  activityType: "DAILY_LIVING",
  title: "Daily Living Routines",
  description: "Put everyday steps like brushing teeth and washing hands in order.",
  defaultPoints: 10,
  preloadAssets: [...DAILY_LIVING_PRELOAD_ASSETS],
  launch: DailyLivingActivity,
  evaluate: evaluateDailyLivingStep,
};
