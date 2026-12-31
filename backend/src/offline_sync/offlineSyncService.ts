import { findStudentByUserId } from "@bijak-ppdk/database";
import {
  offlineSyncResponseSchema,
  type OfflineSyncResponse,
  type SubmitProgressRequest,
  type UserDTO,
} from "@bijak-ppdk/shared";
import { recordAudit } from "../authentication/auditLogger.js";
import { HttpError } from "../httpError.js";
import { submitProgress } from "../services/progressService.js";

/**
 * Processes an offline-queued batch of progress records idempotently by clientRecordId.
 * Replays are deduplicated cleanly without double-awarding points.
 */
export async function synchroniseOfflineBatch(
  actor: UserDTO,
  records: SubmitProgressRequest[],
  ipAddress: string | null,
): Promise<OfflineSyncResponse> {
  const results: OfflineSyncResponse["results"] = [];
  let syncedCount = 0;
  let alreadySyncedCount = 0;
  let failedCount = 0;

  for (const record of records) {
    try {
      const outcome = await submitProgress(actor, record, ipAddress);
      if (outcome.status === "CREATED") {
        syncedCount += 1;
        results.push({
          clientRecordId: record.clientRecordId,
          status: "SYNCED",
          progressRecordId: outcome.progressRecordId,
          pointsEarned: outcome.award?.pointsEarned ?? 0,
        });
      } else {
        alreadySyncedCount += 1;
        results.push({
          clientRecordId: record.clientRecordId,
          status: "ALREADY_SYNCED",
          progressRecordId: outcome.progressRecordId,
          pointsEarned: 0,
        });
      }
    } catch (error) {
      if (error instanceof HttpError && error.status === 403) {
        throw error;
      }
      failedCount += 1;
      results.push({
        clientRecordId: record.clientRecordId,
        status: "FAILED",
        error: error instanceof Error ? error.message : "Failed to sync progress record.",
      });
    }
  }

  const student = await findStudentByUserId(actor.id);
  const newTotalPoints = student?.totalPoints ?? 0;

  await recordAudit({
    actor,
    action: "OFFLINE_SYNC_COMPLETED",
    targetType: "PROGRESS",
    targetId: student?.id ?? null,
    metadata: {
      totalRecords: records.length,
      syncedCount,
      alreadySyncedCount,
      failedCount,
    },
    ipAddress,
  });

  return offlineSyncResponseSchema.parse({
    results,
    summary: {
      syncedCount,
      alreadySyncedCount,
      failedCount,
      newTotalPoints,
    },
  });
}
