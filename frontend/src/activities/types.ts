import type { ActivityType, DifficultyLevel, LearningPreferencesDTO } from "@bijak-ppdk/shared";
import type { FC } from "react";

export interface ActivityEvaluateResult {
  correct: boolean;
  hintMessage?: string;
  highlightOptionId?: string;
}

export interface ActivityAttemptResult {
  correct: boolean;
  hintMessage?: string;
  highlightOptionId?: string;
  isActivityComplete: boolean;
  score: number;
  accuracyPct: number;
  attemptsCount: number;
  durationMs: number;
  feedbackLatencyP95Ms: number;
}

export interface ActivityPluginProps {
  difficulty: DifficultyLevel;
  preferences: LearningPreferencesDTO;
  onInteractionLatency: (latencyMs: number) => void;
  onComplete: (result: ActivityAttemptResult) => void;
}

export interface ActivityPlugin {
  readonly slug: string;
  readonly activityType: ActivityType;
  readonly title: string;
  readonly description: string;
  readonly defaultPoints: number;
  readonly preloadAssets: string[];
  launch: FC<ActivityPluginProps>;
  evaluate: (roundState: unknown, input: unknown) => ActivityEvaluateResult;
}
