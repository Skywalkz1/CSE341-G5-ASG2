import type { CompletionStatus, DifficultyLevel } from "@bijak-ppdk/shared";
import type { Prisma } from "@prisma/client";
import { prismaClient, type DbClient } from "../models/prismaClient.js";

export interface CreateProgressInput {
  clientRecordId: string;
  studentProfileId: string;
  activityId: string;
  assignmentId: string | null;
  difficultyLevel: DifficultyLevel;
  completionStatus: CompletionStatus;
  score: number;
  accuracyPct: number;
  attemptsCount: number;
  durationMs: number;
  feedbackLatencyP95Ms: number | null;
  attemptedAt: Date;
}

export interface ProgressFilter {
  studentProfileId?: string;
  activityId?: string;
  from?: Date;
  to?: Date;
}

export function findProgressByClientRecordId(clientRecordId: string, db: DbClient = prismaClient) {
  return db.progressRecord.findUnique({ where: { clientRecordId }, include: { activity: true } });
}

/**
 * Idempotent insert keyed on clientRecordId. `created` is false on a replay, so the
 * caller knows not to award points twice. On a replay, check that
 * `record.studentProfileId` belongs to the signed-in child before returning it.
 */
export async function createProgressOnce(input: CreateProgressInput, db: DbClient = prismaClient) {
  const inserted = await db.progressRecord.createManyAndReturn({
    data: [input],
    skipDuplicates: true,
    select: { id: true },
  });
  const record = await db.progressRecord.findUniqueOrThrow({
    where: { clientRecordId: input.clientRecordId },
    include: { activity: true },
  });
  return { record, created: inserted.length > 0 };
}

export function listProgress(filter: ProgressFilter = {}, limit = 50, db: DbClient = prismaClient) {
  return db.progressRecord.findMany({
    where: toWhere(filter),
    include: { activity: true },
    orderBy: { attemptedAt: "desc" },
    take: limit,
  });
}

export async function getProgressAverages(
  filter: ProgressFilter = {},
  db: DbClient = prismaClient,
) {
  const result = await db.progressRecord.aggregate({
    where: toWhere(filter),
    _count: { _all: true },
    _avg: { accuracyPct: true, durationMs: true, feedbackLatencyP95Ms: true },
  });
  return {
    totalAttempts: result._count._all,
    avgAccuracyPct: result._avg.accuracyPct,
    avgDurationMs: result._avg.durationMs,
    avgFeedbackLatencyP95Ms: result._avg.feedbackLatencyP95Ms,
  };
}

export function countCompletedProgress(
  studentProfileId: string,
  db: DbClient = prismaClient,
): Promise<number> {
  return db.progressRecord.count({ where: { studentProfileId, completionStatus: "COMPLETED" } });
}

function toWhere(filter: ProgressFilter): Prisma.ProgressRecordWhereInput {
  const attemptedAt: Prisma.DateTimeFilter | undefined =
    filter.from || filter.to
      ? {
          ...(filter.from ? { gte: filter.from } : {}),
          ...(filter.to ? { lte: filter.to } : {}),
        }
      : undefined;

  return {
    studentProfileId: filter.studentProfileId,
    activityId: filter.activityId,
    ...(attemptedAt ? { attemptedAt } : {}),
  };
}
