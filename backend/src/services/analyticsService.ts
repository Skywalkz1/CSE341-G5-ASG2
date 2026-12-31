import { getProgressAverages, listProgress, type ProgressFilter } from "@bijak-ppdk/database";
import {
  progressRecordSummarySchema,
  teacherAnalyticsResponseSchema,
  type TeacherAnalyticsResponse,
} from "@bijak-ppdk/shared";

export async function getTeacherAnalytics(
  filter: ProgressFilter = {},
  limit = 50,
): Promise<TeacherAnalyticsResponse> {
  const [averages, records] = await Promise.all([
    getProgressAverages(filter),
    listProgress(filter, limit),
  ]);

  return teacherAnalyticsResponseSchema.parse({
    avgAccuracyPct:
      averages.avgAccuracyPct === null ? 0 : Number(averages.avgAccuracyPct.toFixed(1)),
    avgDurationMs: averages.avgDurationMs === null ? 0 : Math.round(averages.avgDurationMs),
    totalAttempts: averages.totalAttempts,
    avgFeedbackLatencyP95Ms:
      averages.avgFeedbackLatencyP95Ms === null
        ? null
        : Number(averages.avgFeedbackLatencyP95Ms.toFixed(1)),
    recentProgress: records.map((record) =>
      progressRecordSummarySchema.parse({
        id: record.id,
        clientRecordId: record.clientRecordId,
        studentProfileId: record.studentProfileId,
        activityId: record.activityId,
        activitySlug: record.activity.slug,
        activityTitle: record.activity.title,
        difficultyLevel: record.difficultyLevel,
        completionStatus: record.completionStatus,
        score: record.score,
        accuracyPct: Number(record.accuracyPct.toFixed(1)),
        attemptsCount: record.attemptsCount,
        durationMs: record.durationMs,
        feedbackLatencyP95Ms:
          record.feedbackLatencyP95Ms === null
            ? null
            : Number(record.feedbackLatencyP95Ms.toFixed(1)),
        attemptedAt: record.attemptedAt.toISOString(),
        syncedAt: record.syncedAt.toISOString(),
      }),
    ),
  });
}
