import "@testing-library/jest-dom/vitest";
import { DIFFICULTY_LEVELS, type LearningPreferencesDTO } from "@bijak-ppdk/shared";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MoneyShoppingActivity } from "./MoneyShoppingActivity";
import {
  MYR_DENOMINATIONS,
  MONEY_PRELOAD_ASSETS,
  MONEY_ROUNDS_BY_DIFFICULTY,
  evaluateMoneyRound,
  formatMYR,
  sumDenominationsSen,
} from "./data";

const DEFAULT_PREFS: LearningPreferencesDTO = {
  audioInstructions: true,
  textToSpeech: true,
  calmMode: false,
  speechRate: 0.9,
};

describe("money-shopping pure data and integer-sen evaluator", () => {
  it("adds 10 sen + 20 sen using integer sen with zero float drift", () => {
    const totalSen = sumDenominationsSen(["coin_10", "coin_20"]);
    expect(totalSen).toBe(30);
    expect(formatMYR(totalSen)).toBe("RM 0.30");

    const result = evaluateMoneyRound(
      { targetSen: 30, availableDenominationIds: ["coin_10", "coin_20", "coin_50"] },
      { paidDenominationIds: ["coin_10", "coin_20"] },
    );
    expect(result).toEqual({ correct: true });
  });

  it("formats integer sen amounts accurately as MYR strings", () => {
    expect(formatMYR(0)).toBe("RM 0.00");
    expect(formatMYR(10)).toBe("RM 0.10");
    expect(formatMYR(30)).toBe("RM 0.30");
    expect(formatMYR(100)).toBe("RM 1.00");
    expect(formatMYR(150)).toBe("RM 1.50");
    expect(formatMYR(1150)).toBe("RM 11.50");
    expect(formatMYR(1630)).toBe("RM 16.30");
  });

  it("returns gentle guidance and a helpful coin hint when under-paid", () => {
    const result = evaluateMoneyRound(
      { targetSen: 150, availableDenominationIds: ["coin_10", "coin_20", "coin_50", "note_rm1"] },
      { paidDenominationIds: ["note_rm1"] },
    );

    expect(result.correct).toBe(false);
    expect(result.hintMessage).toContain("RM 0.50");
    expect(result.hintMessage?.toLowerCase()).not.toContain("wrong");
    expect(result.highlightOptionId).toBe("coin_50");
  });

  it("returns gentle guidance toward Take One Back when over-paid", () => {
    const result = evaluateMoneyRound(
      { targetSen: 150, availableDenominationIds: ["coin_10", "coin_20", "coin_50", "note_rm1"] },
      { paidDenominationIds: ["note_rm1", "note_rm1"] },
    );

    expect(result.correct).toBe(false);
    expect(result.hintMessage).toContain("Take One Back");
    expect(result.hintMessage?.toLowerCase()).not.toContain("wrong");
    expect(result.highlightOptionId).toBe("take-one-back");
  });

  it("defines valid curated rounds across EASY, MEDIUM, and HARD with matching item totals", () => {
    const validDenomIds = new Set(MYR_DENOMINATIONS.map((denom) => denom.id));
    const preloadSet = new Set(MONEY_PRELOAD_ASSETS);

    for (const level of DIFFICULTY_LEVELS) {
      const rounds = MONEY_ROUNDS_BY_DIFFICULTY[level];
      expect(rounds.length).toBeGreaterThanOrEqual(2);

      for (const round of rounds) {
        const itemsSum = round.items.reduce((acc, item) => acc + item.priceSen, 0);
        expect(round.targetSen).toBe(itemsSum);

        for (const denomId of round.availableDenominationIds) {
          expect(validDenomIds.has(denomId)).toBe(true);
        }

        for (const item of round.items) {
          expect(item.imageSrc.startsWith("/illustrations/money-")).toBe(true);
          expect(preloadSet.has(item.imageSrc)).toBe(true);
        }
      }
    }
  });
});

describe("MoneyShoppingActivity UI", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("completes all 3 EASY rounds with exact MYR payments and reports latency and score", async () => {
    const onInteractionLatency = vi.fn();
    const onComplete = vi.fn();

    render(
      createElement(MoneyShoppingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency,
        onComplete,
      }),
    );

    // Round 1: Red Apple (RM 0.30)
    expect(screen.getByText("Red Apple")).toBeInTheDocument();
    expect(screen.getByTestId("basket-target")).toHaveTextContent("RM 0.30");
    fireEvent.pointerDown(screen.getByRole("button", { name: "Add 10 sen" }));
    fireEvent.click(screen.getByRole("button", { name: "Add 10 sen" }));
    fireEvent.pointerDown(screen.getByRole("button", { name: "Add 20 sen" }));
    fireEvent.click(screen.getByRole("button", { name: "Add 20 sen" }));
    expect(screen.getByTestId("paid-total")).toHaveTextContent("RM 0.30");
    expect(screen.getByRole("status")).toHaveTextContent("Exact match! Well done.");
    fireEvent.click(screen.getByRole("button", { name: /Next Item/i }));

    // Round 2: Bakery Bun (RM 1.50)
    expect(screen.getByText("Bakery Bun")).toBeInTheDocument();
    expect(screen.getByTestId("basket-target")).toHaveTextContent("RM 1.50");
    fireEvent.click(screen.getByRole("button", { name: "Add RM 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Add 50 sen" }));
    expect(screen.getByRole("status")).toHaveTextContent("Exact match! Well done.");
    fireEvent.click(screen.getByRole("button", { name: /Next Item/i }));

    // Round 3: Milk Box (RM 2.00)
    expect(screen.getByText("Milk Box")).toBeInTheDocument();
    expect(screen.getByTestId("basket-target")).toHaveTextContent("RM 2.00");
    fireEvent.click(screen.getByRole("button", { name: "Add RM 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Add RM 1" }));
    expect(screen.getByRole("status")).toHaveTextContent("Exact match! Well done.");
    fireEvent.click(screen.getByRole("button", { name: /Finish & Collect Star/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0]![0]).toMatchObject({
      correct: true,
      isActivityComplete: true,
      score: 100,
      accuracyPct: 100,
      attemptsCount: 3,
    });
    await waitFor(() => {
      expect(onInteractionLatency).toHaveBeenCalled();
    });
  });

  it("shows gentle Take One Back guidance when over-paid and resets on undo", () => {
    render(
      createElement(MoneyShoppingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Add RM 1" }));
    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent(/Take One Back/i);
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");

    fireEvent.click(screen.getByRole("button", { name: /Take One Back/i }));
    expect(screen.getByTestId("paid-total")).toHaveTextContent("RM 0.00");
  });

  it("highlights the suggested coin with a Hint pill when under-paid and checked", () => {
    render(
      createElement(MoneyShoppingActivity, {
        difficulty: "EASY",
        preferences: DEFAULT_PREFS,
        onInteractionLatency: vi.fn(),
        onComplete: vi.fn(),
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Add 10 sen" }));
    fireEvent.click(screen.getByRole("button", { name: /Check Payment/i }));

    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent("Almost there! Add RM 0.20 more");
    expect(banner.textContent?.toLowerCase()).not.toContain("wrong");

    const suggestedButton = screen.getByRole("button", { name: "Add 20 sen" });
    expect(within(suggestedButton).getByText("Hint")).toBeInTheDocument();
  });
});
