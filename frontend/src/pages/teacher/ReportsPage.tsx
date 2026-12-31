import type {
  LearningActivityDTO,
  ReportExportFormat,
  TeacherAnalyticsResponse,
  TeacherStudentSummaryDTO,
} from "@bijak-ppdk/shared";
import { CheckCircle2, Download, FileSpreadsheet, Table } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "../../lib/apiClient";
import { gsap, useGSAP } from "../../lib/gsap";
import { useMotionAllowed } from "../../lib/useMotionAllowed";
import { Button } from "../../ui_components/Button";
import {
  type DateRangePreset,
  EmptyState,
  ErrorBanner,
  formatDateTime,
  formatDurationMs,
  resolveDateRange,
  TableSkeleton,
  triggerBlobDownload,
} from "../WorkspaceStates";

export function ReportsPage() {
  const [students, setStudents] = useState<TeacherStudentSummaryDTO[]>([]);
  const [activities, setActivities] = useState<LearningActivityDTO[]>([]);
  const [preview, setPreview] = useState<TeacherAnalyticsResponse | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedActivityId, setSelectedActivityId] = useState("");
  const [datePreset, setDatePreset] = useState<DateRangePreset>("ALL");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<ReportExportFormat | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const motionAllowed = useMotionAllowed();
  const hasPreview = Boolean(!loading && preview);

  useGSAP(
    () => {
      if (!motionAllowed || !hasPreview) return;

      gsap.from("[data-gsap='report-kpi']", {
        y: 10,
        autoAlpha: 0,
        stagger: 0.06,
        duration: 0.35,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      });
    },
    { scope: containerRef, dependencies: [motionAllowed, hasPreview], revertOnUpdate: true },
  );

  const activeRange = resolveDateRange(datePreset, customFrom, customTo);

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentsRes, activitiesRes, analyticsRes] = await Promise.all([
        apiClient.getTeacherStudents(),
        apiClient.getActivities(),
        apiClient.getTeacherAnalytics({
          studentProfileId: selectedStudentId || undefined,
          activityId: selectedActivityId || undefined,
          from: activeRange.from,
          to: activeRange.to,
        }),
      ]);
      setStudents(studentsRes.students);
      setActivities(activitiesRes.activities);
      setPreview(analyticsRes);
    } catch {
      setError("Could not load report preview data. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [activeRange.from, activeRange.to, selectedActivityId, selectedStudentId]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  const handleExport = async (format: ReportExportFormat) => {
    setExporting(format);
    setError(null);
    setExportNotice(null);
    try {
      const { blob, filename } = await apiClient.exportReport({
        format,
        studentProfileId: selectedStudentId || undefined,
        activityId: selectedActivityId || undefined,
        from: activeRange.from,
        to: activeRange.to,
      });
      triggerBlobDownload(blob, filename);
      setExportNotice(`Downloaded ${filename} (${format} export logged to AuditLog).`);
    } catch {
      setError(`Could not generate ${format} export. Please retry.`);
    } finally {
      setExporting(null);
    }
  };

  const studentNameById = new Map(students.map((s) => [s.studentProfileId, s.fullName]));

  return (
    <div ref={containerRef} className="space-y-6">
      <div>
        <h1 className="font-display text-[1.75rem] font-bold leading-[1.3] text-[var(--color-ink)]">
          Progress Reports
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Filter learner records, preview summary metrics, and export formatted PDF or RFC-4180 CSV
          reports.
        </p>
      </div>

      {/* Filter & Export Controls */}
      <section
        aria-label="Report filters and export actions"
        className="flex flex-wrap items-end justify-between gap-4 rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5"
      >
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[200px]">
            <label
              htmlFor="report-student"
              className="block text-xs font-semibold text-[var(--color-ink-muted)]"
            >
              Student
            </label>
            <select
              id="report-student"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
            >
              <option value="">All Students</option>
              {students.map((s) => (
                <option key={s.studentProfileId} value={s.studentProfileId}>
                  {s.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[200px]">
            <label
              htmlFor="report-activity"
              className="block text-xs font-semibold text-[var(--color-ink-muted)]"
            >
              Activity
            </label>
            <select
              id="report-activity"
              value={selectedActivityId}
              onChange={(e) => setSelectedActivityId(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
            >
              <option value="">All Activities</option>
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[170px]">
            <label
              htmlFor="report-date-range"
              className="block text-xs font-semibold text-[var(--color-ink-muted)]"
            >
              Date Range
            </label>
            <select
              id="report-date-range"
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}
              className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
            >
              <option value="ALL">All Time</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="CUSTOM">Custom Range</option>
            </select>
          </div>

          {datePreset === "CUSTOM" ? (
            <>
              <div className="min-w-[155px]">
                <label
                  htmlFor="report-date-from"
                  className="block text-xs font-semibold text-[var(--color-ink-muted)]"
                >
                  From
                </label>
                <input
                  id="report-date-from"
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
                />
              </div>
              <div className="min-w-[155px]">
                <label
                  htmlFor="report-date-to"
                  className="block text-xs font-semibold text-[var(--color-ink-muted)]"
                >
                  To
                </label>
                <input
                  id="report-date-to"
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
                />
              </div>
            </>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            size="floor"
            loading={exporting === "PDF"}
            loadingLabel="Exporting PDF..."
            onClick={() => void handleExport("PDF")}
          >
            <Download size={18} strokeWidth={2.25} aria-hidden="true" />
            Export PDF
          </Button>
          <Button
            variant="secondary"
            size="floor"
            loading={exporting === "XLSX"}
            loadingLabel="Exporting Excel..."
            onClick={() => void handleExport("XLSX")}
          >
            <Table size={18} strokeWidth={2.25} aria-hidden="true" />
            Export Excel
          </Button>
          <Button
            variant="secondary"
            size="floor"
            loading={exporting === "CSV"}
            loadingLabel="Exporting CSV..."
            onClick={() => void handleExport("CSV")}
          >
            <FileSpreadsheet size={18} strokeWidth={2.25} aria-hidden="true" />
            Export CSV
          </Button>
        </div>
      </section>

      {error ? <ErrorBanner message={error} onRetry={() => void loadPreview()} /> : null}

      {exportNotice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--radius-input)] border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)] px-4 py-3 text-sm font-semibold text-[var(--color-sage-text)]"
        >
          <CheckCircle2 size={18} strokeWidth={2.25} aria-hidden="true" />
          <span>{exportNotice}</span>
        </div>
      ) : null}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : preview ? (
        <>
          <section
            aria-label="Report preview summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <div
              data-gsap="report-kpi"
              className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-4"
            >
              <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Rows Included</p>
              <p className="mt-1.5 text-2xl font-bold text-[var(--color-ink)] tabular-nums">
                {preview.totalAttempts}
              </p>
            </div>
            <div
              data-gsap="report-kpi"
              className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-4"
            >
              <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Mean Accuracy</p>
              <p className="mt-1.5 text-2xl font-bold text-[var(--color-primary-text)] tabular-nums">
                {preview.avgAccuracyPct.toFixed(1)}%
              </p>
            </div>
            <div
              data-gsap="report-kpi"
              className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-4"
            >
              <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Mean Duration</p>
              <p className="mt-1.5 text-2xl font-bold text-[var(--color-ink)] tabular-nums">
                {formatDurationMs(preview.avgDurationMs)}
              </p>
            </div>
          </section>

          <section aria-labelledby="report-preview-heading" className="space-y-3">
            <h2
              id="report-preview-heading"
              className="font-display text-lg font-bold text-[var(--color-ink)]"
            >
              Export Preview
            </h2>

            {preview.recentProgress.length === 0 ? (
              <EmptyState
                title="No rows match this report filter"
                description="Broaden your student or activity selection to preview and export progress rows."
                action={
                  <Button
                    variant="secondary"
                    size="floor"
                    onClick={() => {
                      setSelectedStudentId("");
                      setSelectedActivityId("");
                      setDatePreset("ALL");
                      setCustomFrom("");
                      setCustomTo("");
                    }}
                  >
                    Reset Filters
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-ink-muted)]">
                    <tr className="border-b-2 border-[var(--color-border-decorative)]">
                      <th scope="col" className="px-4 py-3">
                        Student
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Activity
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Difficulty
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Score
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Accuracy
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Duration
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Attempted At
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-decorative)]">
                    {preview.recentProgress.map((row) => (
                      <tr key={row.id} className="hover:bg-[var(--color-canvas)]">
                        <td className="px-4 py-3 font-semibold text-[var(--color-ink)]">
                          {studentNameById.get(row.studentProfileId) ?? "Student"}
                        </td>
                        <td className="px-4 py-3">{row.activityTitle}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-[var(--color-ink-muted)]">
                          {row.difficultyLevel}
                        </td>
                        <td className="px-4 py-3 tabular-nums">{row.score}</td>
                        <td className="px-4 py-3 font-semibold text-[var(--color-sage-text)] tabular-nums">
                          {row.accuracyPct.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {formatDurationMs(row.durationMs)}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--color-ink-muted)] tabular-nums">
                          {formatDateTime(row.attemptedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
