import { ArrowRight, CheckCircle2, RotateCcw, ShoppingBasket } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createLatencyProbe } from "../../lib/latencyProbe";
import { audioEngine } from "../../ui_components/AudioEngine";
import { Button } from "../../ui_components/Button";
import {
  GentleFeedbackBanner,
  type GentleFeedbackState,
} from "../../ui_components/GentleFeedbackBanner";
import { HearItAgainButton } from "../../ui_components/HearItAgainButton";
import type { ActivityPluginProps } from "../types";
import {
  MONEY_ROUNDS_BY_DIFFICULTY,
  MYR_DENOMINATIONS,
  evaluateMoneyRound,
  formatMYR,
  sumDenominationsSen,
  type MoneyDenomination,
} from "./data";

const DENOMINATION_LOOKUP: ReadonlyMap<string, MoneyDenomination> = new Map(
  MYR_DENOMINATIONS.map((denom) => [denom.id, denom]),
);

const DEFAULT_IDLE_MESSAGE = "Tap coins and notes to match the basket total.";

export function MoneyShoppingActivity({
  difficulty,
  preferences,
  onInteractionLatency,
  onComplete,
}: ActivityPluginProps) {
  const rounds = MONEY_ROUNDS_BY_DIFFICULTY[difficulty];
  const [roundIndex, setRoundIndex] = useState(0);
  const [paidIds, setPaidIds] = useState<string[]>([]);
  const [isRoundSolved, setIsRoundSolved] = useState(false);
  const [feedbackState, setFeedbackState] = useState<GentleFeedbackState>("idle");
  const [feedbackMessage, setFeedbackMessage] = useState(DEFAULT_IDLE_MESSAGE);
  const [highlightOptionId, setHighlightOptionId] = useState<string | undefined>(undefined);
  const [isReadingPrompt, setIsReadingPrompt] = useState(false);

  const attemptsCountRef = useRef(0);
  const startedAtRef = useRef(Date.now());
  const latencyProbeRef = useRef(createLatencyProbe());
  const pointerStartRef = useRef<number | null>(null);

  useEffect(() => {
    setRoundIndex(0);
    setPaidIds([]);
    setIsRoundSolved(false);
    setFeedbackState("idle");
    setFeedbackMessage(DEFAULT_IDLE_MESSAGE);
    setHighlightOptionId(undefined);
    attemptsCountRef.current = 0;
    startedAtRef.current = Date.now();
    latencyProbeRef.current.reset();
    pointerStartRef.current = null;
  }, [difficulty]);

  const round = rounds[roundIndex] ?? rounds[0]!;
  const paidSen = sumDenominationsSen(paidIds);
  const availableDenominations = round.availableDenominationIds
    .map((id) => DENOMINATION_LOOKUP.get(id))
    .filter((denom): denom is MoneyDenomination => denom !== undefined);
  const isLastRound = roundIndex + 1 >= rounds.length;

  const capturePointerStart = () => {
    pointerStartRef.current = latencyProbeRef.current.markPointerDown();
  };

  const recordLatency = () => {
    const startMs = pointerStartRef.current ?? latencyProbeRef.current.markPointerDown();
    pointerStartRef.current = null;
    void latencyProbeRef.current.measureFeedback(startMs).then(onInteractionLatency);
  };

  const handleAddDenomination = (denomId: string) => {
    if (isRoundSolved) return;

    const nextPaidIds = [...paidIds, denomId];
    const nextPaidSen = sumDenominationsSen(nextPaidIds);
    setPaidIds(nextPaidIds);

    const evaluation = evaluateMoneyRound(
      {
        targetSen: round.targetSen,
        availableDenominationIds: round.availableDenominationIds,
      },
      { paidDenominationIds: nextPaidIds },
    );

    if (evaluation.correct) {
      attemptsCountRef.current += 1;
      setIsRoundSolved(true);
      setFeedbackState("correct");
      setFeedbackMessage("Exact match! Well done.");
      setHighlightOptionId(undefined);
      audioEngine.playCelebrationChime(preferences);
    } else if (nextPaidSen > round.targetSen) {
      attemptsCountRef.current += 1;
      setFeedbackState("retry");
      setFeedbackMessage(
        evaluation.hintMessage ??
          "A little too much. Tap 'Take One Back' to remove the last coin or note.",
      );
      setHighlightOptionId("take-one-back");
    } else {
      setFeedbackState("idle");
      setFeedbackMessage(
        `You have ${formatMYR(nextPaidSen)}. Keep adding coins or notes, or tap Check Payment.`,
      );
      setHighlightOptionId(undefined);
    }

    recordLatency();
  };

  const handleTakeOneBack = () => {
    if (paidIds.length === 0 || isRoundSolved) return;

    const nextPaidIds = paidIds.slice(0, -1);
    const nextPaidSen = sumDenominationsSen(nextPaidIds);
    setPaidIds(nextPaidIds);

    if (nextPaidIds.length === 0) {
      setFeedbackState("idle");
      setFeedbackMessage(DEFAULT_IDLE_MESSAGE);
      setHighlightOptionId(undefined);
      recordLatency();
      return;
    }

    const evaluation = evaluateMoneyRound(
      {
        targetSen: round.targetSen,
        availableDenominationIds: round.availableDenominationIds,
      },
      { paidDenominationIds: nextPaidIds },
    );

    if (evaluation.correct) {
      attemptsCountRef.current += 1;
      setIsRoundSolved(true);
      setFeedbackState("correct");
      setFeedbackMessage("Exact match! Well done.");
      setHighlightOptionId(undefined);
      audioEngine.playCelebrationChime(preferences);
    } else if (nextPaidSen > round.targetSen) {
      setFeedbackState("retry");
      setFeedbackMessage(
        evaluation.hintMessage ??
          "A little too much. Tap 'Take One Back' to remove the last coin or note.",
      );
      setHighlightOptionId("take-one-back");
    } else {
      setFeedbackState("idle");
      setFeedbackMessage(
        `You have ${formatMYR(nextPaidSen)}. Keep adding coins or notes, or tap Check Payment.`,
      );
      setHighlightOptionId(undefined);
    }

    recordLatency();
  };

  const handleCheckPayment = () => {
    if (isRoundSolved) return;

    attemptsCountRef.current += 1;
    const evaluation = evaluateMoneyRound(
      {
        targetSen: round.targetSen,
        availableDenominationIds: round.availableDenominationIds,
      },
      { paidDenominationIds: paidIds },
    );

    if (evaluation.correct) {
      setIsRoundSolved(true);
      setFeedbackState("correct");
      setFeedbackMessage("Exact match! Well done.");
      setHighlightOptionId(undefined);
      audioEngine.playCelebrationChime(preferences);
    } else {
      setFeedbackState("hint");
      setFeedbackMessage(
        evaluation.hintMessage ?? "Keep trying. Match the basket total with coins and notes.",
      );
      setHighlightOptionId(evaluation.highlightOptionId);
    }

    recordLatency();
  };

  const handleAdvanceRound = () => {
    if (!isLastRound) {
      setRoundIndex((prev) => prev + 1);
      setPaidIds([]);
      setIsRoundSolved(false);
      setFeedbackState("idle");
      setFeedbackMessage(DEFAULT_IDLE_MESSAGE);
      setHighlightOptionId(undefined);
      return;
    }

    const totalRounds = rounds.length;
    const totalAttempts = Math.max(totalRounds, attemptsCountRef.current);
    const accuracyPct = Math.round((totalRounds / totalAttempts) * 1000) / 10;
    const score = Math.round(accuracyPct);
    const durationMs = Math.max(1, Date.now() - startedAtRef.current);

    onComplete({
      correct: true,
      isActivityComplete: true,
      score,
      accuracyPct,
      attemptsCount: totalAttempts,
      durationMs,
      feedbackLatencyP95Ms: latencyProbeRef.current.getP95Ms(),
    });
  };

  const handleReadPrompt = async () => {
    setIsReadingPrompt(true);
    try {
      await audioEngine.speak(
        `${round.prompt} The basket total is ${formatMYR(round.targetSen)}.`,
        preferences,
      );
    } finally {
      setIsReadingPrompt(false);
    }
  };

  const isTakeBackHinted = highlightOptionId === "take-one-back";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-[var(--color-rail)] p-5 text-[var(--color-rail-ink)] shadow-[var(--shadow-card)] sm:p-6">
        <div className="space-y-2">
          <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-rail-surface)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-rail-ink)] tabular-nums">
            Round {roundIndex + 1} of {rounds.length}
          </span>
          <h2 className="font-child text-[1.375rem] font-semibold leading-[1.3] text-[var(--color-rail-ink)]">
            {round.prompt}
          </h2>
        </div>

        <HearItAgainButton
          isPlaying={isReadingPrompt}
          onPlay={handleReadPrompt}
          disabled={!preferences.textToSpeech}
        />
      </div>

      <GentleFeedbackBanner state={feedbackState} message={feedbackMessage} />

      <section
        aria-label="Shopping basket and payment counter"
        className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-5">
          {round.items.map((item) => (
            <div key={item.id} className="flex items-center gap-4">
              <img
                src={item.imageSrc}
                alt={item.imageAlt}
                width={92}
                height={92}
                className="h-[92px] w-[92px] shrink-0 rounded-[var(--radius-button)]"
              />
              <div>
                <p className="font-child text-[1.125rem] font-semibold text-[var(--color-ink)]">
                  {item.name}
                </p>
                <p className="mt-0.5 font-child text-base font-semibold text-[var(--color-amber-text)] tabular-nums">
                  {formatMYR(item.priceSen)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t-2 border-[var(--color-border-decorative)] pt-5 sm:grid-cols-2">
          <div className="rounded-[var(--radius-input)] bg-[var(--color-amber-soft)] px-4 py-3">
            <p className="flex items-center gap-2 font-child text-sm font-semibold text-[var(--color-amber-text)]">
              <ShoppingBasket size={18} strokeWidth={2.25} aria-hidden="true" />
              Basket Target
            </p>
            <p
              data-testid="basket-target"
              className="mt-1 font-display text-[1.75rem] font-extrabold leading-[1.2] text-[var(--color-ink)] tabular-nums"
            >
              {formatMYR(round.targetSen)}
            </p>
          </div>

          <div
            className={[
              "rounded-[var(--radius-input)] px-4 py-3",
              isRoundSolved ? "bg-[var(--color-sage-soft)]" : "bg-[var(--color-surface-muted)]",
            ].join(" ")}
          >
            <p
              className={[
                "font-child text-sm font-semibold",
                isRoundSolved ? "text-[var(--color-sage-text)]" : "text-[var(--color-ink-muted)]",
              ].join(" ")}
            >
              You Paid
            </p>
            <p
              data-testid="paid-total"
              className="mt-1 font-display text-[1.75rem] font-extrabold leading-[1.2] text-[var(--color-ink)] tabular-nums"
            >
              {formatMYR(paidSen)}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="font-child text-sm font-semibold text-[var(--color-ink-muted)]">
            Selected:
          </span>
          {paidIds.length === 0 ? (
            <span className="font-child text-sm text-[var(--color-ink-muted)]">
              No coins or notes added yet.
            </span>
          ) : (
            paidIds.map((id, idx) => {
              const denom = DENOMINATION_LOOKUP.get(id);
              return (
                <span
                  key={`${id}-${idx}`}
                  className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-border-interactive)] bg-[var(--color-canvas)] px-3 py-1 font-child text-xs font-semibold text-[var(--color-ink)] tabular-nums"
                >
                  {denom?.label ?? id}
                </span>
              );
            })
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative">
          <Button
            variant="secondary"
            size="child"
            disabled={paidIds.length === 0 || isRoundSolved}
            onPointerDown={capturePointerStart}
            onClick={handleTakeOneBack}
            className={[
              "cursor-pointer",
              isTakeBackHinted
                ? "!border-[3px] !border-[var(--color-sage)] !bg-[var(--color-sage-soft)] !text-[var(--color-sage-text)]"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <RotateCcw size={22} strokeWidth={2.25} aria-hidden="true" />
            Take One Back
          </Button>
          {isTakeBackHinted ? (
            <span className="pointer-events-none absolute -right-2 -top-3 inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-sage-soft)] px-2.5 py-0.5 font-child text-xs font-semibold text-[var(--color-sage-text)]">
              Hint
            </span>
          ) : null}
        </div>

        {isRoundSolved ? (
          <Button
            variant="sage"
            size="child"
            onClick={handleAdvanceRound}
            className="cursor-pointer"
          >
            {isLastRound ? "Finish & Collect Star" : "Next Item"}
            <ArrowRight size={22} strokeWidth={2.25} aria-hidden="true" />
          </Button>
        ) : (
          <Button
            variant="primary"
            size="child"
            disabled={paidIds.length === 0}
            onPointerDown={capturePointerStart}
            onClick={handleCheckPayment}
            className="cursor-pointer"
          >
            <CheckCircle2 size={22} strokeWidth={2.25} aria-hidden="true" />
            Check Payment
          </Button>
        )}
      </div>

      <section aria-label="Malaysian Ringgit coins and notes" className="space-y-3">
        <h3 className="font-child text-[1.125rem] font-semibold text-[var(--color-ink)]">
          Tap Coins and Notes
        </h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {availableDenominations.map((denom) => {
            const isHinted = highlightOptionId === denom.id;
            const imgWidth = denom.kind === "coin" ? 72 : 124;
            const imgHeight = denom.kind === "coin" ? 72 : 68;

            return (
              <button
                key={denom.id}
                type="button"
                disabled={isRoundSolved}
                aria-label={`Add ${denom.label}`}
                data-touch-tier="option"
                onPointerDown={capturePointerStart}
                onClick={() => handleAddDenomination(denom.id)}
                className={[
                  "child-interactive relative flex min-h-[112px] min-w-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] p-4 shadow-[var(--shadow-card)] transition-colors",
                  "active:translate-y-[2px] active:shadow-none",
                  "[[data-calm-mode='true']_&]:active:translate-y-0 [[data-calm-mode='true']_&]:active:border-[3px] [[data-calm-mode='true']_&]:active:border-[var(--color-border-strong)]",
                  "disabled:cursor-not-allowed disabled:border-[var(--color-border-decorative)] disabled:bg-[var(--color-disabled-bg)] disabled:text-[var(--color-disabled-text)] disabled:shadow-none disabled:active:translate-y-0",
                  isHinted
                    ? "border-[3px] border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                    : "border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-warm)]",
                ].join(" ")}
              >
                {isHinted ? (
                  <span className="absolute right-3 top-3 inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-surface)] px-2.5 py-0.5 font-child text-xs font-semibold text-[var(--color-sage-text)]">
                    Hint
                  </span>
                ) : null}
                <img
                  src={denom.imageSrc}
                  alt=""
                  aria-hidden="true"
                  width={imgWidth}
                  height={imgHeight}
                  className={denom.kind === "coin" ? "h-[72px] w-[72px]" : "h-[68px] w-[124px]"}
                />
                <span className="font-child text-[1.125rem] font-semibold tabular-nums">
                  {denom.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
