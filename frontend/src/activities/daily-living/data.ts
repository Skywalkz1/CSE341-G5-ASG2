import type { DifficultyLevel } from "@bijak-ppdk/shared";
import type { ActivityEvaluateResult } from "../types";

export type RoutineStepId =
  | "hands-wet"
  | "hands-soap"
  | "hands-rinse"
  | "hands-dry"
  | "teeth-paste"
  | "teeth-brush"
  | "teeth-rinse"
  | "teeth-smile"
  | "bag-books"
  | "bag-pencil"
  | "bag-bottle"
  | "bag-zip";

export interface RoutineStepDescriptor {
  readonly id: RoutineStepId;
  readonly label: string;
  readonly clue: string;
  readonly imageSrc: string;
}

export interface DailyLivingRound {
  readonly id: string;
  readonly routineTitle: string;
  readonly prompt: string;
  readonly orderedStepIds: readonly RoutineStepId[];
  readonly cardOrderIds: readonly RoutineStepId[];
}

export const ROUTINE_STEPS_CATALOGUE: readonly RoutineStepDescriptor[] = [
  {
    id: "hands-wet",
    label: "Wet Hands",
    clue: "turn on the tap to get your hands wet first",
    imageSrc: "/illustrations/routine-hands-wet.svg",
  },
  {
    id: "hands-soap",
    label: "Rub Soap",
    clue: "rub soap bubbles across your hands",
    imageSrc: "/illustrations/routine-hands-soap.svg",
  },
  {
    id: "hands-rinse",
    label: "Rinse Bubbles",
    clue: "wash away the soap bubbles under clean water",
    imageSrc: "/illustrations/routine-hands-rinse.svg",
  },
  {
    id: "hands-dry",
    label: "Dry Towel",
    clue: "dry your clean hands with a soft towel",
    imageSrc: "/illustrations/routine-hands-dry.svg",
  },
  {
    id: "teeth-paste",
    label: "Add Toothpaste",
    clue: "squeeze a small pea of toothpaste onto the brush",
    imageSrc: "/illustrations/routine-teeth-paste.svg",
  },
  {
    id: "teeth-brush",
    label: "Brush Teeth",
    clue: "gently brush your teeth in small circles",
    imageSrc: "/illustrations/routine-teeth-brush.svg",
  },
  {
    id: "teeth-rinse",
    label: "Rinse Mouth",
    clue: "sip water from the cup to rinse your mouth",
    imageSrc: "/illustrations/routine-teeth-rinse.svg",
  },
  {
    id: "teeth-smile",
    label: "Clean Smile",
    clue: "check your sparkling clean smile",
    imageSrc: "/illustrations/routine-teeth-smile.svg",
  },
  {
    id: "bag-books",
    label: "Pack Books",
    clue: "place your books neatly inside the open bag",
    imageSrc: "/illustrations/routine-bag-books.svg",
  },
  {
    id: "bag-pencil",
    label: "Add Pencil Case",
    clue: "put your pencil case in next to your books",
    imageSrc: "/illustrations/routine-bag-pencil.svg",
  },
  {
    id: "bag-bottle",
    label: "Pack Water Bottle",
    clue: "tuck your water bottle upright into the bag",
    imageSrc: "/illustrations/routine-bag-bottle.svg",
  },
  {
    id: "bag-zip",
    label: "Zip School Bag",
    clue: "zip the school bag closed so nothing falls out",
    imageSrc: "/illustrations/routine-bag-zip.svg",
  },
] as const;

const STEP_BY_ID: ReadonlyMap<string, RoutineStepDescriptor> = new Map(
  ROUTINE_STEPS_CATALOGUE.map((step) => [step.id, step]),
);

export function getRoutineStepById(id: string): RoutineStepDescriptor | undefined {
  return STEP_BY_ID.get(id);
}

export const DAILY_LIVING_PRELOAD_ASSETS: readonly string[] = ROUTINE_STEPS_CATALOGUE.map(
  (step) => step.imageSrc,
);

export const DAILY_LIVING_ROUNDS_BY_DIFFICULTY: Record<
  DifficultyLevel,
  readonly DailyLivingRound[]
> = {
  EASY: [
    {
      id: "easy-hands",
      routineTitle: "Washing Hands",
      prompt: "Tap the 3 hand-washing steps in order from first to last.",
      orderedStepIds: ["hands-wet", "hands-soap", "hands-dry"],
      cardOrderIds: ["hands-soap", "hands-wet", "hands-dry"],
    },
    {
      id: "easy-teeth",
      routineTitle: "Brushing Teeth",
      prompt: "Tap the 3 tooth-brushing steps in the right order.",
      orderedStepIds: ["teeth-paste", "teeth-brush", "teeth-rinse"],
      cardOrderIds: ["teeth-brush", "teeth-rinse", "teeth-paste"],
    },
    {
      id: "easy-bag",
      routineTitle: "Packing School Bag",
      prompt: "Help pack for school! Tap the 3 steps in order.",
      orderedStepIds: ["bag-books", "bag-pencil", "bag-zip"],
      cardOrderIds: ["bag-zip", "bag-books", "bag-pencil"],
    },
  ],
  MEDIUM: [
    {
      id: "medium-hands",
      routineTitle: "Washing Hands",
      prompt: "Put all 4 hand-washing steps in order.",
      orderedStepIds: ["hands-wet", "hands-soap", "hands-rinse", "hands-dry"],
      cardOrderIds: ["hands-soap", "hands-dry", "hands-wet", "hands-rinse"],
    },
    {
      id: "medium-teeth",
      routineTitle: "Brushing Teeth",
      prompt: "Tap all 4 morning tooth-brushing steps in order.",
      orderedStepIds: ["teeth-paste", "teeth-brush", "teeth-rinse", "teeth-smile"],
      cardOrderIds: ["teeth-rinse", "teeth-paste", "teeth-smile", "teeth-brush"],
    },
    {
      id: "medium-bag",
      routineTitle: "Packing School Bag",
      prompt: "Pack everything neatly! Tap all 4 steps in order.",
      orderedStepIds: ["bag-books", "bag-pencil", "bag-bottle", "bag-zip"],
      cardOrderIds: ["bag-bottle", "bag-books", "bag-zip", "bag-pencil"],
    },
  ],
  HARD: [
    {
      id: "hard-teeth",
      routineTitle: "Brushing Teeth",
      prompt: "Think carefully from start to finish. Tap all 4 brushing steps in order.",
      orderedStepIds: ["teeth-paste", "teeth-brush", "teeth-rinse", "teeth-smile"],
      cardOrderIds: ["teeth-smile", "teeth-rinse", "teeth-brush", "teeth-paste"],
    },
    {
      id: "hard-bag",
      routineTitle: "Packing School Bag",
      prompt: "Get ready for class! Place all 4 school-bag steps in order.",
      orderedStepIds: ["bag-books", "bag-pencil", "bag-bottle", "bag-zip"],
      cardOrderIds: ["bag-zip", "bag-pencil", "bag-bottle", "bag-books"],
    },
    {
      id: "hard-hands",
      routineTitle: "Washing Hands",
      prompt: "Complete the full 4-step clean-hands routine in order.",
      orderedStepIds: ["hands-wet", "hands-soap", "hands-rinse", "hands-dry"],
      cardOrderIds: ["hands-dry", "hands-rinse", "hands-soap", "hands-wet"],
    },
  ],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function evaluateDailyLivingStep(
  roundState: unknown,
  input: unknown,
): ActivityEvaluateResult {
  const expectedId =
    isRecord(roundState) && typeof roundState.expectedStepId === "string"
      ? roundState.expectedStepId
      : "";
  const selectedId =
    typeof input === "string"
      ? input
      : isRecord(input) && typeof input.selectedStepId === "string"
        ? input.selectedStepId
        : "";

  if (expectedId.length > 0 && selectedId === expectedId) {
    return { correct: true };
  }

  const clue = getRoutineStepById(expectedId)?.clue ?? "the next step in the routine";
  const retryCount =
    isRecord(roundState) &&
    typeof roundState.retryCount === "number" &&
    Number.isFinite(roundState.retryCount)
      ? roundState.retryCount
      : undefined;

  if (retryCount === 0) {
    return {
      correct: false,
      hintMessage: `Good try! Think about what comes next: ${clue}.`,
    };
  }

  return {
    correct: false,
    hintMessage: `Good try! Look at the green hint to ${clue}.`,
    ...(expectedId.length > 0 ? { highlightOptionId: expectedId } : {}),
  };
}
