import type { DifficultyLevel } from "@bijak-ppdk/shared";
import type { ActivityEvaluateResult } from "../types";

export type SoundId =
  | "cat"
  | "dog"
  | "bird"
  | "cow"
  | "duck"
  | "frog"
  | "drum"
  | "piano"
  | "guitar"
  | "bell";

export type SoundCategory = "animal" | "instrument";

export interface SoundItemDescriptor {
  readonly id: SoundId;
  readonly label: string;
  readonly category: SoundCategory;
  readonly clue: string;
  readonly imageSrc: string;
  readonly audioSrc: string;
}

export interface SoundMatchingRound {
  readonly id: string;
  readonly prompt: string;
  readonly targetSoundId: SoundId;
  readonly optionIds: readonly SoundId[];
}

export const SOUND_CATALOGUE: readonly SoundItemDescriptor[] = [
  {
    id: "cat",
    label: "Cat",
    category: "animal",
    clue: "soft high meow",
    imageSrc: "/illustrations/sound-cat.svg",
    audioSrc: "/audio/cat.wav",
  },
  {
    id: "dog",
    label: "Dog",
    category: "animal",
    clue: "friendly double bark",
    imageSrc: "/illustrations/sound-dog.svg",
    audioSrc: "/audio/dog.wav",
  },
  {
    id: "bird",
    label: "Bird",
    category: "animal",
    clue: "bright high tweet",
    imageSrc: "/illustrations/sound-bird.svg",
    audioSrc: "/audio/bird.wav",
  },
  {
    id: "cow",
    label: "Cow",
    category: "animal",
    clue: "long low moo",
    imageSrc: "/illustrations/sound-cow.svg",
    audioSrc: "/audio/cow.wav",
  },
  {
    id: "duck",
    label: "Duck",
    category: "animal",
    clue: "two quick quacks",
    imageSrc: "/illustrations/sound-duck.svg",
    audioSrc: "/audio/duck.wav",
  },
  {
    id: "frog",
    label: "Frog",
    category: "animal",
    clue: "bouncy low ribbit",
    imageSrc: "/illustrations/sound-frog.svg",
    audioSrc: "/audio/frog.wav",
  },
  {
    id: "drum",
    label: "Drum",
    category: "instrument",
    clue: "deep rhythmic beat",
    imageSrc: "/illustrations/sound-drum.svg",
    audioSrc: "/audio/drum.wav",
  },
  {
    id: "piano",
    label: "Piano",
    category: "instrument",
    clue: "three stepping keyboard notes",
    imageSrc: "/illustrations/sound-piano.svg",
    audioSrc: "/audio/piano.wav",
  },
  {
    id: "guitar",
    label: "Guitar",
    category: "instrument",
    clue: "warm strummed strings",
    imageSrc: "/illustrations/sound-guitar.svg",
    audioSrc: "/audio/guitar.wav",
  },
  {
    id: "bell",
    label: "Bell",
    category: "instrument",
    clue: "clear ringing chime",
    imageSrc: "/illustrations/sound-bell.svg",
    audioSrc: "/audio/bell.wav",
  },
] as const;

const SOUND_BY_ID: ReadonlyMap<string, SoundItemDescriptor> = new Map(
  SOUND_CATALOGUE.map((item) => [item.id, item]),
);

export function getSoundItemById(id: string): SoundItemDescriptor | undefined {
  return SOUND_BY_ID.get(id);
}

export const SOUND_PRELOAD_ASSETS: readonly string[] = SOUND_CATALOGUE.map((item) => item.audioSrc);

export const SOUND_ROUNDS_BY_DIFFICULTY: Record<DifficultyLevel, readonly SoundMatchingRound[]> = {
  EASY: [
    {
      id: "easy-cat",
      prompt: "Listen to the animal sound. Who makes this sound?",
      targetSoundId: "cat",
      optionIds: ["cat", "cow", "bird"],
    },
    {
      id: "easy-drum",
      prompt: "Listen to the instrument. Which one did you hear?",
      targetSoundId: "drum",
      optionIds: ["drum", "bell", "piano"],
    },
    {
      id: "easy-bird",
      prompt: "Listen closely. Tap the animal singing this tune.",
      targetSoundId: "bird",
      optionIds: ["dog", "bird", "cow"],
    },
  ],
  MEDIUM: [
    {
      id: "medium-dog",
      prompt: "Listen to the animal sound and tap its picture.",
      targetSoundId: "dog",
      optionIds: ["cat", "dog", "duck", "frog"],
    },
    {
      id: "medium-piano",
      prompt: "Which musical instrument plays these notes?",
      targetSoundId: "piano",
      optionIds: ["drum", "piano", "guitar", "bell"],
    },
    {
      id: "medium-duck",
      prompt: "Listen again if you like. Who makes this sound?",
      targetSoundId: "duck",
      optionIds: ["bird", "cow", "duck", "frog"],
    },
  ],
  HARD: [
    {
      id: "hard-guitar",
      prompt: "Compare the musical sounds. Which instrument is strumming?",
      targetSoundId: "guitar",
      optionIds: ["piano", "guitar", "bell", "drum"],
    },
    {
      id: "hard-frog",
      prompt: "Listen to the low pond sound. Which animal matches?",
      targetSoundId: "frog",
      optionIds: ["duck", "dog", "cow", "frog"],
    },
    {
      id: "hard-bell",
      prompt: "Listen to the bright ring. Tap the matching picture.",
      targetSoundId: "bell",
      optionIds: ["bird", "bell", "piano", "guitar"],
    },
  ],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function evaluateSoundRound(roundState: unknown, input: unknown): ActivityEvaluateResult {
  const targetId =
    isRecord(roundState) && typeof roundState.targetSoundId === "string"
      ? roundState.targetSoundId
      : "";
  const selectedId =
    typeof input === "string"
      ? input
      : isRecord(input) && typeof input.selectedSoundId === "string"
        ? input.selectedSoundId
        : "";

  if (targetId.length > 0 && selectedId === targetId) {
    return { correct: true };
  }

  const clue = getSoundItemById(targetId)?.clue ?? "the sound cue";
  const retryCount =
    isRecord(roundState) &&
    typeof roundState.retryCount === "number" &&
    Number.isFinite(roundState.retryCount)
      ? roundState.retryCount
      : undefined;

  if (retryCount === 0) {
    return {
      correct: false,
      hintMessage: `Good try! Tap "Hear It Again" and listen for the ${clue}.`,
    };
  }

  return {
    correct: false,
    hintMessage: `Good try! Look at the green hint and listen for the ${clue}.`,
    ...(targetId.length > 0 ? { highlightOptionId: targetId } : {}),
  };
}
