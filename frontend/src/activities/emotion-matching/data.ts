import type { DifficultyLevel } from "@bijak-ppdk/shared";
import type { ActivityEvaluateResult } from "../types";

export type EmotionId = "happy" | "sad" | "angry" | "surprised" | "calm" | "scared";

export interface EmotionDescriptor {
  readonly id: EmotionId;
  readonly label: string;
  readonly clue: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface EmotionMatchingRound {
  readonly id: string;
  readonly prompt: string;
  readonly targetEmotionId: EmotionId;
  readonly optionIds: readonly EmotionId[];
}

export interface EmotionRoundState {
  readonly targetEmotionId: EmotionId;
  readonly retryCount?: number;
}

export interface EmotionRoundInput {
  readonly selectedEmotionId: EmotionId | string;
}

export const EMOTION_CATALOGUE: readonly EmotionDescriptor[] = [
  {
    id: "happy",
    label: "Happy",
    clue: "arched smiling eyes and a wide smile",
    imageSrc: "/illustrations/emotion-happy.svg",
    imageAlt: "Storybook face with arched smiling eyes, rosy cheeks, and a wide upward smile",
  },
  {
    id: "sad",
    label: "Sad",
    clue: "outer-sloping brows, a gentle tear, and a downward mouth",
    imageSrc: "/illustrations/emotion-sad.svg",
    imageAlt: "Storybook face with sloping eyebrows, a small teardrop, and a downward mouth",
  },
  {
    id: "angry",
    label: "Angry",
    clue: "V-angled knitted eyebrows and a firm frown",
    imageSrc: "/illustrations/emotion-angry.svg",
    imageAlt: "Storybook face with angled knitted eyebrows and a firm frown",
  },
  {
    id: "surprised",
    label: "Surprised",
    clue: "high raised eyebrows, wide open eyes, and a round O-shaped mouth",
    imageSrc: "/illustrations/emotion-surprised.svg",
    imageAlt: "Storybook face with raised eyebrows, wide open eyes, and a round open mouth",
  },
  {
    id: "calm",
    label: "Calm",
    clue: "peaceful closed eyes and a soft gentle smile",
    imageSrc: "/illustrations/emotion-calm.svg",
    imageAlt: "Storybook face with gently closed eyes, relaxed brows, and a soft smile",
  },
  {
    id: "scared",
    label: "Scared",
    clue: "raised worried brows, wavy mouth, and hands by the cheeks",
    imageSrc: "/illustrations/emotion-scared.svg",
    imageAlt:
      "Storybook face with worried eyebrows, wide eyes, wavy mouth, and hands near the cheeks",
  },
] as const;

const EMOTION_BY_ID: ReadonlyMap<string, EmotionDescriptor> = new Map(
  EMOTION_CATALOGUE.map((item) => [item.id, item]),
);

export function getEmotionById(id: string): EmotionDescriptor | undefined {
  return EMOTION_BY_ID.get(id);
}

export const EMOTION_PRELOAD_ASSETS: readonly string[] = [
  "/illustrations/emotion-happy.svg",
  "/illustrations/emotion-sad.svg",
  "/illustrations/emotion-angry.svg",
  "/illustrations/emotion-surprised.svg",
  "/illustrations/emotion-calm.svg",
  "/illustrations/emotion-scared.svg",
] as const;

export const EMOTION_ROUNDS_BY_DIFFICULTY: Record<DifficultyLevel, readonly EmotionMatchingRound[]> =
  {
    EASY: [
      {
        id: "easy-happy",
        prompt: "How is this friend feeling?",
        targetEmotionId: "happy",
        optionIds: ["happy", "sad", "angry"],
      },
      {
        id: "easy-sad",
        prompt: "Look at the face. Which feeling matches?",
        targetEmotionId: "sad",
        optionIds: ["happy", "sad", "surprised"],
      },
      {
        id: "easy-calm",
        prompt: "Tap the feeling shown on the face.",
        targetEmotionId: "calm",
        optionIds: ["angry", "calm", "surprised"],
      },
    ],
    MEDIUM: [
      {
        id: "medium-angry",
        prompt: "Look at the eyebrows and mouth. Which feeling is this?",
        targetEmotionId: "angry",
        optionIds: ["happy", "angry", "calm", "surprised"],
      },
      {
        id: "medium-surprised",
        prompt: "How is this friend feeling right now?",
        targetEmotionId: "surprised",
        optionIds: ["sad", "surprised", "happy", "calm"],
      },
      {
        id: "medium-scared",
        prompt: "Look at the eyes and hands. Which feeling matches?",
        targetEmotionId: "scared",
        optionIds: ["happy", "scared", "calm", "angry"],
      },
    ],
    HARD: [
      {
        id: "hard-scared",
        prompt: "Look closely at the brows and mouth. Which feeling is this?",
        targetEmotionId: "scared",
        optionIds: ["sad", "scared", "surprised", "angry"],
      },
      {
        id: "hard-calm",
        prompt: "Compare the gentle smile and closed eyes. Which feeling matches?",
        targetEmotionId: "calm",
        optionIds: ["happy", "calm", "sad", "surprised"],
      },
      {
        id: "hard-angry",
        prompt: "Look at the eyes and knitted brows. Which feeling is this?",
        targetEmotionId: "angry",
        optionIds: ["angry", "scared", "sad", "surprised"],
      },
    ],
  };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseTargetId(roundState: unknown): string {
  if (!isRecord(roundState)) return "";
  return typeof roundState.targetEmotionId === "string" ? roundState.targetEmotionId : "";
}

function parseRetryCount(roundState: unknown): number | undefined {
  if (!isRecord(roundState)) return undefined;
  const raw = roundState.retryCount;
  return typeof raw === "number" && Number.isFinite(raw) ? raw : undefined;
}

function parseSelectedId(input: unknown): string {
  if (typeof input === "string") return input;
  if (!isRecord(input)) return "";
  return typeof input.selectedEmotionId === "string" ? input.selectedEmotionId : "";
}

export function evaluateEmotionRound(roundState: unknown, input: unknown): ActivityEvaluateResult {
  const targetId = parseTargetId(roundState);
  const selectedId = parseSelectedId(input);

  if (targetId.length > 0 && selectedId === targetId) {
    return { correct: true };
  }

  const clue = getEmotionById(targetId)?.clue ?? "the eyes and mouth";
  const retryCount = parseRetryCount(roundState);

  if (retryCount === 0) {
    return {
      correct: false,
      hintMessage: `Good try! Look at the face: ${clue}. Try once more.`,
    };
  }

  return {
    correct: false,
    hintMessage: `Good try! Look at the green hint and match the ${clue}.`,
    ...(targetId.length > 0 ? { highlightOptionId: targetId } : {}),
  };
}
