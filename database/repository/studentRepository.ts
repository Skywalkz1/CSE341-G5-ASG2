import type { LearningPreferencesDTO } from "@bijak-ppdk/shared";
import type { Prisma } from "@prisma/client";
import { prismaClient, type DbClient } from "../models/prismaClient.js";
import { joinTransaction } from "./transaction.js";

const studentInclude = {
  user: { select: { id: true, username: true, fullName: true, role: true, isActive: true } },
  preferences: true,
  visualSchedule: true,
} satisfies Prisma.StudentProfileInclude;

export type StudentWithDetails = Prisma.StudentProfileGetPayload<{
  include: typeof studentInclude;
}>;

/**
 * Gives a CHILD account its StudentProfile, LearningPreferences and VisualSchedule.
 * Safe to call again: anything that already exists is kept.
 */
export function ensureStudentWorkspace(
  userId: string,
  db: DbClient = prismaClient,
): Promise<{ studentProfileId: string }> {
  return joinTransaction(db, async (tx) => {
    const profile = await tx.studentProfile.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
    const owner = { studentProfileId: profile.id };
    await tx.learningPreferences.upsert({ where: owner, create: owner, update: {} });
    await tx.visualSchedule.upsert({ where: owner, create: owner, update: {} });
    return owner;
  });
}

export function findStudentByUserId(
  userId: string,
  db: DbClient = prismaClient,
): Promise<StudentWithDetails | null> {
  return db.studentProfile.findUnique({ where: { userId }, include: studentInclude });
}

export function findStudentById(
  studentProfileId: string,
  db: DbClient = prismaClient,
): Promise<StudentWithDetails | null> {
  return db.studentProfile.findUnique({
    where: { id: studentProfileId },
    include: studentInclude,
  });
}

/** Lists students whose account currently has the CHILD role. */
export function listStudents(db: DbClient = prismaClient): Promise<StudentWithDetails[]> {
  return db.studentProfile.findMany({
    where: { user: { role: "CHILD" } },
    include: studentInclude,
    orderBy: { user: { fullName: "asc" } },
  });
}

export function updateLearningPreferences(
  studentProfileId: string,
  changes: Partial<LearningPreferencesDTO>,
  db: DbClient = prismaClient,
) {
  return db.learningPreferences.update({ where: { studentProfileId }, data: changes });
}
