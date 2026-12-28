import type { DifficultyLevel } from "@bijak-ppdk/shared";
import type { ActivityEvaluateResult } from "../types";

export interface MoneyDenomination {
  readonly id: string;
  readonly label: string;
  readonly valueSen: number;
  readonly kind: "coin" | "note";
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface ShopItem {
  readonly id: string;
  readonly name: string;
  readonly priceSen: number;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface MoneyShoppingRound {
  readonly id: string;
  readonly prompt: string;
  readonly items: readonly ShopItem[];
  readonly targetSen: number;
  readonly availableDenominationIds: readonly string[];
}

export interface MoneyRoundState {
  readonly targetSen: number;
  readonly availableDenominationIds?: readonly string[];
}

export interface MoneyRoundInput {
  readonly paidDenominationIds?: readonly string[];
  readonly paidSen?: number;
}

// Integer sen values prevent IEEE-754 float drift (e.g., 0.1 + 0.2 !== 0.3).
export const MYR_DENOMINATIONS: readonly MoneyDenomination[] = [
  {
    id: "coin_10",
    label: "10 sen",
    valueSen: 10,
    kind: "coin",
    imageSrc: "/illustrations/money-coin-10sen.svg",
    imageAlt: "Malaysian 10 sen silver coin",
  },
  {
    id: "coin_20",
    label: "20 sen",
    valueSen: 20,
    kind: "coin",
    imageSrc: "/illustrations/money-coin-20sen.svg",
    imageAlt: "Malaysian 20 sen brass coin",
  },
  {
    id: "coin_50",
    label: "50 sen",
    valueSen: 50,
    kind: "coin",
    imageSrc: "/illustrations/money-coin-50sen.svg",
    imageAlt: "Malaysian 50 sen gold coin",
  },
  {
    id: "note_rm1",
    label: "RM 1",
    valueSen: 100,
    kind: "note",
    imageSrc: "/illustrations/money-note-rm1.svg",
    imageAlt: "Malaysian 1 Ringgit sky-blue note",
  },
  {
    id: "note_rm5",
    label: "RM 5",
    valueSen: 500,
    kind: "note",
    imageSrc: "/illustrations/money-note-rm5.svg",
    imageAlt: "Malaysian 5 Ringgit green note",
  },
  {
    id: "note_rm10",
    label: "RM 10",
    valueSen: 1000,
    kind: "note",
    imageSrc: "/illustrations/money-note-rm10.svg",
    imageAlt: "Malaysian 10 Ringgit muted crimson note",
  },
] as const;

const DENOMINATION_BY_ID: ReadonlyMap<string, MoneyDenomination> = new Map(
  MYR_DENOMINATIONS.map((denom) => [denom.id, denom]),
);

export const MONEY_PRELOAD_ASSETS: readonly string[] = [
  "/illustrations/money-coin-10sen.svg",
  "/illustrations/money-coin-20sen.svg",
  "/illustrations/money-coin-50sen.svg",
  "/illustrations/money-note-rm1.svg",
  "/illustrations/money-note-rm5.svg",
  "/illustrations/money-note-rm10.svg",
  "/illustrations/money-item-apple.svg",
  "/illustrations/money-item-bun.svg",
  "/illustrations/money-item-milk.svg",
  "/illustrations/money-item-pencil.svg",
  "/illustrations/money-item-book.svg",
  "/illustrations/money-item-bottle.svg",
] as const;

export const MONEY_ROUNDS_BY_DIFFICULTY: Record<DifficultyLevel, readonly MoneyShoppingRound[]> = {
  EASY: [
    {
      id: "easy-apple",
      prompt: "Pay for the apple using coins.",
      items: [
        {
          id: "apple",
          name: "Red Apple",
          priceSen: 30,
          imageSrc: "/illustrations/money-item-apple.svg",
          imageAlt: "Red apple illustration",
        },
      ],
      targetSen: 30,
      availableDenominationIds: ["coin_10", "coin_20", "coin_50", "note_rm1"],
    },
    {
      id: "easy-bun",
      prompt: "Pay for the bakery bun.",
      items: [
        {
          id: "bun",
          name: "Bakery Bun",
          priceSen: 150,
          imageSrc: "/illustrations/money-item-bun.svg",
          imageAlt: "Golden bakery bun illustration",
        },
      ],
      targetSen: 150,
      availableDenominationIds: ["coin_10", "coin_20", "coin_50", "note_rm1"],
    },
    {
      id: "easy-milk",
      prompt: "Pay for the milk box.",
      items: [
        {
          id: "milk",
          name: "Milk Box",
          priceSen: 200,
          imageSrc: "/illustrations/money-item-milk.svg",
          imageAlt: "Classroom milk box illustration",
        },
      ],
      targetSen: 200,
      availableDenominationIds: ["coin_50", "note_rm1", "note_rm5"],
    },
  ],
  MEDIUM: [
    {
      id: "medium-milk",
      prompt: "Match the price for the milk box.",
      items: [
        {
          id: "milk",
          name: "Milk Box",
          priceSen: 250,
          imageSrc: "/illustrations/money-item-milk.svg",
          imageAlt: "Classroom milk box illustration",
        },
      ],
      targetSen: 250,
      availableDenominationIds: ["coin_10", "coin_20", "coin_50", "note_rm1", "note_rm5"],
    },
    {
      id: "medium-snack-pair",
      prompt: "Pay for the apple and bakery bun together.",
      items: [
        {
          id: "apple",
          name: "Red Apple",
          priceSen: 50,
          imageSrc: "/illustrations/money-item-apple.svg",
          imageAlt: "Red apple illustration",
        },
        {
          id: "bun",
          name: "Bakery Bun",
          priceSen: 120,
          imageSrc: "/illustrations/money-item-bun.svg",
          imageAlt: "Golden bakery bun illustration",
        },
      ],
      targetSen: 170,
      availableDenominationIds: ["coin_10", "coin_20", "coin_50", "note_rm1", "note_rm5"],
    },
    {
      id: "medium-pencil",
      prompt: "Pay for the colour pencil set.",
      items: [
        {
          id: "pencil",
          name: "Pencil Set",
          priceSen: 620,
          imageSrc: "/illustrations/money-item-pencil.svg",
          imageAlt: "Colour pencil box illustration",
        },
      ],
      targetSen: 620,
      availableDenominationIds: ["coin_10", "coin_20", "coin_50", "note_rm1", "note_rm5"],
    },
  ],
  HARD: [
    {
      id: "hard-book",
      prompt: "Pay the exact amount for the storybook.",
      items: [
        {
          id: "book",
          name: "Storybook",
          priceSen: 1150,
          imageSrc: "/illustrations/money-item-book.svg",
          imageAlt: "Blue storybook illustration",
        },
      ],
      targetSen: 1150,
      availableDenominationIds: [
        "coin_10",
        "coin_20",
        "coin_50",
        "note_rm1",
        "note_rm5",
        "note_rm10",
      ],
    },
    {
      id: "hard-lunch-kit",
      prompt: "Pay for the water bottle and bakery bun together.",
      items: [
        {
          id: "bottle",
          name: "Water Bottle",
          priceSen: 1250,
          imageSrc: "/illustrations/money-item-bottle.svg",
          imageAlt: "Classroom water bottle illustration",
        },
        {
          id: "bun",
          name: "Bakery Bun",
          priceSen: 120,
          imageSrc: "/illustrations/money-item-bun.svg",
          imageAlt: "Golden bakery bun illustration",
        },
      ],
      targetSen: 1370,
      availableDenominationIds: [
        "coin_10",
        "coin_20",
        "coin_50",
        "note_rm1",
        "note_rm5",
        "note_rm10",
      ],
    },
    {
      id: "hard-study-pair",
      prompt: "Pay for the pencil set and storybook together.",
      items: [
        {
          id: "pencil",
          name: "Pencil Set",
          priceSen: 580,
          imageSrc: "/illustrations/money-item-pencil.svg",
          imageAlt: "Colour pencil box illustration",
        },
        {
          id: "book",
          name: "Storybook",
          priceSen: 1050,
          imageSrc: "/illustrations/money-item-book.svg",
          imageAlt: "Blue storybook illustration",
        },
      ],
      targetSen: 1630,
      availableDenominationIds: [
        "coin_10",
        "coin_20",
        "coin_50",
        "note_rm1",
        "note_rm5",
        "note_rm10",
      ],
    },
  ],
};

export function formatMYR(sen: number): string {
  const safe = Math.max(0, Math.round(sen));
  const ringgit = Math.floor(safe / 100);
  const remainderSen = String(safe % 100).padStart(2, "0");
  return `RM ${ringgit}.${remainderSen}`;
}

export function sumDenominationsSen(denominationIds: readonly string[]): number {
  let total = 0;
  for (const id of denominationIds) {
    total += DENOMINATION_BY_ID.get(id)?.valueSen ?? 0;
  }
  return total;
}

export function pickHelpfulDenominationId(
  remainingSen: number,
  availableIds: readonly string[],
): string | undefined {
  const candidates = availableIds
    .map((id) => DENOMINATION_BY_ID.get(id))
    .filter((denom): denom is MoneyDenomination => denom !== undefined)
    .sort((a, b) => a.valueSen - b.valueSen);

  if (candidates.length === 0) return undefined;

  let bestFit: MoneyDenomination | undefined;
  for (const denom of candidates) {
    if (denom.valueSen <= remainingSen) {
      bestFit = denom;
    }
  }
  return bestFit?.id ?? candidates[0]?.id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseTargetSen(roundState: unknown): number {
  if (!isRecord(roundState)) return 0;
  const raw = roundState.targetSen;
  return typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
}

function parseAvailableIds(roundState: unknown): readonly string[] {
  if (!isRecord(roundState) || !Array.isArray(roundState.availableDenominationIds)) {
    return MYR_DENOMINATIONS.map((denom) => denom.id);
  }
  return roundState.availableDenominationIds.filter((item): item is string => typeof item === "string");
}

function parsePaidSen(input: unknown): number {
  if (typeof input === "number" && Number.isFinite(input)) {
    return Math.max(0, Math.round(input));
  }
  if (!isRecord(input)) return 0;
  if (Array.isArray(input.paidDenominationIds)) {
    const ids = input.paidDenominationIds.filter((item): item is string => typeof item === "string");
    return sumDenominationsSen(ids);
  }
  if (typeof input.paidSen === "number" && Number.isFinite(input.paidSen)) {
    return Math.max(0, Math.round(input.paidSen));
  }
  return 0;
}

export function evaluateMoneyRound(roundState: unknown, input: unknown): ActivityEvaluateResult {
  const targetSen = parseTargetSen(roundState);
  const paidSen = parsePaidSen(input);

  if (paidSen === targetSen) {
    return { correct: true };
  }

  if (paidSen > targetSen) {
    return {
      correct: false,
      hintMessage: "A little too much. Tap 'Take One Back' to remove the last coin or note.",
      highlightOptionId: "take-one-back",
    };
  }

  const remainingSen = targetSen - paidSen;
  const suggestedId = pickHelpfulDenominationId(remainingSen, parseAvailableIds(roundState));

  return {
    correct: false,
    hintMessage: `Almost there! Add ${formatMYR(remainingSen)} more to match the basket.`,
    ...(suggestedId ? { highlightOptionId: suggestedId } : {}),
  };
}
