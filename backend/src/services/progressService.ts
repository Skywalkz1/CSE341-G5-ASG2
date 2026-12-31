import {
  createProgressOnce,
  createRewardAward,
  findActivityBySlug,
  findRewardByCode,
  findStudentByUserId,
  markAssignmentCompleted,
  withTransaction,
} from "@bijak-ppdk/database";
import {
  submitProgressResponseSchema,
  type SubmitProgressRequest,
  type SubmitProgressResponse,
  type UserDTO,
} from "@bijak-ppdk/shared";
import { recordAudit } from "../authentication/auditLogger.js";
import { HttpError } from "../httpError.js";

const DEFAULT_ACTIVITY_REWARD_CODE = "gold_star";

/**
 * Records a child's activity attempt idempotently by clientRecordId.
 * Replays return ALREADY_SYNCED without double-awarding points.
 */
export async function submitProgress(
  actor: UserDTO,
  input: SubmitProgressRequest,
  ipAddress: string | null,
): Promise<SubmitProgressResponse> {
  const outcome = await withTransaction(async (tx) => {
    const student = await findStudentByUserId(actor.id, tx);
    if (!student) {
      throw new HttpError(404, "NOT_FOUND", "Student profile not found.");
    }

    const activity = await findActivityBySlug(input.activitySlug, tx);
    if (!activity || !activity.isActive) {
      throw new HttpError(404, "NOT_FOUND", `Activity '${input.activitySlug}' not found.`);
    }

    const { record, created } = await createProgressOnce(
      {
        clientRecordId: input.clientRecordId,
        studentProfileId: student.id,
        activityId: activity.id,
        assignmentId: input.assignmentId,
        difficultyLevel: input.difficultyLevel,
        completionStatus: input.completionStatus,
        score: input.score,
        accuracyPct: input.accuracyPct,
        attemptsCount: input.attemptsCount,
        durationMs: input.durationMs,
        feedbackLatencyP95Ms: input.feedbackLatencyP95Ms,
        attemptedAt: new Date(input.attemptedAt),
      },
      tx,
    );

    if (!created) {
      if (record.studentProfileId !== student.id) {
        return { kind: "CROSS_STUDENT_REPLAY" as const, recordId: record.id };
      }
      return {
        kind: "OK" as const,
        response: submitProgressResponseSchema.parse({
          status: "ALREADY_SYNCED",
          progressRecordId: record.id,
          award: null,
        }),
      };
    }

    let award: SubmitProgressResponse["award"] = null;
    if (input.completionStatus === "COMPLETED") {
      if (input.assignmentId) {
        await markAssignmentCompleted(input.assignmentId, student.id, tx);
      }

      const defaultReward = await findRewardByCode(DEFAULT_ACTIVITY_REWARD_CODE, tx);
      if (defaultReward) {
        const pointsEarned = activity.defaultPoints;
        const { newTotalPoints } = await createRewardAward(
          {
            studentProfileId: student.id,
            rewardId: defaultReward.id,
            progressRecordId: record.id,
            pointsEarned,
          },
          tx,
        );
        award = {
          rewardTitle: defaultReward.title,
          rewardType: defaultReward.rewardType,
          pointsEarned,
          newTotalPoints,
        };
      }
    }

    return {
      kind: "OK" as const,
      response: submitProgressResponseSchema.parse({
        status: "CREATED",
        progressRecordId: record.id,
        award,
      }),
    };
  });

  if (outcome.kind === "CROSS_STUDENT_REPLAY") {
    // Recorded outside the rolled-back/read-only path so the security denial persists.
    await recordAudit({
      actor,
      action: "ACCESS_DENIED",
      targetType: "PROGRESS",
      targetId: outcome.recordId,
      metadata: { reason: "CLIENT_RECORD_ID_OWNED_BY_OTHER_STUDENT" },
      ipAddress,
    });
    throw new HttpError(403, "FORBIDDEN", "You are not permitted to access another student's records.");
  }

  return outcome.response;
}
