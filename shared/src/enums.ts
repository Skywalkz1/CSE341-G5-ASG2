export const ROLES = ["CHILD", "TEACHER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const ACTIVITY_TYPES = [
  "SOUND_MATCHING",
  "DAILY_LIVING",
  "MONEY_SHOPPING",
  "EMOTION_MATCHING",
  "COLOUR_SHAPE_SORTING",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const DIFFICULTY_LEVELS = ["EASY", "MEDIUM", "HARD"] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export const COMPLETION_STATUSES = ["IN_PROGRESS", "COMPLETED"] as const;
export type CompletionStatus = (typeof COMPLETION_STATUSES)[number];

export const REWARD_TYPES = ["STAR", "STICKER", "BADGE"] as const;
export type RewardType = (typeof REWARD_TYPES)[number];

export const AUDIT_ACTIONS = [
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
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const REPORT_EXPORT_FORMATS = ["PDF", "CSV", "XLSX"] as const;
export type ReportExportFormat = (typeof REPORT_EXPORT_FORMATS)[number];
