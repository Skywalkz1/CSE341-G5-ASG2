// @vitest-environment node
import {
  childScheduleResponseSchema,
  offlineSyncResponseSchema,
  submitProgressResponseSchema,
  teacherAnalyticsResponseSchema,
  type AuditLogEntryDTO,
  type Role,
  type UserDTO,
} from "@bijak-ppdk/shared";
import { randomUUID } from "node:crypto";
import type { Express } from "express";
import type pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prepareTestDatabase } from "./helpers/testDatabase";

const API = "/api/v1";
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const ACCOUNTS = {
  ADMIN: { username: "admin_ppdk", password: "Admin@PPDK2026" },
  TEACHER: { username: "cikgu_amina", password: "Teacher@PPDK2026" },
  CHILD: { username: "adam_student", password: "Child@PPDK2026" },
  OTHER_CHILD: { username: "sara_student", password: "Child@PPDK2026" },
} as const;

let app: Express;
let db: pg.Client;
const tokens = {} as Record<Role | "OTHER_CHILD", string>;
const users = {} as Record<Role | "OTHER_CHILD", UserDTO>;

function login(username: string, password: string) {
  return request(app).post(`${API}/auth/login`).send({ username, password });
}

async function latestAudit(action: string): Promise<AuditLogEntryDTO> {
  const res = await request(app)
    .get(`${API}/admin/audit-logs?action=${action}&limit=1`)
    .set("Authorization", `Bearer ${tokens.ADMIN}`);
  expect(res.status).toBe(200);
  return res.body.logs[0];
}

function makeProgressPayload(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    clientRecordId: randomUUID(),
    activitySlug: "sound-matching",
    assignmentId: null,
    difficultyLevel: "EASY",
    completionStatus: "COMPLETED",
    score: 100,
    accuracyPct: 100,
    attemptsCount: 3,
    durationMs: 28000,
    feedbackLatencyP95Ms: 16.5,
    attemptedAt: new Date().toISOString(),
    ...overrides,
  };
}

beforeAll(async () => {
  db = await prepareTestDatabase();
  const { createApp } = await import("../../backend/src/app");
  app = createApp();
  for (const key of ["ADMIN", "TEACHER", "CHILD", "OTHER_CHILD"] as const) {
    const res = await login(ACCOUNTS[key].username, ACCOUNTS[key].password);
    expect(res.status).toBe(200);
    tokens[key] = res.body.token;
    users[key] = res.body.user;
  }
}, 60_000);

afterAll(async () => {
  await db?.end();
  if (app) await (await import("@bijak-ppdk/database")).disconnectDatabase();
});

describe("QA-3: Offline Resilience & Idempotent Sync", () => {
  it("loads child schedule and persists updated sensory preferences", async () => {
    const scheduleRes = await request(app)
      .get(`${API}/child/schedule`)
      .set("Authorization", `Bearer ${tokens.CHILD}`);
    expect(scheduleRes.status).toBe(200);
    const parsedSchedule = childScheduleResponseSchema.parse(scheduleRes.body);
    expect(parsedSchedule.studentProfileId).toBe(users.CHILD.studentProfileId);
    expect(parsedSchedule.assignments.length).toBeGreaterThanOrEqual(1);

    const prefRes = await request(app)
      .patch(`${API}/child/preferences`)
      .set("Authorization", `Bearer ${tokens.CHILD}`)
      .send({ calmMode: true, speechRate: 0.85 });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.preferences).toMatchObject({ calmMode: true, speechRate: 0.85 });

    // Restore default calmMode for Adam
    await request(app)
      .patch(`${API}/child/preferences`)
      .set("Authorization", `Bearer ${tokens.CHILD}`)
      .send({ calmMode: false, speechRate: 0.9 });
  });

  it("enforces 401/403 RBAC and 400/404 validation across Slice 5 endpoints", async () => {
    expect((await request(app).post(`${API}/offline-sync`).send({ records: [] })).status).toBe(401);

    const teacherOffline = await request(app)
      .post(`${API}/offline-sync`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`)
      .send({ records: [makeProgressPayload()] });
    expect(teacherOffline.status).toBe(403);
    expect(await latestAudit("ACCESS_DENIED")).toMatchObject({
      actorRole: "TEACHER",
      targetId: `${API}/offline-sync`,
    });

    const childExport = await request(app)
      .get(`${API}/reports/export?format=CSV`)
      .set("Authorization", `Bearer ${tokens.CHILD}`);
    expect(childExport.status).toBe(403);
    expect(await latestAudit("ACCESS_DENIED")).toMatchObject({
      actorUsername: "adam_student",
      targetId: `${API}/reports/export`,
    });

    const badPayload = await request(app)
      .post(`${API}/progress`)
      .set("Authorization", `Bearer ${tokens.CHILD}`)
      .send({ clientRecordId: "not-a-uuid" });
    expect(badPayload.status).toBe(400);
    expect(badPayload.body.error.code).toBe("VALIDATION_ERROR");

    const missingStudentNotes = await request(app)
      .get(`${API}/teacher/students/${UNKNOWN_ID}/notes`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(missingStudentNotes.status).toBe(404);
    expect(missingStudentNotes.body.error.code).toBe("NOT_FOUND");
  });

  it("submits online progress idempotently by clientRecordId without double-awarding points", async () => {
    const beforeSchedule = await request(app)
      .get(`${API}/child/schedule`)
      .set("Authorization", `Bearer ${tokens.CHILD}`);
    const initialPoints: number = beforeSchedule.body.totalPoints;

    const payload = makeProgressPayload();

    const first = await request(app)
      .post(`${API}/progress`)
      .set("Authorization", `Bearer ${tokens.CHILD}`)
      .send(payload);
    expect(first.status).toBe(201);
    const firstBody = submitProgressResponseSchema.parse(first.body);
    expect(firstBody.status).toBe("CREATED");
    expect(firstBody.award?.pointsEarned).toBeGreaterThan(0);
    const pointsAfterFirst = firstBody.award!.newTotalPoints;
    expect(pointsAfterFirst).toBeGreaterThan(initialPoints);

    // Replay the exact same clientRecordId
    const replay = await request(app)
      .post(`${API}/progress`)
      .set("Authorization", `Bearer ${tokens.CHILD}`)
      .send(payload);
    expect(replay.status).toBe(200);
    const replayBody = submitProgressResponseSchema.parse(replay.body);
    expect(replayBody.status).toBe("ALREADY_SYNCED");
    expect(replayBody.progressRecordId).toBe(firstBody.progressRecordId);
    expect(replayBody.award).toBeNull();

    // Verify 0 duplicate rows and unchanged points
    const { rows } = await db.query(
      "SELECT COUNT(*)::int AS count FROM progress_records WHERE client_record_id = $1",
      [payload.clientRecordId],
    );
    expect(rows[0].count).toBe(1);

    const afterSchedule = await request(app)
      .get(`${API}/child/schedule`)
      .set("Authorization", `Bearer ${tokens.CHILD}`);
    expect(afterSchedule.body.totalPoints).toBe(pointsAfterFirst);
  });

  it("synchronises offline batches idempotently with zero duplicates on replay and logs audit event", async () => {
    const recordA = makeProgressPayload({ activitySlug: "sound-matching", score: 95 });
    const recordB = makeProgressPayload({ activitySlug: "daily-living", score: 90 });

    const firstSync = await request(app)
      .post(`${API}/offline-sync`)
      .set("Authorization", `Bearer ${tokens.CHILD}`)
      .send({ records: [recordA, recordB] });

    expect(firstSync.status).toBe(200);
    const firstParsed = offlineSyncResponseSchema.parse(firstSync.body);
    expect(firstParsed.summary.syncedCount).toBe(2);
    expect(firstParsed.summary.alreadySyncedCount).toBe(0);
    expect(firstParsed.summary.failedCount).toBe(0);
    const pointsAfterFirstSync = firstParsed.summary.newTotalPoints;

    expect(await latestAudit("OFFLINE_SYNC_COMPLETED")).toMatchObject({
      actorUsername: "adam_student",
      action: "OFFLINE_SYNC_COMPLETED",
    });

    // Replay the exact same batch — must deduplicate both records and keep points identical
    const secondSync = await request(app)
      .post(`${API}/offline-sync`)
      .set("Authorization", `Bearer ${tokens.CHILD}`)
      .send({ records: [recordA, recordB] });

    expect(secondSync.status).toBe(200);
    const secondParsed = offlineSyncResponseSchema.parse(secondSync.body);
    expect(secondParsed.summary.syncedCount).toBe(0);
    expect(secondParsed.summary.alreadySyncedCount).toBe(2);
    expect(secondParsed.summary.failedCount).toBe(0);
    expect(secondParsed.summary.newTotalPoints).toBe(pointsAfterFirstSync);

    const { rows } = await db.query(
      "SELECT COUNT(*)::int AS count FROM progress_records WHERE client_record_id = ANY($1::uuid[])",
      [[recordA.clientRecordId, recordB.clientRecordId]],
    );
    expect(rows[0].count).toBe(2);

    // Cross-student replay must be rejected with 403 and logged as ACCESS_DENIED
    const crossReplay = await request(app)
      .post(`${API}/offline-sync`)
      .set("Authorization", `Bearer ${tokens.OTHER_CHILD}`)
      .send({ records: [recordA] });
    expect(crossReplay.status).toBe(403);
    expect(await latestAudit("ACCESS_DENIED")).toMatchObject({
      actorUsername: "sara_student",
      action: "ACCESS_DENIED",
    });
  });

  it("exposes synced progress on Teacher Analytics, supports assignments/notes, and exports PDF & CSV reports", async () => {
    const studentsRes = await request(app)
      .get(`${API}/teacher/students`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(studentsRes.status).toBe(200);
    expect(studentsRes.body.students.length).toBeGreaterThanOrEqual(2);

    const analyticsRes = await request(app)
      .get(`${API}/teacher/analytics?studentProfileId=${users.CHILD.studentProfileId}`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(analyticsRes.status).toBe(200);
    const parsedAnalytics = teacherAnalyticsResponseSchema.parse(analyticsRes.body);
    expect(parsedAnalytics.totalAttempts).toBeGreaterThanOrEqual(3);

    // Create & read teacher note
    const noteRes = await request(app)
      .post(`${API}/teacher/students/${users.CHILD.studentProfileId}/notes`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`)
      .send({ content: "Completed offline activities smoothly." });
    expect(noteRes.status).toBe(201);
    expect(noteRes.body.note.content).toBe("Completed offline activities smoothly.");
    expect(await latestAudit("NOTE_CREATED")).toMatchObject({ action: "NOTE_CREATED" });

    // Create, reorder, and delete an assignment
    const activitiesRes = await request(app)
      .get(`${API}/activities`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(activitiesRes.status).toBe(200);
    const firstActivityId: string = activitiesRes.body.activities[0].id;

    const assignRes = await request(app)
      .post(`${API}/teacher/assignments`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`)
      .send({
        studentProfileId: users.CHILD.studentProfileId,
        activityId: firstActivityId,
        difficultyLevel: "MEDIUM",
        scheduleOrder: 99,
      });
    expect(assignRes.status).toBe(201);
    const createdAssignmentId: string = assignRes.body.assignment.assignmentId;
    expect(await latestAudit("ACTIVITY_ASSIGNED")).toMatchObject({ action: "ACTIVITY_ASSIGNED" });

    const scheduleRes = await request(app)
      .get(`${API}/teacher/schedules/${users.CHILD.studentProfileId}`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(scheduleRes.status).toBe(200);
    const ids: string[] = scheduleRes.body.assignments.map(
      (a: { assignmentId: string }) => a.assignmentId,
    );

    const reorderRes = await request(app)
      .patch(`${API}/teacher/schedules/${users.CHILD.studentProfileId}/reorder`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`)
      .send({ orderedAssignmentIds: [...ids].reverse() });
    expect(reorderRes.status).toBe(200);
    expect(await latestAudit("SCHEDULE_REORDERED")).toMatchObject({ action: "SCHEDULE_REORDERED" });

    const deleteRes = await request(app)
      .delete(`${API}/teacher/assignments/${createdAssignmentId}`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body).toEqual({ deleted: true });

    // CSV export
    const csvRes = await request(app)
      .get(`${API}/reports/export?format=CSV&studentProfileId=${users.CHILD.studentProfileId}`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.text).toContain("Student,Activity,Difficulty,Status");

    // PDF export
    const pdfRes = await request(app)
      .get(`${API}/reports/export?format=PDF&studentProfileId=${users.CHILD.studentProfileId}`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers["content-type"]).toContain("application/pdf");
    expect(pdfRes.body.subarray(0, 5).toString("utf8")).toBe("%PDF-");
    expect(await latestAudit("REPORT_EXPORTED")).toMatchObject({ action: "REPORT_EXPORTED" });
  });
});
