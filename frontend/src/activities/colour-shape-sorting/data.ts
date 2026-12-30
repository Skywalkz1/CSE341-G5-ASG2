import type { DifficultyLevel } from "@bijak-ppdk/shared";
import type { ActivityEvaluateResult } from "../types";

export type SortColourId = "red" | "blue" | "green" | "gold";
export type SortShapeId = "circle" | "square" | "triangle" | "star";

export interface SortColourSpec {
  readonly id: SortColourId;
  readonly label: string;
  readonly fillHex: string;
  readonly borderHex: string;
}

export interface SortShapeSpec {
  readonly id: SortShapeId;
  readonly label: string;
}

export interface SortingBin {
  readonly id: string;
  readonly colourId: SortColourId;
  readonly shapeId: SortShapeId;
  readonly label: string;
}

export interface SortingItem {
  readonly id: string;
  readonly colourId: SortColourId;
  readonly shapeId: SortShapeId;
  readonly label: string;
  readonly targetBinId: string;
}

export interface SortingRound {
  readonly id: string;
  readonly prompt: string;
  readonly item: SortingItem;
  readonly bins: readonly SortingBin[];
}

export interface SortingRoundState {
  readonly targetBinId: string;
  readonly targetLabel?: string;
  readonly retryCount?: number;
}

export interface SortingRoundInput {
  readonly selectedBinId: string;
}

// Muted Warm Classroom Storybook fills (Red-Object Guard avoids danger alert red).
export const SORT_COLOURS: Record<SortColourId, SortColourSpec> = {
  red: { id: "red", label: "Red", fillHex: "#C44D4D", borderHex: "#6E2828" },
  blue: { id: "blue", label: "Blue", fillHex: "#2E6F95", borderHex: "#173D54" },
  green: { id: "green", label: "Green", fillHex: "#3D7A5E", borderHex: "#1E4534" },
  gold: { id: "gold", label: "Gold", fillHex: "#C47A1E", borderHex: "#693F0A" },
};

export const SORT_SHAPES: Record<SortShapeId, SortShapeSpec> = {
  circle: { id: "circle", label: "Circle" },
  square: { id: "square", label: "Square" },
  triangle: { id: "triangle", label: "Triangle" },
  star: { id: "star", label: "Star" },
};

function makeBin(colourId: SortColourId, shapeId: SortShapeId): SortingBin {
  return {
    id: `${colourId}-${shapeId}`,
    colourId,
    shapeId,
    label: `${SORT_COLOURS[colourId].label} ${SORT_SHAPES[shapeId].label}`,
  };
}

function makeItem(id: string, colourId: SortColourId, shapeId: SortShapeId): SortingItem {
  const targetBinId = `${colourId}-${shapeId}`;
  return {
    id,
    colourId,
    shapeId,
    label: `${SORT_COLOURS[colourId].label} ${SORT_SHAPES[shapeId].label}`,
    targetBinId,
  };
}

export const SORTING_ROUNDS_BY_DIFFICULTY: Record<DifficultyLevel, readonly SortingRound[]> = {
  EASY: [
    {
      id: "easy-red-circle",
      prompt: "Tap the matching bin for this shape.",
      item: makeItem("item-easy-red-circle", "red", "circle"),
      bins: [makeBin("red", "circle"), makeBin("blue", "square")],
    },
    {
      id: "easy-green-triangle",
      prompt: "Where does this shape belong?",
      item: makeItem("item-easy-green-triangle", "green", "triangle"),
      bins: [makeBin("gold", "star"), makeBin("green", "triangle")],
    },
    {
      id: "easy-blue-square",
      prompt: "Sort this shape into its matching bin.",
      item: makeItem("item-easy-blue-square", "blue", "square"),
      bins: [makeBin("blue", "square"), makeBin("red", "circle")],
    },
  ],
  MEDIUM: [
    {
      id: "medium-gold-star",
      prompt: "Find the bin with the same colour and shape.",
      item: makeItem("item-medium-gold-star", "gold", "star"),
      bins: [makeBin("red", "circle"), makeBin("gold", "star"), makeBin("blue", "square")],
    },
    {
      id: "medium-green-triangle",
      prompt: "Tap the bin that matches this item.",
      item: makeItem("item-medium-green-triangle", "green", "triangle"),
      bins: [makeBin("blue", "square"), makeBin("red", "circle"), makeBin("green", "triangle")],
    },
    {
      id: "medium-red-circle",
      prompt: "Sort this shape into the matching bin.",
      item: makeItem("item-medium-red-circle", "red", "circle"),
      bins: [makeBin("green", "triangle"), makeBin("gold", "star"), makeBin("red", "circle")],
    },
  ],
  HARD: [
    {
      id: "hard-red-square",
      prompt: "Check both the colour and the shape before tapping.",
      item: makeItem("item-hard-red-square", "red", "square"),
      bins: [makeBin("red", "circle"), makeBin("red", "square"), makeBin("blue", "square")],
    },
    {
      id: "hard-blue-star",
      prompt: "Look carefully at colour and shape to pick the right bin.",
      item: makeItem("item-hard-blue-star", "blue", "star"),
      bins: [makeBin("gold", "star"), makeBin("blue", "circle"), makeBin("blue", "star")],
    },
    {
      id: "hard-green-circle",
      prompt: "Match both the colour and the shape to sort this piece.",
      item: makeItem("item-hard-green-circle", "green", "circle"),
      bins: [makeBin("green", "triangle"), makeBin("red", "circle"), makeBin("green", "circle")],
    },
  ],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseTargetBinId(roundState: unknown): string {
  if (!isRecord(roundState)) return "";
  return typeof roundState.targetBinId === "string" ? roundState.targetBinId : "";
}

function parseTargetLabel(roundState: unknown, fallbackId: string): string {
  if (isRecord(roundState) && typeof roundState.targetLabel === "string") {
    return roundState.targetLabel;
  }
  return fallbackId
    .split("-")
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function parseRetryCount(roundState: unknown): number | undefined {
  if (!isRecord(roundState)) return undefined;
  const raw = roundState.retryCount;
  return typeof raw === "number" && Number.isFinite(raw) ? raw : undefined;
}

function parseSelectedBinId(input: unknown): string {
  if (typeof input === "string") return input;
  if (!isRecord(input)) return "";
  return typeof input.selectedBinId === "string" ? input.selectedBinId : "";
}

export function evaluateSortingRound(roundState: unknown, input: unknown): ActivityEvaluateResult {
  const targetBinId = parseTargetBinId(roundState);
  const selectedBinId = parseSelectedBinId(input);

  if (targetBinId.length > 0 && selectedBinId === targetBinId) {
    return { correct: true };
  }

  const readableLabel = parseTargetLabel(roundState, targetBinId) || "matching";
  const retryCount = parseRetryCount(roundState);

  if (retryCount === 0) {
    return {
      correct: false,
      hintMessage: `Good try! Look at both the colour and the shape, then find the ${readableLabel} bin.`,
    };
  }

  return {
    correct: false,
    hintMessage: `Good try! Look at the green hint and tap the ${readableLabel} bin.`,
    ...(targetBinId.length > 0 ? { highlightOptionId: targetBinId } : {}),
  };
}
