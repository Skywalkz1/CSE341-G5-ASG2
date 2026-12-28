import { ArrowRight, CheckCircle2, Volume2 } from "lucide-react";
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
  EMOTION_ROUNDS_BY_DIFFICULTY,
  evaluateEmotionRound,
  getEmotionById,
  type EmotionDescriptor,
} from "./data";

const DEFAULT_IDLE_MESSAGE = "Look at the face and tap the matching feeling word.";

export function EmotionMatchingActivity({
  difficulty,
  preferences,
  onInteractionLatency,
  onComplete,
}: ActivityPluginProps) {
  const rounds = EMOTION_ROUNDS_BY_DIFFICULTY[difficulty];
  const [roundIndex, setRoundIndex] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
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
    setRetryCount(0);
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
  const targetEmotion = getEmotionById(round.targetEmotionId);
  const options = round.optionIds
    .map((id) => getEmotionById(id))
    .filter((item): item is EmotionDescriptor => item !== undefined);
  const isLastRound = roundIndex + 1 >= rounds.length;

  const capturePointerStart = () => {
    pointerStartRef.current = latencyProbeRef.current.markPointerDown();
  };

  const recordLatency = () => {
    const startMs = pointerStartRef.current ?? latencyProbeRef.current.markPointerDown();
    pointerStartRef.current = null;
    void latencyProbeRef.current.measureFeedback(startMs).then(onInteractionLatency);
  };

  const handleSelectOption = (optionId: string) => {
    if (isRoundSolved || !targetEmotion) return;

    const evaluation = evaluateEmotionRound(
      { targetEmotionId: round.targetEmotionId, retryCount },
      { selectedEmotionId: optionId },
    );

    attemptsCountRef.current += 1;

    if (evaluation.correct) {
      setIsRoundSolved(true);
      setFeedbackState("correct");
      setFeedbackMessage(`Well done! That face is ${targetEmotion.label}.`);
      setHighlightOptionId(undefined);
      audioEngine.playCelebrationChime(preferences);
    } else {
      setFeedbackState(evaluation.highlightOptionId ? "hint" : "retry");
      setFeedbackMessage(
        evaluation.hintMessage ?? "Good try! Look closely at the face and try again.",
      );
      setHighlightOptionId(evaluation.highlightOptionId);
      setRetryCount((prev) => prev + 1);
    }

    recordLatency();
  };

  const handleSpeakOption = (label: string) => {
    void audioEngine.speak(label, preferences);
  };

  const handleReadPrompt = async () => {
    const optionLabels = options.map((opt) => opt.label);
    setIsReadingPrompt(true);
    try {
      await audioEngine.speak(`${round.prompt} Choices: ${optionLabels.join(", ")}.`, preferences);
    } finally {
      setIsReadingPrompt(false);
    }
  };

  const handleAdvanceRound = () => {
    if (!isLastRound) {
      setRoundIndex((prev) => prev + 1);
      setRetryCount(0);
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

  if (!targetEmotion) {
    return null;
  }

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
        aria-label="Facial expression"
        className="flex flex-col items-center rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-6 text-center shadow-[var(--shadow-card)]"
      >
        <img
          src={targetEmotion.imageSrc}
          alt={targetEmotion.imageAlt}
          width={200}
          height={200}
          className="h-[200px] w-[200px] rounded-[var(--radius-card)]"
        />
        {isRoundSolved ? (
          <p className="mt-4 font-display text-[1.375rem] font-extrabold text-[var(--color-sage-text)]">
            {targetEmotion.label}
          </p>
        ) : null}
      </section>

      <section aria-label="Emotion choices" className="space-y-3">
        <h3 className="font-child text-[1.125rem] font-semibold text-[var(--color-ink)]">
          Choose the Matching Feeling
        </h3>
        <div
          className={
            options.length === 3
              ? "grid grid-cols-1 gap-4 sm:grid-cols-3"
              : "grid grid-cols-1 gap-4 sm:grid-cols-2"
          }
        >
          {options.map((option) => {
            const isHinted = highlightOptionId === option.id;
            const isMatched = isRoundSolved && option.id === round.targetEmotionId;

            return (
              <div key={option.id} className="flex items-stretch gap-2">
                <button
                  type="button"
                  disabled={isRoundSolved}
                  data-touch-tier="option"
                  onPointerDown={capturePointerStart}
                  onClick={() => handleSelectOption(option.id)}
                  className={[
                    "child-interactive relative flex min-h-[88px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-[var(--radius-card)] px-5 py-4 font-child text-[1.25rem] font-semibold leading-[1.3] shadow-[var(--shadow-card)] transition-colors",
                    "active:translate-y-[2px] active:shadow-none",
                    "[[data-calm-mode='true']_&]:active:translate-y-0 [[data-calm-mode='true']_&]:active:border-[3px] [[data-calm-mode='true']_&]:active:border-[var(--color-border-strong)]",
                    "disabled:cursor-not-allowed disabled:shadow-none disabled:active:translate-y-0",
                    isMatched
                      ? "border-[3px] border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                      : isHinted
                        ? "border-[3px] border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                        : isRoundSolved
                          ? "border-2 border-[var(--color-border-decorative)] bg-[var(--color-disabled-bg)] text-[var(--color-disabled-text)]"
                          : "border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-warm)]",
                  ].join(" ")}
                >
                  {isHinted && !isMatched ? (
                    <span className="absolute right-3 top-2.5 inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-surface)] px-2.5 py-0.5 font-child text-xs font-semibold text-[var(--color-sage-text)]">
                      Hint
                    </span>
                  ) : null}
                  {isMatched ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 size={22} strokeWidth={2.25} aria-hidden="true" />
                      <span>{option.label}</span>
                      <span className="sr-only">Matched</span>
                    </span>
                  ) : (
                    <span>{option.label}</span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!preferences.textToSpeech}
                  aria-label={`Hear ${option.label}`}
                  data-touch-tier="option"
                  onClick={() => handleSpeakOption(option.label)}
                  className={[
                    "child-interactive flex min-h-[88px] min-w-[56px] cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-2 border-[var(--color-sky-hover)] bg-[var(--color-sky)] px-3 text-[var(--color-on-accent)] shadow-[var(--shadow-tactile)] transition-colors hover:bg-[var(--color-sky-hover)]",
                    "active:translate-y-[2px] active:shadow-none",
                    "[[data-calm-mode='true']_&]:active:translate-y-0 [[data-calm-mode='true']_&]:active:border-[3px] [[data-calm-mode='true']_&]:active:border-[var(--color-border-strong)]",
                    "disabled:cursor-not-allowed disabled:border-[var(--color-border-decorative)] disabled:bg-[var(--color-disabled-bg)] disabled:text-[var(--color-disabled-text)] disabled:shadow-none",
                  ].join(" ")}
                >
                  <Volume2 size={22} strokeWidth={2.25} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {isRoundSolved ? (
        <div className="flex flex-wrap items-center gap-4">
          <Button
            variant="sage"
            size="child"
            onClick={handleAdvanceRound}
            className="cursor-pointer"
          >
            {isLastRound ? "Finish & Collect Star" : "Next Face"}
            <ArrowRight size={22} strokeWidth={2.25} aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
