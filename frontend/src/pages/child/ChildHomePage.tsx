import type { ChildScheduleResponse, ScheduleAssignmentDTO } from "@bijak-ppdk/shared";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { apiClient } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { usePreferences } from "../../lib/preferencesContext";
import { audioEngine } from "../../ui_components/AudioEngine";
import { Button } from "../../ui_components/Button";
import { FirstThenBoard } from "../../ui_components/FirstThenBoard";
import { HearItAgainButton } from "../../ui_components/HearItAgainButton";
import { useChildOutletContext } from "./ChildLayout";

export function ChildHomePage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { preferences, syncPreferences } = usePreferences();
  const { setTotalPoints } = useChildOutletContext();

  const [schedule, setSchedule] = useState<ChildScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getChildSchedule();
      setSchedule(data);
      setTotalPoints(data.totalPoints);
      syncPreferences(data.preferences);
    } catch {
      setError("We could not open your learning board right now. Let's try again.");
    } finally {
      setLoading(false);
    }
  }, [setTotalPoints, syncPreferences]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void loadSchedule();
  }, [authLoading, user, loadSchedule]);

  const handleStartActivity = (assignment: ScheduleAssignmentDTO) => {
    const params = new URLSearchParams({
      difficulty: assignment.difficultyLevel,
      assignmentId: assignment.assignmentId,
    });
    navigate(`/child/activity/${assignment.activity.slug}?${params.toString()}`);
  };

  const handleReadBoard = async () => {
    if (!schedule) return;
    const remaining = [...schedule.assignments]
      .sort((a, b) => a.scheduleOrder - b.scheduleOrder)
      .filter((a) => !a.isCompleted);
    const first = remaining[0];
    const then = remaining[1];
    const spoken = first
      ? `First: ${first.activity.title}. Then: ${then ? then.activity.title : "Earn your star"}.`
      : "You finished today's learning board. Well done!";

    setIsSpeaking(true);
    try {
      await audioEngine.speak(spoken, preferences);
    } finally {
      setIsSpeaking(false);
    }
  };

  if (loading || authLoading) {
    return (
      <section aria-label="Loading learning board" className="space-y-6">
        <div className="h-10 w-72 rounded-[var(--radius-input)] bg-[var(--color-surface-muted)]" />
        <div className="h-72 rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)]" />
      </section>
    );
  }

  if (error || !schedule) {
    return (
      <section
        aria-label="Board temporarily unavailable"
        className="rounded-[var(--radius-card)] border-2 border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)] p-8 text-center"
      >
        <h1 className="font-child text-[1.5rem] font-semibold text-[var(--color-terracotta-text)]">
          Let&apos;s load your board again
        </h1>
        <p className="mt-2 font-child text-base text-[var(--color-ink)]">
          {error ?? "Your board is getting ready."}
        </p>
        <div className="mt-6 flex justify-center">
          <Button size="child" variant="primary" onClick={() => void loadSchedule()}>
            Try Again
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-child text-[1.75rem] font-semibold leading-[1.3] text-[var(--color-ink)]">
            {schedule.scheduleTitle}
          </h1>
          <p className="mt-1.5 max-w-[60ch] font-child text-base text-[var(--color-ink-muted)]">
            {user
              ? `Hi ${user.fullName} — start with First, then move to Then at your own pace.`
              : "Follow First, then Then at your own pace."}
          </p>
        </div>

        <HearItAgainButton
          label="Read My Board"
          isPlaying={isSpeaking}
          onPlay={handleReadBoard}
          disabled={!preferences.textToSpeech}
        />
      </div>

      <FirstThenBoard
        assignments={schedule.assignments}
        onStartActivity={handleStartActivity}
        onViewRewards={() => navigate("/child/rewards")}
      />
    </div>
  );
}
