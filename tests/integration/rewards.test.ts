// @vitest-environment node
import {
  childRewardsResponseSchema,
  type AuditLogEntryDTO,
  type RewardItemDTO,
} from "@bijak-ppdk/shared";
import type { Express } from "express";
import type pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prepareTestDatabase } from "./helpers/testDatabase";

const API = "/api/v1";
const ADAM_PROFILE_ID = "33333333-3333-4333-9333-333333333331";
const SARA_PROFILE_ID = "44444444-4444-4444-9444-444444444441";
const SOUND_ACTIVITY_ID = "55555555-5555-4555-8555-555555555501";
const MONEY_SMART_REWARD_ID = "66666666-6666-4666-8666-666666666604";
const GOLD_STAR_REWARD_ID = "66666666-6666-4666-8666-666666666601";
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

let app: Express;
let db: pg.Client;
const tokens: Record<"ADMIN" | "TEACHER" | "ADAM" | "SARA", string> = {
  ADMIN: "",
  TEACHER: "",
  ADAM: "",
  SARA: "",
};

function login(username: string, password: string) {
  return request(app).post(`${API}/auth/login`).send({ username, password });
}

function get(path: string, token?: string) {
  const req = request(app).get(`${API}${path}`);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
}

async function latestAudit(action: string): Promise<AuditLogEntryDTO> {
  const res = await get(`/admin/audit-logs?action=${action}&limit=1`, tokens.ADMIN);
  expect(res.status).toBe(200);
  return res.body.logs[0];
}

beforeAll(async () => {
  db = await prepareTestDatabase();
  const { createApp } = await import("../../backend/src/app");
  app = createApp();
  const logins: [keyof typeof tokens, string, string][] = [
    ["ADMIN", "admin_ppdk", "Admin@PPDK2026"],
    ["TEACHER", "cikgu_amina", "Teacher@PPDK2026"],
    ["ADAM", "adam_student", "Child@PPDK2026"],
    ["SARA", "sara_student", "Child@PPDK2026"],
  ];
  for (const [key, username, password] of logins) {
    const res = await login(username, password);
    expect(res.status).toBe(200);
    tokens[key] = res.body.token;
  }
}, 60_000);

afterAll(async () => {
  await db?.end();
  if (app) await (await import("@bijak-ppdk/database")).disconnectDatabase();
});

describe("Slice 4: child rewards", () => {
  it("returns seeded rewards strictly scoped to each authenticated child", async () => {
    const adamRes = await get("/child/rewards", tokens.ADAM);
    expect(adamRes.status).toBe(200);
    const adamBody = childRewardsResponseSchema.parse(adamRes.body);
    expect(adamBody.totalPoints).toBe(40);
    expect(adamBody.awards).toHaveLength(2);
    expect(adamBody.awards[0]?.reward.code).toBe("listening_owl_sticker");
    expect(adamBody.awards[1]?.reward.code).toBe("gold_star");

    const saraRes = await get("/child/rewards", tokens.SARA);
    expect(saraRes.status).toBe(200);
    const saraBody = childRewardsResponseSchema.parse(saraRes.body);
    expect(saraBody.totalPoints).toBe(50);
    expect(saraBody.awards).toHaveLength(2);
    expect(saraBody.awards[0]?.reward.code).toBe("routine_helper_badge");
    expect(saraBody.awards[1]?.reward.code).toBe("calm_explorer_badge");
  });

  it("enforces 401 without token and 403 + ACCESS_DENIED for non-CHILD roles", async () => {
    expect((await get("/child/rewards")).status).toBe(401);

    for (const [role, token] of [
      ["TEACHER", tokens.TEACHER],
      ["ADMIN", tokens.ADMIN],
    ] as const) {
      const res = await get("/child/rewards", token);
      expect(res.status).toBe(403);
      expect(await latestAudit("ACCESS_DENIED")).toMatchObject({
        actorRole: role,
        targetType: "ROUTE",
        targetId: `${API}/child/rewards`,
      });
    }
  });
});

describe("Slice 4: teacher reward catalogue and awarding", () => {
  it("returns all 5 active rewards sorted by pointValue ascending for TEACHER and ADMIN", async () => {
    for (const token of [tokens.TEACHER, tokens.ADMIN]) {
      const res = await get("/teacher/rewards", token);
      expect(res.status).toBe(200);
      const rewards = res.body.rewards as RewardItemDTO[];
      expect(rewards).toHaveLength(5);
      expect(rewards.map((r) => r.pointValue)).toEqual([10, 15, 15, 20, 25]);
    }
  });

  it("blocks CHILD from listing rewards with 403 + ACCESS_DENIED", async () => {
    const res = await get("/teacher/rewards", tokens.ADAM);
    expect(res.status).toBe(403);
    expect(await latestAudit("ACCESS_DENIED")).toMatchObject({
      actorUsername: "adam_student",
      targetId: `${API}/teacher/rewards`,
    });
  });

  it("lets TEACHER grant a reward, updates child points, and logs REWARD_MANAGED", async () => {
    const res = await request(app)
      .post(`${API}/teacher/rewards/award`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`)
      .send({ studentProfileId: ADAM_PROFILE_ID, rewardId: MONEY_SMART_REWARD_ID });

    expect(res.status).toBe(201);
    expect(res.body.newTotalPoints).toBe(55);
    expect(res.body.award).toMatchObject({
      pointsEarned: 15,
      reward: { code: "money_smart_sticker", rewardType: "STICKER" },
    });

    const adamAfter = await get("/child/rewards", tokens.ADAM);
    expect(adamAfter.status).toBe(200);
    expect(adamAfter.body.totalPoints).toBe(55);
    expect(adamAfter.body.awards[0]?.reward.code).toBe("money_smart_sticker");

    expect(await latestAudit("REWARD_MANAGED")).toMatchObject({
      actorUsername: "cikgu_amina",
      targetType: "REWARD_AWARD",
      targetId: res.body.award.awardId,
      metadata: {
        studentProfileId: ADAM_PROFILE_ID,
        rewardId: MONEY_SMART_REWARD_ID,
        rewardCode: "money_smart_sticker",
        pointsEarned: 15,
      },
    });
  });

  it("lets ADMIN grant a reward and logs REWARD_MANAGED", async () => {
    const res = await request(app)
      .post(`${API}/teacher/rewards/award`)
      .set("Authorization", `Bearer ${tokens.ADMIN}`)
      .send({ studentProfileId: SARA_PROFILE_ID, rewardId: GOLD_STAR_REWARD_ID });

    expect(res.status).toBe(201);
    expect(res.body.newTotalPoints).toBe(60);
    expect(await latestAudit("REWARD_MANAGED")).toMatchObject({
      actorUsername: "admin_ppdk",
      targetType: "REWARD_AWARD",
      targetId: res.body.award.awardId,
    });
  });

  it("blocks CHILD from awarding rewards without changing total points", async () => {
    const res = await request(app)
      .post(`${API}/teacher/rewards/award`)
      .set("Authorization", `Bearer ${tokens.ADAM}`)
      .send({ studentProfileId: ADAM_PROFILE_ID, rewardId: GOLD_STAR_REWARD_ID });

    expect(res.status).toBe(403);
    expect(await latestAudit("ACCESS_DENIED")).toMatchObject({
      actorUsername: "adam_student",
      targetId: `${API}/teacher/rewards/award`,
    });

    const adamAfter = await get("/child/rewards", tokens.ADAM);
    expect(adamAfter.body.totalPoints).toBe(55);
  });

  it("validates payloads (400) and rejects unknown student or reward (404)", async () => {
    const invalid = await request(app)
      .post(`${API}/teacher/rewards/award`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`)
      .send({ studentProfileId: "not-a-uuid", rewardId: "also-bad" });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");

    const missingStudent = await request(app)
      .post(`${API}/teacher/rewards/award`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`)
      .send({ studentProfileId: UNKNOWN_ID, rewardId: GOLD_STAR_REWARD_ID });
    expect(missingStudent.status).toBe(404);
    expect(missingStudent.body.error.code).toBe("NOT_FOUND");

    const missingReward = await request(app)
      .post(`${API}/teacher/rewards/award`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`)
      .send({ studentProfileId: ADAM_PROFILE_ID, rewardId: UNKNOWN_ID });
    expect(missingReward.status).toBe(404);
    expect(missingReward.body.error.code).toBe("NOT_FOUND");
  });
});

describe("Slice 4: awardActivityCompletionReward", () => {
  it("awards Gold Star linked to progressRecordId and increments total_points transactionally", async () => {
    const { createProgressOnce, withTransaction } = await import("@bijak-ppdk/database");
    const { awardActivityCompletionReward } =
      await import("../../backend/src/services/rewardService");

    const before = await get("/child/rewards", tokens.ADAM);
    const startingPoints = before.body.totalPoints as number;
    const clientRecordId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

    const result = await withTransaction(async (tx) => {
      const { record, created } = await createProgressOnce(
        {
          clientRecordId,
          studentProfileId: ADAM_PROFILE_ID,
          activityId: SOUND_ACTIVITY_ID,
          assignmentId: null,
          difficultyLevel: "EASY",
          completionStatus: "COMPLETED",
          score: 100,
          accuracyPct: 100,
          attemptsCount: 3,
          durationMs: 30000,
          feedbackLatencyP95Ms: 12.5,
          attemptedAt: new Date("2026-12-30T10:00:00.000Z"),
        },
        tx,
      );
      expect(created).toBe(true);
      const award = await awardActivityCompletionReward(
        { studentProfileId: ADAM_PROFILE_ID, progressRecordId: record.id },
        tx,
      );
      return { recordId: record.id, award };
    });

    expect(result.award).toEqual({
      rewardTitle: "Gold Star",
      rewardType: "STAR",
      pointsEarned: 10,
      newTotalPoints: startingPoints + 10,
    });

    const { rows } = await db.query(
      "SELECT progress_record_id, points_earned FROM reward_awards WHERE progress_record_id = $1",
      [result.recordId],
    );
    expect(rows).toEqual([{ progress_record_id: result.recordId, points_earned: 10 }]);

    const profileRows = await db.query("SELECT total_points FROM student_profiles WHERE id = $1", [
      ADAM_PROFILE_ID,
    ]);
    expect(profileRows.rows[0].total_points).toBe(startingPoints + 10);
  });
});
