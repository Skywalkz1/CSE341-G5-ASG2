import {
  auditLogsResponseSchema,
  authMeResponseSchema,
  childRewardsResponseSchema,
  childScheduleResponseSchema,
  learningActivitySchema,
  loginResponseSchema,
  offlineSyncResponseSchema,
  rewardItemSchema,
  scheduleAssignmentSchema,
  submitProgressResponseSchema,
  teacherAnalyticsResponseSchema,
  teacherNoteSchema,
  teacherStudentSummarySchema,
  userDtoSchema,
} from "@bijak-ppdk/shared";
import { beforeEach, describe, expect, it } from "vitest";
import { ApiError } from "./apiClient";
import { mockApi, resetMockApiState } from "./mockApi";

describe("mockApi contract compliance", () => {
  beforeEach(() => {
    resetMockApiState();
  });

  it("authenticates all 4 canonical personas without exposing passwordHash and rejects bad credentials", async () => {
    const adam = loginResponseSchema.parse(
      await mockApi.login({ username: "adam_student", password: "Child@PPDK2026" }),
    );
    expect(adam.user.role).toBe("CHILD");
    expect("passwordHash" in adam.user).toBe(false);

    const adamMe = authMeResponseSchema.parse(await mockApi.getMe(adam.token));
    expect(adamMe.preferences?.calmMode).toBe(false);

    const sara = loginResponseSchema.parse(
      await mockApi.login({ username: "sara_student", password: "Child@PPDK2026" }),
    );
    const saraMe = authMeResponseSchema.parse(await mockApi.getMe(sara.token));
    expect(saraMe.preferences?.calmMode).toBe(true);

    const teacher = loginResponseSchema.parse(
      await mockApi.login({ username: "cikgu_amina", password: "Teacher@PPDK2026" }),
    );
    expect(teacher.user.role).toBe("TEACHER");

    const admin = loginResponseSchema.parse(
      await mockApi.login({ username: "admin_ppdk", password: "Admin@PPDK2026" }),
    );
    expect(admin.user.role).toBe("ADMIN");

    await expect(
      mockApi.login({ username: "adam_student", password: "wrong" }),
    ).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    } satisfies Partial<ApiError>);
  });

  it("returns schema-valid child schedule, rewards, and persists preference updates", async () => {
    const { token } = await mockApi.login({ username: "adam_student", password: "Child@PPDK2026" });

    const schedule = childScheduleResponseSchema.parse(await mockApi.getChildSchedule(token));
    expect(schedule.assignments.length).toBeGreaterThanOrEqual(3);
    expect(schedule.preferences.calmMode).toBe(false);

    const updated = await mockApi.patchChildPreferences(token, { calmMode: true, speechRate: 0.7 });
    expect(updated.preferences.calmMode).toBe(true);
    expect(updated.preferences.speechRate).toBe(0.7);

    const reloaded = childScheduleResponseSchema.parse(await mockApi.getChildSchedule(token));
    expect(reloaded.preferences.calmMode).toBe(true);

    const rewards = childRewardsResponseSchema.parse(await mockApi.getChildRewards(token));
    expect(rewards.totalPoints).toBe(schedule.totalPoints);
    expect(rewards.awards.length).toBeGreaterThan(0);
  });

  it("enforces idempotency on submitProgress and offlineSync by clientRecordId", async () => {
    const { token } = await mockApi.login({ username: "adam_student", password: "Child@PPDK2026" });
    const before = await mockApi.getChildSchedule(token);
    const firstAssignment = before.assignments[0];
    expect(firstAssignment).toBeDefined();

    const recordId = "550e8400-e29b-41d4-a716-446655440001";
    const payload = {
      clientRecordId: recordId,
      activitySlug: firstAssignment!.activity.slug,
      assignmentId: firstAssignment!.assignmentId,
      difficultyLevel: firstAssignment!.difficultyLevel,
      completionStatus: "COMPLETED" as const,
      score: 100,
      accuracyPct: 100,
      attemptsCount: 2,
      durationMs: 32000,
      feedbackLatencyP95Ms: 16.5,
      attemptedAt: new Date().toISOString(),
    };

    const firstRes = submitProgressResponseSchema.parse(
      await mockApi.submitProgress(token, payload),
    );
    expect(firstRes.status).toBe("CREATED");
    const pointsAfterFirst = firstRes.award!.newTotalPoints;
    expect(pointsAfterFirst).toBeGreaterThan(before.totalPoints);

    const dupRes = submitProgressResponseSchema.parse(await mockApi.submitProgress(token, payload));
    expect(dupRes.status).toBe("ALREADY_SYNCED");

    const batchRes = offlineSyncResponseSchema.parse(
      await mockApi.offlineSync(token, {
        records: [
          payload,
          {
            ...payload,
            clientRecordId: "550e8400-e29b-41d4-a716-446655440002",
            assignmentId: null,
          },
        ],
      }),
    );
    expect(batchRes.summary.alreadySyncedCount).toBe(1);
    expect(batchRes.summary.syncedCount).toBe(1);
    expect(batchRes.summary.newTotalPoints).toBeGreaterThan(pointsAfterFirst);
  });

  it("enforces RBAC with 403 ACCESS_DENIED audit logging and validates teacher/admin endpoints", async () => {
    const child = await mockApi.login({ username: "adam_student", password: "Child@PPDK2026" });
    await expect(mockApi.getTeacherStudents(child.token)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });

    const teacher = await mockApi.login({ username: "cikgu_amina", password: "Teacher@PPDK2026" });
    const activities = await mockApi.getActivities(teacher.token);
    expect(activities.activities.map((a) => learningActivitySchema.parse(a))).toHaveLength(5);

    const studentsRes = await mockApi.getTeacherStudents(teacher.token);
    const students = studentsRes.students.map((s) => teacherStudentSummarySchema.parse(s));
    expect(students.length).toBeGreaterThanOrEqual(2);

    const analytics = teacherAnalyticsResponseSchema.parse(
      await mockApi.getTeacherAnalytics(teacher.token, {
        studentProfileId: students[0]!.studentProfileId,
      }),
    );
    expect(analytics.totalAttempts).toBeGreaterThan(0);

    const sched = await mockApi.getStudentScheduleForTeacher(
      teacher.token,
      students[0]!.studentProfileId,
    );
    const origIds = sched.assignments.map((a) => scheduleAssignmentSchema.parse(a).assignmentId);
    const reordered = await mockApi.reorderSchedule(teacher.token, students[0]!.studentProfileId, {
      orderedAssignmentIds: [...origIds].reverse(),
    });
    expect(reordered.assignments[0]!.assignmentId).toBe(origIds[origIds.length - 1]);

    const noteRes = await mockApi.createStudentNote(teacher.token, students[0]!.studentProfileId, {
      content: "Calm Mode helped keep focus steady.",
    });
    teacherNoteSchema.parse(noteRes.note);

    const rewardsRes = await mockApi.getTeacherRewards(teacher.token);
    expect(rewardsRes.rewards.map((r) => rewardItemSchema.parse(r)).length).toBeGreaterThanOrEqual(
      5,
    );

    const readBlobText = (blob: Blob) =>
      new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blob);
      });

    const pdf = await mockApi.exportReport(teacher.token, { format: "PDF" });
    expect(pdf.filename).toMatch(/^bijak-ppdk-class-overview-\d{4}-\d{2}-\d{2}\.pdf$/);
    expect(pdf.blob.size).toBeGreaterThan(2000);
    const pdfText = await readBlobText(pdf.blob);
    expect(pdfText).toContain("%PDF-1.4");
    expect(pdfText).toContain("/BaseFont /Helvetica-Bold");
    expect(pdfText).toContain("/Type /Page");
    expect(pdfText).toContain("Bijak PPDK - USM");
    expect(pdfText).toContain("Class Overview");
    expect(pdfText).toContain("Activity Performance Breakdown");
    expect(pdfText).toContain("Educator Observation Notes");
    expect(pdfText).toContain("Recent Rewards & Recognition");
    expect(pdfText).toContain("Page 1 of");
    expect(pdfText).toContain("xref");
    expect(pdfText).toContain("%%EOF");

    const studentPdf = await mockApi.exportReport(teacher.token, {
      format: "PDF",
      studentProfileId: studentsRes.students[0]!.studentProfileId,
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(studentPdf.filename).toBe(
      `bijak-ppdk-${studentsRes.students[0]!.fullName.toLowerCase()}-2026-12-01-to-2026-12-31.pdf`,
    );
    const studentPdfText = await readBlobText(studentPdf.blob);
    expect(studentPdfText).toContain("Individual Student");
    expect(studentPdfText).toContain("Student Profile");
    expect(studentPdfText).toContain("2026-12-01 to 2026-12-31");
    expect(studentPdfText).toContain("%%EOF");

    const csv = await mockApi.exportReport(teacher.token, { format: "CSV" });
    expect(csv.filename).toMatch(/^bijak-ppdk-class-overview-\d{4}-\d{2}-\d{2}\.csv$/);
    const csvText = await readBlobText(csv.blob);
    const csvLines = csvText.replace(/^\uFEFF/, "").trim().split("\r\n");
    expect(csvLines[0]).toBe(
      "Student,Activity,Difficulty,Status,Score,Accuracy (%),Attempts,Duration (s),Feedback Latency P95 (ms),Attempted At (MYT)",
    );
    expect(csvLines.length).toBeGreaterThan(1);

    const xlsx = await mockApi.exportReport(teacher.token, { format: "XLSX" });
    expect(xlsx.filename).toMatch(/^bijak-ppdk-class-overview-\d{4}-\d{2}-\d{2}\.xlsx$/);
    expect(xlsx.blob.size).toBeGreaterThan(2000);
    const xlsxText = await readBlobText(xlsx.blob);
    expect(xlsxText.startsWith("PK")).toBe(true);
    expect(xlsxText).toContain("xl/workbook.xml");
    expect(xlsxText).toContain("Overview");
    expect(xlsxText).toContain("Activity Breakdown");
    expect(xlsxText).toContain("Progress Records");
    expect(xlsxText).toContain("Observation Notes");
    expect(xlsxText).toContain("Rewards");

    const emptyRange = await mockApi.getTeacherAnalytics(teacher.token, {
      from: "2020-01-01",
      to: "2020-01-31",
    });
    expect(emptyRange.totalAttempts).toBe(0);

    const admin = await mockApi.login({ username: "admin_ppdk", password: "Admin@PPDK2026" });
    const usersRes = await mockApi.getAdminUsers(admin.token);
    expect(usersRes.users.map((u) => userDtoSchema.parse(u)).length).toBe(4);

    const logsRes = auditLogsResponseSchema.parse(await mockApi.getAdminAuditLogs(admin.token));
    expect(
      logsRes.logs.some((l) => l.action === "ACCESS_DENIED" && l.actorUsername === "adam_student"),
    ).toBe(true);
  });

  it("registers a new CHILD account, rejects duplicate usernames, and allows immediate login", async () => {
    const created = loginResponseSchema.parse(
      await mockApi.register({
        fullName: "Aisyah",
        username: "aisyah_student",
        password: "Child@PPDK2026",
      }),
    );
    expect(created.user.role).toBe("CHILD");
    expect(created.user.studentProfileId).not.toBeNull();
    expect("password" in created.user).toBe(false);

    const schedule = childScheduleResponseSchema.parse(
      await mockApi.getChildSchedule(created.token),
    );
    expect(schedule.assignments.length).toBeGreaterThanOrEqual(2);

    await expect(
      mockApi.register({
        fullName: "Duplicate",
        username: "aisyah_student",
        password: "Child@PPDK2026",
      }),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" } satisfies Partial<ApiError>);

    const signedIn = loginResponseSchema.parse(
      await mockApi.login({ username: "aisyah_student", password: "Child@PPDK2026" }),
    );
    expect(signedIn.user.id).toBe(created.user.id);
  });
});
