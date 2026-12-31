import {
  createRewardAward,
  findRewardByCode,
  findRewardById,
  findStudentById,
  findStudentByUserId,
  listRewardAwards,
  listRewards,
  withTransaction,
  type DbClient,
} from "@bijak-ppdk/database";
import {
  childRewardsResponseSchema,
  rewardAwardSchema,
  rewardItemSchema,
  type ChildRewardsResponse,
  type GrantRewardRequest,
  type RewardAwardDTO,
  type RewardItemDTO,
  type RewardType,
  type UserDTO,
} from "@bijak-ppdk/shared";
import { recordAudit } from "../authentication/auditLogger.js";
import { HttpError } from "../httpError.js";

type RewardRow = Awaited<ReturnType<typeof listRewards>>[number];
type RewardAwardRow = Awaited<ReturnType<typeof listRewardAwards>>[number];

function toRewardItemDto(reward: RewardRow): RewardItemDTO {
  return rewardItemSchema.parse({
    id: reward.id,
    code: reward.code,
    title: reward.title,
    rewardType: reward.rewardType,
    pointValue: reward.pointValue,
    iconKey: reward.iconKey,
    isActive: reward.isActive,
  });
}

function toRewardAwardDto(row: RewardAwardRow): RewardAwardDTO {
  return rewardAwardSchema.parse({
    awardId: row.id,
    pointsEarned: row.pointsEarned,
    awardedAt: row.awardedAt.toISOString(),
    reward: toRewardItemDto(row.reward),
  });
}

export async function getChildRewards(user: UserDTO): Promise<ChildRewardsResponse> {
  const student = await findStudentByUserId(user.id);
  if (!student) {
    throw new HttpError(404, "NOT_FOUND", "Student profile not found.");
  }

  const awards = await listRewardAwards(student.id);
  return childRewardsResponseSchema.parse({
    totalPoints: student.totalPoints,
    awards: awards.map(toRewardAwardDto),
  });
}

export async function getRewardCatalogue(): Promise<RewardItemDTO[]> {
  const rewards = await listRewards();
  return rewards.map(toRewardItemDto);
}

export async function listRewardAwardsForStudent(
  studentProfileId: string,
): Promise<RewardAwardDTO[]> {
  const awards = await listRewardAwards(studentProfileId);
  return awards.map(toRewardAwardDto);
}

/** Manually grants a reward, updates student total points, and writes the audit log atomically. */
export async function grantRewardToStudent(
  request: GrantRewardRequest,
  actor: UserDTO,
  ipAddress: string | null,
): Promise<{ award: RewardAwardDTO; newTotalPoints: number }> {
  return withTransaction(async (tx) => {
    const student = await findStudentById(request.studentProfileId, tx);
    if (!student || student.user.role !== "CHILD") {
      throw new HttpError(404, "NOT_FOUND", "Student not found.");
    }

    const reward = await findRewardById(request.rewardId, tx);
    if (!reward || !reward.isActive) {
      throw new HttpError(404, "NOT_FOUND", "Reward not found.");
    }

    const created = await createRewardAward(
      {
        studentProfileId: student.id,
        rewardId: reward.id,
        pointsEarned: reward.pointValue,
        awardedByTeacherId: actor.id,
      },
      tx,
    );

    await recordAudit(
      {
        actor,
        action: "REWARD_MANAGED",
        targetType: "REWARD_AWARD",
        targetId: created.award.id,
        metadata: {
          studentProfileId: student.id,
          rewardId: reward.id,
          rewardCode: reward.code,
          pointsEarned: reward.pointValue,
        },
        ipAddress,
      },
      tx,
    );

    return {
      award: toRewardAwardDto(created.award),
      newTotalPoints: created.newTotalPoints,
    };
  });
}

/** Activity-agnostic helper for Slice 5 progress/offline-sync services. */
export async function awardActivityCompletionReward(
  params: {
    studentProfileId: string;
    progressRecordId: string;
    pointsOverride?: number;
  },
  db?: DbClient,
): Promise<{
  rewardTitle: string;
  rewardType: RewardType;
  pointsEarned: number;
  newTotalPoints: number;
} | null> {
  const run = async (tx: DbClient) => {
    let reward = await findRewardByCode("gold_star", tx);
    if (!reward || !reward.isActive) {
      const activeRewards = await listRewards(tx);
      reward = activeRewards[0] ?? null;
    }
    if (!reward) return null;

    const pointsEarned =
      params.pointsOverride !== undefined && params.pointsOverride > 0
        ? params.pointsOverride
        : reward.pointValue;

    const created = await createRewardAward(
      {
        studentProfileId: params.studentProfileId,
        rewardId: reward.id,
        pointsEarned,
        progressRecordId: params.progressRecordId,
      },
      tx,
    );

    return {
      rewardTitle: reward.title,
      rewardType: reward.rewardType,
      pointsEarned,
      newTotalPoints: created.newTotalPoints,
    };
  };

  return db ? run(db) : withTransaction(run);
}
