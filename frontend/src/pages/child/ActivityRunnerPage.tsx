import type {
  DifficultyLevel,
  LearningActivityDTO,
  ScheduleAssignmentDTO,
  SubmitProgressRequest,
} from "@bijak-ppdk/shared";
import { DIFFICULTY_LEVELS } from "@bijak-ppdk/shared";
import { Home, Puzzle, Star } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { getActivityPlugin } from "../../activities/registry";
import type { ActivityAttemptResult } from "../../activities/types";
import { ApiError, apiClient } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { gsap, useGSAP } from "../../lib/gsap";
import { createLatencyProbe } from "../../lib/latencyProbe";
import { usePreferences } from "../../lib/preferencesContext";
import { useMotionAllowed } from "../../lib/useMotionAllowed";
import { offlineSyncService } from "../../offline/OfflineSyncService";
import { audioEngine } from "../../ui_components/AudioEngine";
import { Button } from "../../ui_components/Button";
import { getActivityIllustration } from "../../ui_components/FirstThenBoard";
import { GentleFeedbackBanner } from "../../ui_components/GentleFeedbackBanner";
import { HearItAgainButton } from "../../ui_components/HearItAgainButton";
import { LatencyHud } from "../../ui_components/LatencyHud";
import { RewardCelebration } from "../../ui_components/RewardCelebration";
import { useChildOutletContext } from "./ChildLayout";

function parseDifficulty(raw: string | null): DifficultyLevel {
  if (raw && (DIFFICULTY_LEVELS as readonly string[]).includes(raw)) {
    return raw as DifficultyLevel;
  }
  return "EASY";
}

function formatDifficulty(level: DifficultyLevel): string {
  if (level === "EASY") return "Easy";
  if (level === "MEDIUM") return "Medium";
  return "Hard";
}

function generateClientRecordId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function ActivityRunnerPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const { setTotalPoints } = useChildOutletContext();

  const difficulty = parseDifficulty(searchParams.get("difficulty"));
  const assignmentId = searchParams.get("assignmentId");
  const showLatencyHud = searchParams.get("debugLatency") === "1";

  const plugin = slug ? getActivityPlugin(slug) : undefined;
  const latencyProbeRef = useRef(createLatencyProbe());

  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [p95LatencyMs, setP95LatencyMs] = useState<number>(0);
  const [completedAward, setCompletedAward] = useState<{
    rewardTitle: string;
    pointsEarned: number;
  } | null>(null);
  const [nextAssignment, setNextAssignment] = useState<ScheduleAssignmentDTO | null>(null);
  const [activityMeta, setActivityMeta] = useState<LearningActivityDTO | null>(null);
  const [isReadingIntro, setIsReadingIntro] = useState(false);
  const runnerRef = useRef<HTMLDivElement>(null);
  const motionAllowed = useMotionAllowed();
  const isCompleted = Boolean(completedAward);

  useGSAP(
    () => {
      if (!motionAllowed || isCompleted) return;

      gsap.from("[data-gsap='activity-stage']", {
        y: 10,
        autoAlpha: 0.01,
        duration: 0.34,
        stagger: 0.07,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      });
    },
    {
      scope: runnerRef,
      dependencies: [motionAllowed, slug, isCompleted],
      revertOnUpdate: true,
    },
  );

  // Preload registered plugin audio/assets so tap-to-feedback stays <100ms (AGENTS.md #11)
  useEffect(() => {
    latencyProbeRef.current.reset();
    setLastLatencyMs(null);
    setP95LatencyMs(0);
    setCompletedAward(null);

    if (plugin && plugin.preloadAssets.length > 0) {
      void audioEngine.preload(plugin.preloadAssets);
    }

    return () => {
      audioEngine.stop();
    };
  }, [plugin, slug]);

  // Load generic activity metadata from catalogue when plugin is not yet registered
  useEffect(() => {
    let active = true;
    if (plugin || !slug) {
      setActivityMeta(null);
      return;
    }
    apiClient
      .getActivities()
      .then((res) => {
        if (!active) return;
        setActivityMeta(res.activities.find((a) => a.slug === slug) ?? null);
      })
      .catch(() => {
        if (active) setActivityMeta(null);
      });
    return () => {
      active = false;
    };
  }, [plugin, slug]);

  const handleInteractionLatency = useCallback((latencyMs: number) => {
    latencyProbeRef.current.recordSample(latencyMs);
    setLastLatencyMs(latencyProbeRef.current.getLastMs());
    setP95LatencyMs(latencyProbeRef.current.getP95Ms());
  }, []);

  const handleComplete = useCallback(
    (result: ActivityAttemptResult) => {
      if (!plugin) return;

      // Immediate feedback decoupled from network persistence (AGENTS.md #7, #11)
      audioEngine.playCelebrationChime(preferences);
      setCompletedAward({ rewardTitle: "Gold Star", pointsEarned: plugin.defaultPoints });

      const measuredP95 =
        result.feedbackLatencyP95Ms > 0
          ? result.feedbackLatencyP95Ms
          : latencyProbeRef.current.getP95Ms();

      const payload: SubmitProgressRequest = {
        clientRecordId: generateClientRecordId(),
        activitySlug: plugin.slug,
        assignmentId: assignmentId || null,
        difficultyLevel: difficulty,
        completionStatus: "COMPLETED",
        score: Math.max(0, Math.min(100, Math.round(result.score))),
        accuracyPct: Math.max(0, Math.min(100, Number(result.accuracyPct.toFixed(1)))),
        attemptsCount: Math.max(1, Math.round(result.attemptsCount)),
        durationMs: Math.max(0, Math.round(result.durationMs)),
        feedbackLatencyP95Ms: measuredP95,
        attemptedAt: new Date().toISOString(),
      };

      const queueOffline = async () => {
        await offlineSyncService.saveLocally(payload, user?.studentProfileId ?? undefined);
        if (user?.studentProfileId) {
          const updatedSchedule = await offlineSyncService.markCachedAssignmentCompleted(
            user.studentProfileId,
            payload.assignmentId,
            plugin.defaultPoints,
          );
          if (updatedSchedule) {
            setTotalPoints(updatedSchedule.totalPoints);
            const remaining = updatedSchedule.assignments
              .filter((a) => !a.isCompleted)
              .sort((a, b) => a.scheduleOrder - b.scheduleOrder);
            setNextAssignment(remaining[0] ?? null);
          }
        }
      };

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        void queueOffline();
        return;
      }

      void apiClient
        .submitProgress(payload)
        .then(async (res) => {
          if (res.award) {
            setCompletedAward({
              rewardTitle: res.award.rewardTitle,
              pointsEarned: res.award.pointsEarned,
            });
            setTotalPoints(res.award.newTotalPoints);
          }
          const schedule = await apiClient.getChildSchedule();
          void offlineSyncService.cacheSchedule(schedule);
          const remaining = schedule.assignments
            .filter((a) => !a.isCompleted)
            .sort((a, b) => a.scheduleOrder - b.scheduleOrder);
          setNextAssignment(remaining[0] ?? null);
        })
        .catch((err) => {
          // Queue locally on network failure or 5xx without blocking celebration
          if (!(err instanceof ApiError) || err.status >= 500) {
            void queueOffline();
          }
        });
    },
    [assignmentId, difficulty, plugin, preferences, setTotalPoints, user?.studentProfileId],
  );

  const handleNextActivity = () => {
    if (!nextAssignment) {
      navigate("/child");
      return;
    }
    const params = new URLSearchParams({
      difficulty: nextAssignment.difficultyLevel,
      assignmentId: nextAssignment.assignmentId,
    });
    if (showLatencyHud) params.set("debugLatency", "1");
    navigate(`/child/activity/${nextAssignment.activity.slug}?${params.toString()}`);
  };

  const handleReadUnregisteredSummary = async () => {
    const title = activityMeta?.title ?? slug ?? "Learning Activity";
    const description =
      activityMeta?.description ?? "This activity plugin is ready to be plugged in.";
    setIsReadingIntro(true);
    try {
      await audioEngine.speak(`${title}. ${description}`, preferences);
    } finally {
      setIsReadingIntro(false);
    }
  };

  // Polished plugin-agnostic shell when an activity plugin is not registered yet
  if (!plugin) {
    const displayTitle = activityMeta?.title ?? slug ?? "Activity";
    const displayDescription =
      activityMeta?.description ??
      "This activity slot is wired to the runner host and waiting for its ActivityPlugin module.";
    const activityArt = activityMeta ? getActivityIllustration(activityMeta.activityType) : null;

    return (
      <div ref={runnerRef} className="mx-auto max-w-[900px] space-y-6">
        <div
          data-gsap="activity-stage"
          className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-[var(--color-rail)] p-6 text-[var(--color-rail-ink)] shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center gap-4">
            {activityArt ? (
              <img
                src={activityArt.src}
                alt={activityArt.alt}
                width={76}
                height={76}
                className="h-[76px] w-[76px] shrink-0 rounded-[var(--radius-button)]"
              />
            ) : null}
            <div>
              <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.2] text-[var(--color-rail-ink)]">
                {displayTitle}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-rail-surface)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-rail-ink)]">
                  Difficulty: {formatDifficulty(difficulty)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-amber-text)] tabular-nums">
                  <Star
                    size={14}
                    strokeWidth={2.25}
                    aria-hidden="true"
                    className="text-[var(--color-amber)]"
                  />
                  +{activityMeta?.defaultPoints ?? 10} Stars
                </span>
              </div>
            </div>
          </div>

          <HearItAgainButton
            isPlaying={isReadingIntro}
            onPlay={handleReadUnregisteredSummary}
            disabled={!preferences.textToSpeech}
          />
        </div>

        <GentleFeedbackBanner
          state="idle"
          message="Take your time. This activity slot is ready for its ActivityPlugin module."
        />

        <section
          data-gsap="activity-stage"
          aria-label="Activity plugin host shell"
          className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-card)] sm:p-8"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--radius-button)] border-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]">
              <Puzzle size={28} strokeWidth={2.25} aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h2 className="font-child text-[1.25rem] font-semibold text-[var(--color-ink)]">
                Plugin Drop-In Slot Ready
              </h2>
              <p className="max-w-[60ch] font-child text-base leading-[1.5] text-[var(--color-ink-muted)]">
                {displayDescription}
              </p>
              <div className="mt-4 rounded-[var(--radius-input)] border border-[var(--color-border-decorative)] bg-[var(--color-canvas)] px-4 py-3 text-sm text-[var(--color-ink)]">
                <p className="font-semibold text-[var(--color-primary-text)]">
                  Module Integration Seam
                </p>
                <p className="mt-1 text-[var(--color-ink-muted)]">
                  Implement{" "}
                  <code className="font-mono text-[0.8125rem] text-[var(--color-ink)]">
                    ActivityPlugin
                  </code>{" "}
                  inside{" "}
                  <code className="font-mono text-[0.8125rem] text-[var(--color-ink)]">
                    frontend/src/activities/{slug ?? "<slug>"}/
                  </code>{" "}
                  and register it once in{" "}
                  <code className="font-mono text-[0.8125rem] text-[var(--color-ink)]">
                    frontend/src/activities/registry.ts
                  </code>
                  . Zero changes needed in this host page.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Button size="child" variant="primary" onClick={() => navigate("/child")}>
              <Home size={22} strokeWidth={2.25} aria-hidden="true" />
              Back to Board
            </Button>
          </div>
        </section>

        <LatencyHud visible={showLatencyHud} lastMs={lastLatencyMs} p95Ms={p95LatencyMs} />
      </div>
    );
  }

  const PluginComponent = plugin.launch;

  return (
    <div ref={runnerRef} className="mx-auto max-w-[900px] space-y-6">
      {completedAward ? (
        <RewardCelebration
          rewardTitle={completedAward.rewardTitle}
          pointsEarned={completedAward.pointsEarned}
          calmMode={preferences.calmMode}
          hasNextActivity={Boolean(nextAssignment)}
          onNext={handleNextActivity}
          onBackToBoard={() => navigate("/child")}
        />
      ) : (
        <section data-gsap="activity-stage" aria-label={plugin.title} className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-child text-[1.75rem] font-semibold leading-[1.3] text-[var(--color-ink)]">
                {plugin.title}
              </h1>
              <p className="mt-1 font-child text-sm font-semibold text-[var(--color-ink-muted)]">
                Difficulty: {formatDifficulty(difficulty)}
              </p>
            </div>
          </div>

          <PluginComponent
            difficulty={difficulty}
            preferences={preferences}
            onInteractionLatency={handleInteractionLatency}
            onComplete={handleComplete}
          />
        </section>
      )}

      <LatencyHud visible={showLatencyHud} lastMs={lastLatencyMs} p95Ms={p95LatencyMs} />
    </div>
  );
}
