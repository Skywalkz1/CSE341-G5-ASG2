import { describe, expect, it } from "vitest";
import {
  ACTIVITY_TYPES,
  AUDIT_ACTIONS,
  COMPLETION_STATUSES,
  DIFFICULTY_LEVELS,
  REWARD_TYPES,
  ROLES,
  childScheduleResponseSchema,
  createTeacherNoteRequestSchema,
  offlineSyncRequestSchema,
  patchPreferencesRequestSchema,
  submitProgressRequestSchema,
  userDtoSchema,
} from "./index.js";

const VALID_UUID_V4 = "550e8400-e29b-41d4-a716-446655440000";
const VALID_UUID_V4_B = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d";
const UUID_V1 = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

const validProgressPayload = {
  clientRecordId: VALID_UUID_V4,
  activitySlug: "sound-matching",
  assignmentId: VALID_UUID_V4_B,
  difficultyLevel: "EASY" as const,
  completionStatus: "COMPLETED" as const,
  score: 100,
  accuracyPct: 85.5,
  attemptsCount: 3,
  durationMs: 42000,
  feedbackLatencyP95Ms: 18.4,
  attemptedAt: "2026-12-08T02:35:00.000Z",
};

describe("@bijak-ppdk/shared canonical enums", () => {
  it("matches exact DATABASE.md §1 enum tuples", () => {
    expect(ROLES).toEqual(["CHILD", "TEACHER", "ADMIN"]);
    expect(ACTIVITY_TYPES).toEqual([
      "SOUND_MATCHING",
      "DAILY_LIVING",
      "MONEY_SHOPPING",
      "EMOTION_MATCHING",
      "COLOUR_SHAPE_SORTING",
    ]);
    expect(DIFFICULTY_LEVELS).toEqual(["EASY", "MEDIUM", "HARD"]);
    expect(COMPLETION_STATUSES).toEqual(["IN_PROGRESS", "COMPLETED"]);
    expect(REWARD_TYPES).toEqual(["STAR", "STICKER", "BADGE"]);
    expect(AUDIT_ACTIONS).toEqual([
      "LOGIN_SUCCESS",
      "LOGIN_FAILED",
      "LOGOUT",
      "ACCESS_DENIED",
      "USER_CREATED",
      "ROLE_UPDATED",
      "ACTIVITY_ASSIGNED",
      "SCHEDULE_REORDERED",
      "NOTE_CREATED",
      "REWARD_MANAGED",
      "REPORT_EXPORTED",
      "OFFLINE_SYNC_COMPLETED",
    ]);
  });
});

describe("patchPreferencesRequestSchema", () => {
  it("accepts valid sensory preferences including boundary speechRate values", () => {
    expect(
      patchPreferencesRequestSchema.parse({
        audioInstructions: true,
        textToSpeech: true,
        calmMode: true,
        speechRate: 0.9,
      }),
    ).toEqual({
      audioInstructions: true,
      textToSpeech: true,
      calmMode: true,
      speechRate: 0.9,
    });

    expect(patchPreferencesRequestSchema.safeParse({ speechRate: 0.6 }).success).toBe(true);
    expect(patchPreferencesRequestSchema.safeParse({ speechRate: 1.2 }).success).toBe(true);
  });

  it("rejects speechRate outside 0.6–1.2", () => {
    expect(patchPreferencesRequestSchema.safeParse({ speechRate: 0.59 }).success).toBe(false);
    expect(patchPreferencesRequestSchema.safeParse({ speechRate: 1.21 }).success).toBe(false);
  });
});

describe("submitProgressRequestSchema", () => {
  it("accepts valid UUIDv4 progress payloads", () => {
    const parsed = submitProgressRequestSchema.parse(validProgressPayload);
    expect(parsed.clientRecordId).toBe(VALID_UUID_V4);
    expect(parsed.feedbackLatencyP95Ms).toBe(18.4);
  });

  it("rejects non-UUIDv4 clientRecordId and out-of-range numeric fields", () => {
    expect(
      submitProgressRequestSchema.safeParse({
        ...validProgressPayload,
        clientRecordId: "not-a-uuid",
      }).success,
    ).toBe(false);

    expect(
      submitProgressRequestSchema.safeParse({
        ...validProgressPayload,
        clientRecordId: UUID_V1,
      }).success,
    ).toBe(false);

    expect(
      submitProgressRequestSchema.safeParse({
        ...validProgressPayload,
        score: 101,
      }).success,
    ).toBe(false);

    expect(
      submitProgressRequestSchema.safeParse({
        ...validProgressPayload,
        score: -1,
      }).success,
    ).toBe(false);

    expect(
      submitProgressRequestSchema.safeParse({
        ...validProgressPayload,
        accuracyPct: 100.1,
      }).success,
    ).toBe(false);

    expect(
      submitProgressRequestSchema.safeParse({
        ...validProgressPayload,
        attemptsCount: 0,
      }).success,
    ).toBe(false);
  });
});

describe("offlineSyncRequestSchema", () => {
  it("accepts non-empty records batch and rejects empty batch", () => {
    expect(offlineSyncRequestSchema.safeParse({ records: [validProgressPayload] }).success).toBe(
      true,
    );
    expect(offlineSyncRequestSchema.safeParse({ records: [] }).success).toBe(false);
  });
});

describe("createTeacherNoteRequestSchema", () => {
  it("accepts valid notes and rejects empty or >2000 char notes", () => {
    expect(
      createTeacherNoteRequestSchema.parse({ content: "Responded well to Calm Mode" }),
    ).toEqual({ content: "Responded well to Calm Mode" });

    expect(createTeacherNoteRequestSchema.safeParse({ content: "" }).success).toBe(false);
    expect(createTeacherNoteRequestSchema.safeParse({ content: "   " }).success).toBe(false);
    expect(createTeacherNoteRequestSchema.safeParse({ content: "a".repeat(2001) }).success).toBe(
      false,
    );
  });
});

describe("userDtoSchema", () => {
  it("strips passwordHash from raw DB user objects", () => {
    const parsed = userDtoSchema.parse({
      id: VALID_UUID_V4,
      username: "adam_student",
      fullName: "Adam",
      role: "CHILD",
      studentProfileId: VALID_UUID_V4_B,
      passwordHash: "secret",
    });

    expect("passwordHash" in parsed).toBe(false);
    expect(parsed.username).toBe("adam_student");
  });
});

describe("childScheduleResponseSchema", () => {
  it("parses the exact JSON example from API_CONTRACTS.md §3", () => {
    const apiExample = {
      studentProfileId: VALID_UUID_V4,
      scheduleTitle: "Today's Learning Board",
      totalPoints: 40,
      preferences: {
        audioInstructions: true,
        textToSpeech: true,
        calmMode: false,
        speechRate: 0.9,
      },
      assignments: [
        {
          assignmentId: VALID_UUID_V4_B,
          scheduleOrder: 1,
          difficultyLevel: "EASY",
          isCompleted: false,
          activity: {
            id: "11111111-1111-4111-8111-111111111111",
            slug: "sound-matching",
            title: "Sound Matching",
            activityType: "SOUND_MATCHING",
            defaultPoints: 10,
          },
        },
      ],
    };

    const parsed = childScheduleResponseSchema.parse(apiExample);
    expect(parsed.scheduleTitle).toBe("Today's Learning Board");
    expect(parsed.assignments).toHaveLength(1);
  });
});
