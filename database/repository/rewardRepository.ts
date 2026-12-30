import { prismaClient, type DbClient } from "../models/prismaClient.js";
import { joinTransaction } from "./transaction.js";

export function listRewards(db: DbClient = prismaClient) {
  return db.reward.findMany({ where: { isActive: true }, orderBy: { pointValue: "asc" } });
}

export function findRewardById(id: string, db: DbClient = prismaClient) {
  return db.reward.findUnique({ where: { id } });
}

export function findRewardByCode(code: string, db: DbClient = prismaClient) {
  return db.reward.findUnique({ where: { code } });
}

export function listRewardAwards(studentProfileId: string, db: DbClient = prismaClient) {
  return db.rewardAward.findMany({
    where: { studentProfileId },
    include: { reward: true },
    orderBy: { awardedAt: "desc" },
  });
}

export interface CreateRewardAwardInput {
  studentProfileId: string;
  rewardId: string;
  pointsEarned: number;
  progressRecordId?: string;
  awardedByTeacherId?: string;
}

/** Saves the award and adds its points to the student's total in one transaction. */
export function createRewardAward(input: CreateRewardAwardInput, db: DbClient = prismaClient) {
  return joinTransaction(db, async (tx) => {
    const award = await tx.rewardAward.create({ data: input, include: { reward: true } });
    const student = await tx.studentProfile.update({
      where: { id: input.studentProfileId },
      data: { totalPoints: { increment: input.pointsEarned } },
      select: { totalPoints: true },
    });
    return { award, newTotalPoints: student.totalPoints };
  });
}
