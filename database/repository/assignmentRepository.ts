import type { DifficultyLevel } from "@bijak-ppdk/shared";
import { prismaClient, type DbClient } from "../models/prismaClient.js";
import { joinTransaction } from "./transaction.js";

export function listAssignments(studentProfileId: string, db: DbClient = prismaClient) {
  return db.activityAssignment.findMany({
    where: { studentProfileId },
    include: { activity: true },
    orderBy: [{ scheduleOrder: "asc" }, { createdAt: "asc" }],
  });
}

export function findAssignmentById(id: string, db: DbClient = prismaClient) {
  return db.activityAssignment.findUnique({ where: { id }, include: { activity: true } });
}

export interface CreateAssignmentInput {
  studentProfileId: string;
  visualScheduleId: string;
  activityId: string;
  assignedByTeacherId: string;
  difficultyLevel: DifficultyLevel;
  scheduleOrder: number;
}

export function createAssignment(input: CreateAssignmentInput, db: DbClient = prismaClient) {
  return db.activityAssignment.create({ data: input, include: { activity: true } });
}

/** Returns false, changing nothing, unless the ids are exactly this student's assignments. */
export function reorderAssignments(
  studentProfileId: string,
  orderedAssignmentIds: string[],
  db: DbClient = prismaClient,
): Promise<boolean> {
  return joinTransaction(db, async (tx) => {
    const current = await tx.activityAssignment.findMany({
      where: { studentProfileId },
      select: { id: true },
    });
    const requested = new Set(orderedAssignmentIds);
    const isExactMatch =
      requested.size === orderedAssignmentIds.length &&
      requested.size === current.length &&
      current.every((assignment) => requested.has(assignment.id));
    if (!isExactMatch) return false;

    for (const [index, id] of orderedAssignmentIds.entries()) {
      await tx.activityAssignment.update({ where: { id }, data: { scheduleOrder: index + 1 } });
    }
    return true;
  });
}

/** Scoped to the student, so a child cannot complete another child's assignment. */
export async function markAssignmentCompleted(
  assignmentId: string,
  studentProfileId: string,
  db: DbClient = prismaClient,
): Promise<boolean> {
  const result = await db.activityAssignment.updateMany({
    where: { id: assignmentId, studentProfileId },
    data: { isCompleted: true },
  });
  return result.count > 0;
}

export async function deleteAssignment(id: string, db: DbClient = prismaClient): Promise<boolean> {
  const result = await db.activityAssignment.deleteMany({ where: { id } });
  return result.count > 0;
}
