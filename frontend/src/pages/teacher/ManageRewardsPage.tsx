import type { RewardItemDTO, TeacherStudentSummaryDTO } from "@bijak-ppdk/shared";
import { Award, CheckCircle2, Gift, Star } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiClient } from "../../lib/apiClient";
import { Button } from "../../ui_components/Button";
import { EmptyState, ErrorBanner, TableSkeleton } from "../WorkspaceStates";

export function ManageRewardsPage() {
  const [students, setStudents] = useState<TeacherStudentSummaryDTO[]>([]);
  const [rewards, setRewards] = useState<RewardItemDTO[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedRewardId, setSelectedRewardId] = useState("");

  const [loading, setLoading] = useState(true);
  const [awarding, setAwarding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentsRes, rewardsRes] = await Promise.all([
        apiClient.getTeacherStudents(),
        apiClient.getTeacherRewards(),
      ]);
      setStudents(studentsRes.students);
      setRewards(rewardsRes.rewards);
      if (!selectedStudentId && studentsRes.students[0]) {
        setSelectedStudentId(studentsRes.students[0].studentProfileId);
      }
      if (!selectedRewardId && rewardsRes.rewards[0]?.id) {
        setSelectedRewardId(rewardsRes.rewards[0].id);
      }
    } catch {
      setError("Could not load reward catalogue right now. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [selectedRewardId, selectedStudentId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGrant = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedStudentId || !selectedRewardId) return;
    setAwarding(true);
    setError(null);
    setSuccessNotice(null);
    try {
      const res = await apiClient.grantReward({
        studentProfileId: selectedStudentId,
        rewardId: selectedRewardId,
      });
      const studentName =
        students.find((s) => s.studentProfileId === selectedStudentId)?.fullName ?? "Student";
      setStudents((prev) =>
        prev.map((s) =>
          s.studentProfileId === selectedStudentId ? { ...s, totalPoints: res.newTotalPoints } : s,
        ),
      );
      setSuccessNotice(
        `Awarded "${res.award.reward.title}" (+${res.award.pointsEarned} Stars) to ${studentName}. New total: ${res.newTotalPoints} Stars.`,
      );
    } catch {
      setError("Could not grant reward right now. Please retry.");
    } finally {
      setAwarding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[1.75rem] font-bold leading-[1.3] text-[var(--color-ink)]">
          Manage Rewards
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Grant stars, stickers, and badges for classroom milestones and review reward point
          thresholds.
        </p>
      </div>

      {error ? <ErrorBanner message={error} onRetry={() => void loadData()} /> : null}

      {successNotice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--radius-input)] border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)] px-4 py-3 text-sm font-semibold text-[var(--color-sage-text)]"
        >
          <CheckCircle2 size={18} strokeWidth={2.25} aria-hidden="true" />
          <span>{successNotice}</span>
        </div>
      ) : null}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <>
          {/* Manual Grant Form */}
          <form
            onSubmit={handleGrant}
            className="grid grid-cols-1 gap-4 rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5 md:grid-cols-3 md:items-end"
          >
            <div>
              <label
                htmlFor="reward-student"
                className="block text-xs font-semibold text-[var(--color-ink-muted)]"
              >
                Student
              </label>
              <select
                id="reward-student"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
              >
                {students.map((s) => (
                  <option key={s.studentProfileId} value={s.studentProfileId}>
                    {s.fullName} ({s.totalPoints} Stars)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="reward-item"
                className="block text-xs font-semibold text-[var(--color-ink-muted)]"
              >
                Reward Item
              </label>
              <select
                id="reward-item"
                value={selectedRewardId}
                onChange={(e) => setSelectedRewardId(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
              >
                {rewards.map((r) => (
                  <option key={r.id ?? r.code} value={r.id ?? r.code}>
                    {r.title} (+{r.pointValue ?? 10} Stars)
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="floor"
              loading={awarding}
              loadingLabel="Awarding..."
            >
              <Gift size={18} strokeWidth={2.25} aria-hidden="true" />
              Award Reward
            </Button>
          </form>

          {/* Reward Catalogue Table */}
          <section aria-labelledby="catalogue-heading" className="space-y-3">
            <h2
              id="catalogue-heading"
              className="font-display text-lg font-bold text-[var(--color-ink)]"
            >
              Stars, Stickers &amp; Badges Catalogue ({rewards.length})
            </h2>

            {rewards.length === 0 ? (
              <EmptyState
                title="No rewards configured yet"
                description="Run database seeding or add rewards in the backend catalogue to unlock stickers."
              />
            ) : (
              <div className="overflow-x-auto rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-ink-muted)]">
                    <tr className="border-b-2 border-[var(--color-border-decorative)]">
                      <th scope="col" className="px-4 py-3.5">
                        Reward
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Type
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Code
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Point Value
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-decorative)]">
                    {rewards.map((reward) => (
                      <tr key={reward.id ?? reward.code} className="hover:bg-[var(--color-canvas)]">
                        <td className="px-4 py-3.5 font-semibold text-[var(--color-ink)]">
                          <span className="inline-flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] text-[var(--color-amber)]">
                              {reward.rewardType === "STAR" ? (
                                <Star size={16} strokeWidth={2.25} aria-hidden="true" />
                              ) : (
                                <Award size={16} strokeWidth={2.25} aria-hidden="true" />
                              )}
                            </span>
                            {reward.title}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-amber-text)]">
                            {reward.rewardType}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[var(--color-ink-muted)]">
                          {reward.code}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[var(--color-amber-text)] tabular-nums">
                          +{reward.pointValue ?? 10} Stars
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-sage-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-sage-text)]">
                            Active
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
