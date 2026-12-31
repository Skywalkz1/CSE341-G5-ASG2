import { z } from "zod";
import {
  ACTIVITY_TYPES,
  AUDIT_ACTIONS,
  COMPLETION_STATUSES,
  DIFFICULTY_LEVELS,
  REPORT_EXPORT_FORMATS,
  REWARD_TYPES,
  ROLES,
} from "./enums.js";

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const uuidSchema = z.string().uuid();
export const uuidv4Schema = z.string().regex(UUID_V4_REGEX, "Must be a valid UUIDv4");

export const roleSchema = z.enum(ROLES);
export const activityTypeSchema = z.enum(ACTIVITY_TYPES);
export const difficultyLevelSchema = z.enum(DIFFICULTY_LEVELS);
export const completionStatusSchema = z.enum(COMPLETION_STATUSES);
export const rewardTypeSchema = z.enum(REWARD_TYPES);
export const auditActionSchema = z.enum(AUDIT_ACTIONS);
export const reportExportFormatSchema = z.enum(REPORT_EXPORT_FORMATS);

export const apiErrorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
  }),
});

// Default .strip() ensures raw DB fields like passwordHash never survive DTO parsing.
export const userDtoSchema = z.object({
  id: uuidSchema,
  username: z.string().trim().min(1).max(64),
  fullName: z.string().trim().min(1).max(120),
  role: roleSchema,
  studentProfileId: uuidSchema.nullable(),
  isActive: z.boolean().optional(),
  createdAt: z.string().datetime().optional(),
});

export const loginRequestSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1),
});

export const registerRequestSchema = z.object({
  username: z.string().trim().min(3).max(64),
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(1).max(120),
});

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  user: userDtoSchema,
});

export const learningPreferencesSchema = z.object({
  audioInstructions: z.boolean(),
  textToSpeech: z.boolean(),
  calmMode: z.boolean(),
  speechRate: z.number().min(0.6).max(1.2),
});

export const authMeResponseSchema = z.object({
  user: userDtoSchema,
  preferences: learningPreferencesSchema.optional(),
});

export const patchPreferencesRequestSchema = learningPreferencesSchema.partial();

export const learningActivitySchema = z.object({
  id: uuidSchema,
  slug: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(120),
  description: z.string().optional(),
  activityType: activityTypeSchema,
  defaultPoints: z.number().int().min(0),
  isActive: z.boolean().optional(),
});

export const scheduleAssignmentSchema = z.object({
  assignmentId: uuidSchema,
  scheduleOrder: z.number().int().min(1),
  difficultyLevel: difficultyLevelSchema,
  isCompleted: z.boolean(),
  activity: learningActivitySchema,
});

export const childScheduleResponseSchema = z.object({
  studentProfileId: uuidSchema,
  scheduleTitle: z.string().trim().min(1).max(120),
  totalPoints: z.number().int().min(0),
  preferences: learningPreferencesSchema,
  assignments: z.array(scheduleAssignmentSchema),
});

export const rewardItemSchema = z.object({
  id: uuidSchema.optional(),
  code: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(120),
  rewardType: rewardTypeSchema,
  pointValue: z.number().int().min(0).optional(),
  iconKey: z.string().trim().min(1).max(64),
  isActive: z.boolean().optional(),
});

export const rewardAwardSchema = z.object({
  awardId: uuidSchema,
  pointsEarned: z.number().int().min(0),
  awardedAt: z.string().datetime(),
  reward: rewardItemSchema,
});

export const childRewardsResponseSchema = z.object({
  totalPoints: z.number().int().min(0),
  awards: z.array(rewardAwardSchema),
});

export const submitProgressRequestSchema = z.object({
  clientRecordId: uuidv4Schema,
  activitySlug: z.string().trim().min(1).max(64),
  assignmentId: uuidSchema.nullable(),
  difficultyLevel: difficultyLevelSchema,
  completionStatus: completionStatusSchema,
  score: z.number().int().min(0).max(100),
  accuracyPct: z.number().min(0).max(100),
  attemptsCount: z.number().int().min(1),
  durationMs: z.number().int().min(0),
  feedbackLatencyP95Ms: z.number().min(0).nullable(),
  attemptedAt: z.string().datetime(),
});

export const submitProgressResponseSchema = z.object({
  status: z.enum(["CREATED", "ALREADY_SYNCED"]),
  progressRecordId: uuidSchema,
  award: z
    .object({
      rewardTitle: z.string().min(1),
      rewardType: rewardTypeSchema,
      pointsEarned: z.number().int().min(0),
      newTotalPoints: z.number().int().min(0),
    })
    .nullable()
    .optional(),
});

export const offlineSyncRequestSchema = z.object({
  records: z.array(submitProgressRequestSchema).min(1),
});

export const offlineSyncResponseSchema = z.object({
  results: z.array(
    z.object({
      clientRecordId: uuidv4Schema,
      status: z.enum(["SYNCED", "ALREADY_SYNCED", "FAILED"]),
      progressRecordId: uuidSchema.optional(),
      pointsEarned: z.number().int().min(0).optional(),
      error: z.string().optional(),
    }),
  ),
  summary: z.object({
    syncedCount: z.number().int().min(0),
    alreadySyncedCount: z.number().int().min(0),
    failedCount: z.number().int().min(0),
    newTotalPoints: z.number().int().min(0),
  }),
});

export const teacherStudentSummarySchema = z.object({
  studentProfileId: uuidSchema,
  userId: uuidSchema,
  username: z.string().trim().min(1).max(64),
  fullName: z.string().trim().min(1).max(120),
  totalPoints: z.number().int().min(0),
  calmMode: z.boolean(),
  latestAccuracyPct: z.number().min(0).max(100).nullable(),
  completedCount: z.number().int().min(0),
});

export const progressRecordSummarySchema = z.object({
  id: uuidSchema,
  clientRecordId: uuidv4Schema,
  studentProfileId: uuidSchema,
  activityId: uuidSchema,
  activitySlug: z.string().min(1),
  activityTitle: z.string().min(1),
  difficultyLevel: difficultyLevelSchema,
  completionStatus: completionStatusSchema,
  score: z.number().int().min(0).max(100),
  accuracyPct: z.number().min(0).max(100),
  attemptsCount: z.number().int().min(1),
  durationMs: z.number().int().min(0),
  feedbackLatencyP95Ms: z.number().min(0).nullable(),
  attemptedAt: z.string().datetime(),
  syncedAt: z.string().datetime(),
});

export const teacherAnalyticsResponseSchema = z.object({
  avgAccuracyPct: z.number().min(0).max(100),
  avgDurationMs: z.number().min(0),
  totalAttempts: z.number().int().min(0),
  avgFeedbackLatencyP95Ms: z.number().min(0).nullable(),
  recentProgress: z.array(progressRecordSummarySchema),
});

export const createAssignmentRequestSchema = z.object({
  studentProfileId: uuidSchema,
  activityId: uuidSchema,
  difficultyLevel: difficultyLevelSchema,
  scheduleOrder: z.number().int().min(1),
});

export const reorderScheduleRequestSchema = z.object({
  orderedAssignmentIds: z.array(uuidSchema).min(1),
});

export const teacherNoteSchema = z.object({
  id: uuidSchema,
  studentProfileId: uuidSchema.optional(),
  content: z.string().trim().min(1).max(2000),
  teacherName: z.string().trim().min(1).max(120),
  createdAt: z.string().datetime(),
});

export const createTeacherNoteRequestSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

export const grantRewardRequestSchema = z.object({
  studentProfileId: uuidSchema,
  rewardId: uuidSchema,
});

export const createUserRequestSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(1).max(120),
  role: roleSchema,
});

export const updateUserRoleRequestSchema = z
  .object({
    role: roleSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.role !== undefined || data.isActive !== undefined, {
    message: "Provide at least one of role or isActive",
  });

export const auditLogEntrySchema = z.object({
  id: uuidSchema,
  actorUsername: z.string().nullable(),
  actorRole: roleSchema.nullable(),
  action: auditActionSchema,
  targetType: z.string().min(1).max(64),
  targetId: z.string().max(64).nullable(),
  metadata: z.record(z.unknown()),
  timestamp: z.string().datetime(),
});

export const auditLogsResponseSchema = z.object({
  logs: z.array(auditLogEntrySchema),
});

export const healthCheckResponseSchema = z.object({
  status: z.literal("ok"),
  database: z.enum(["connected", "disconnected"]),
  timestamp: z.string().datetime(),
});
