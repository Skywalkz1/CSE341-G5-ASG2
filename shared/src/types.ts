import type { z } from "zod";
import type {
  apiErrorEnvelopeSchema,
  auditLogEntrySchema,
  auditLogsResponseSchema,
  authMeResponseSchema,
  childRewardsResponseSchema,
  childScheduleResponseSchema,
  createAssignmentRequestSchema,
  createTeacherNoteRequestSchema,
  createUserRequestSchema,
  grantRewardRequestSchema,
  healthCheckResponseSchema,
  learningActivitySchema,
  learningPreferencesSchema,
  loginRequestSchema,
  loginResponseSchema,
  offlineSyncRequestSchema,
  offlineSyncResponseSchema,
  patchPreferencesRequestSchema,
  progressRecordSummarySchema,
  registerRequestSchema,
  reorderScheduleRequestSchema,
  rewardAwardSchema,
  rewardItemSchema,
  scheduleAssignmentSchema,
  submitProgressRequestSchema,
  submitProgressResponseSchema,
  teacherAnalyticsResponseSchema,
  teacherNoteSchema,
  teacherStudentSummarySchema,
  updateUserRoleRequestSchema,
  userDtoSchema,
} from "./schemas.js";

export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>;
export type UserDTO = z.infer<typeof userDtoSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type AuthMeResponse = z.infer<typeof authMeResponseSchema>;
export type LearningPreferencesDTO = z.infer<typeof learningPreferencesSchema>;
export type PatchPreferencesRequest = z.infer<typeof patchPreferencesRequestSchema>;
export type LearningActivityDTO = z.infer<typeof learningActivitySchema>;
export type ScheduleAssignmentDTO = z.infer<typeof scheduleAssignmentSchema>;
export type ChildScheduleResponse = z.infer<typeof childScheduleResponseSchema>;
export type RewardItemDTO = z.infer<typeof rewardItemSchema>;
export type RewardAwardDTO = z.infer<typeof rewardAwardSchema>;
export type ChildRewardsResponse = z.infer<typeof childRewardsResponseSchema>;
export type SubmitProgressRequest = z.infer<typeof submitProgressRequestSchema>;
export type SubmitProgressResponse = z.infer<typeof submitProgressResponseSchema>;
export type OfflineSyncRequest = z.infer<typeof offlineSyncRequestSchema>;
export type OfflineSyncResponse = z.infer<typeof offlineSyncResponseSchema>;
export type TeacherStudentSummaryDTO = z.infer<typeof teacherStudentSummarySchema>;
export type ProgressRecordSummaryDTO = z.infer<typeof progressRecordSummarySchema>;
export type TeacherAnalyticsResponse = z.infer<typeof teacherAnalyticsResponseSchema>;
export type CreateAssignmentRequest = z.infer<typeof createAssignmentRequestSchema>;
export type ReorderScheduleRequest = z.infer<typeof reorderScheduleRequestSchema>;
export type TeacherNoteDTO = z.infer<typeof teacherNoteSchema>;
export type CreateTeacherNoteRequest = z.infer<typeof createTeacherNoteRequestSchema>;
export type GrantRewardRequest = z.infer<typeof grantRewardRequestSchema>;
export type CreateUserRequest = z.infer<typeof createUserRequestSchema>;
export type UpdateUserRoleRequest = z.infer<typeof updateUserRoleRequestSchema>;
export type AuditLogEntryDTO = z.infer<typeof auditLogEntrySchema>;
export type AuditLogsResponse = z.infer<typeof auditLogsResponseSchema>;
export type HealthCheckResponse = z.infer<typeof healthCheckResponseSchema>;
