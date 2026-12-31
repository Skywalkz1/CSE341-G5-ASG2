import { ArrowRight, CheckCircle2, Music2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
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
  SOUND_ROUNDS_BY_DIFFICULTY,
  evaluateSoundRound,
  getSoundItemById,
  type SoundItemDescriptor,
} from "./data";

const DEFAULT_IDLE_MESSAGE = 'Tap "Hear It Again" anytime, then choose the matching picture.';

export function SoundMatchingActivity({
  difficulty,
  preferences,
  onInteractionLatency,
  onComplete,
}: ActivityPluginProps) {
  const rounds = SOUND_ROUNDS_BY_DIFFICULTY[difficulty];
  const [roundIndex, setRoundIndex] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [isRoundSolved, setIsRoundSolved] = useState(false);
  const [feedbackState, setFeedbackState] = useState<GentleFeedbackState>("idle");
  const [feedbackMessage, setFeedbackMessage] = useState(DEFAULT_IDLE_MESSAGE);
  const [highlightOptionId, setHighlightOptionId] = useState<string | undefined>(undefined);
  const [isPlayingCue, setIsPlayingCue] = useState(false);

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
  const targetSound = getSoundItemById(round.targetSoundId);
  const options = round.optionIds
    .map((id) => getSoundItemById(id))
    .filter((item): item is SoundItemDescriptor => item !== undefined);
  const isLastRound = roundIndex + 1 >= rounds.length;

  const handlePlaySound = useCallback(async () => {
    if (!targetSound) return;
    setIsPlayingCue(true);
    try {
      await audioEngine.playCue(targetSound.audioSrc, preferences);
    } finally {
      setIsPlayingCue(false);
    }
  }, [preferences, targetSound]);

  useEffect(() => {
    if (!targetSound) return;
    void audioEngine.playCue(targetSound.audioSrc, preferences);
  }, [preferences, round.id, targetSound]);

  const capturePointerStart = () => {
    pointerStartRef.current = latencyProbeRef.current.markPointerDown();
  };

  const recordLatency = () => {
    const startMs = pointerStartRef.current ?? latencyProbeRef.current.markPointerDown();
    pointerStartRef.current = null;
    void latencyProbeRef.current.measureFeedback(startMs).then(onInteractionLatency);
  };

  const handleSelectOption = (optionId: string) => {
    if (isRoundSolved || !targetSound) return;

    const evaluation = evaluateSoundRound(
      { targetSoundId: round.targetSoundId, retryCount },
      { selectedSoundId: optionId },
    );

    attemptsCountRef.current += 1;

    if (evaluation.correct) {
      setIsRoundSolved(true);
      setFeedbackState("correct");
      setFeedbackMessage(`Well done! That sound belongs to the ${targetSound.label}.`);
      setHighlightOptionId(undefined);
      audioEngine.playCelebrationChime(preferences);
    } else {
      setFeedbackState(evaluation.highlightOptionId ? "hint" : "retry");
      setFeedbackMessage(
        evaluation.hintMessage ?? 'Good try! Tap "Hear It Again" and try once more.',
      );
      setHighlightOptionId(evaluation.highlightOptionId);
      setRetryCount((prev) => prev + 1);
    }

    recordLatency();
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

  if (!targetSound) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-[var(--color-rail)] p-5 text-[var(--color-rail-ink)] shadow-[var(--shadow-card)] sm:p-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-rail-surface)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-rail-ink)] tabular-nums">
              Round {roundIndex + 1} of {rounds.length}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-rail-surface)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-rail-ink)]">
              <Music2 size={14} strokeWidth={2.25} aria-hidden="true" />
              {targetSound.category === "animal" ? "Animal Sound" : "Musical Instrument"}
            </span>
          </div>
          <h2 className="font-child text-[1.375rem] font-semibold leading-[1.3] text-[var(--color-rail-ink)]">
            {round.prompt}
          </h2>
        </div>

        <HearItAgainButton
          isPlaying={isPlayingCue}
          onPlay={handlePlaySound}
          disabled={!preferences.audioInstructions}
        />
      </div>

      <GentleFeedbackBanner state={feedbackState} message={feedbackMessage} />

      <section aria-label="Sound choices" className="space-y-3">
        <h3 className="font-child text-[1.125rem] font-semibold text-[var(--color-ink)]">
          Choose the Matching Picture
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
            const isMatched = isRoundSolved && option.id === round.targetSoundId;

            return (
              <button
                key={option.id}
                type="button"
                disabled={isRoundSolved}
                data-touch-tier="option"
                onPointerDown={capturePointerStart}
                onClick={() => handleSelectOption(option.id)}
                className={[
                  "child-interactive relative flex min-h-[136px] min-w-[120px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] p-5 font-child text-[1.25rem] font-semibold leading-[1.3] shadow-[var(--shadow-card)] transition-colors",
                  "active:translate-y-[2px] active:shadow-none",
                  "[[data-calm-mode='true']_&]:active:translate-y-0 [[data-calm-mode='true']_&]:active:border-[3px] [[data-calm-mode='true']_&]:active:border-[var(--color-border-strong)]",
                  "disabled:cursor-not-allowed disabled:shadow-none disabled:active:translate-y-0",
                  isMatched || isHinted
                    ? "border-[3px] border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                    : isRoundSolved
                      ? "border-2 border-[var(--color-border-decorative)] bg-[var(--color-disabled-bg)] text-[var(--color-disabled-text)]"
                      : "border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-warm)]",
                ].join(" ")}
              >
                {isHinted && !isMatched ? (
                  <span className="absolute right-3 top-3 inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-surface)] px-2.5 py-0.5 font-child text-xs font-semibold text-[var(--color-sage-text)]">
                    Hint
                  </span>
                ) : null}

                <img
                  src={option.imageSrc}
                  alt=""
                  aria-hidden="true"
                  width={88}
                  height={88}
                  className="h-[88px] w-[88px] rounded-[var(--radius-button)]"
                />

                {isMatched ? (
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 size={22} strokeWidth={2.25} aria-hidden="true" />
                    <span>{option.label}</span>
                  </span>
                ) : (
                  <span>{option.label}</span>
                )}
              </button>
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
            {isLastRound ? "Finish & Collect Star" : "Next Sound"}
            <ArrowRight size={22} strokeWidth={2.25} aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
