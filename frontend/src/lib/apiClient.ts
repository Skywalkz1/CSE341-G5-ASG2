import type {
  ApiErrorEnvelope,
  AuditAction,
  AuditLogsResponse,
  AuthMeResponse,
  ChildRewardsResponse,
  ChildScheduleResponse,
  CreateAssignmentRequest,
  CreateTeacherNoteRequest,
  CreateUserRequest,
  GrantRewardRequest,
  HealthCheckResponse,
  LearningActivityDTO,
  LearningPreferencesDTO,
  LoginRequest,
  LoginResponse,
  OfflineSyncRequest,
  OfflineSyncResponse,
  PatchPreferencesRequest,
  RegisterRequest,
  ReorderScheduleRequest,
  ReportExportFormat,
  RewardAwardDTO,
  RewardItemDTO,
  ScheduleAssignmentDTO,
  SubmitProgressRequest,
  SubmitProgressResponse,
  TeacherAnalyticsResponse,
  TeacherNoteDTO,
  TeacherStudentSummaryDTO,
  UpdateUserRoleRequest,
  UserDTO,
} from "@bijak-ppdk/shared";
import { mockApi } from "./mockApi";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

let currentToken: string | null = null;

export function setAuthToken(token: string | null): void {
  currentToken = token;
}

export function getAuthToken(): string | null {
  return currentToken;
}

// shortcut: in-memory mockApi for frontend-first dev, default false once backend /api/v1 is live
export function isMockApiEnabled(): boolean {
  return import.meta.env.VITE_USE_MOCK_API === "true";
}

function getBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  return configured && configured.trim().length > 0 ? configured.replace(/\/$/, "") : "/api/v1";
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (currentToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${currentToken}`);
  }

  const response = await fetch(`${getBaseUrl()}${path}`, { ...init, headers });
  if (!response.ok) {
    let code = "REQUEST_FAILED";
    let message = `Request failed (${response.status})`;
    try {
      const parsed = (await response.json()) as Partial<ApiErrorEnvelope>;
      if (parsed.error?.code) code = parsed.error.code;
      if (parsed.error?.message) message = parsed.error.message;
    } catch {
      // keep fallback error envelope
    }
    throw new ApiError(response.status, code, message);
  }
  return (await response.json()) as T;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).length > 0) search.set(k, String(v));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const apiClient = {
  async register(body: RegisterRequest): Promise<LoginResponse> {
    if (isMockApiEnabled()) return mockApi.register(body);
    return requestJson<LoginResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async login(body: LoginRequest): Promise<LoginResponse> {
    if (isMockApiEnabled()) return mockApi.login(body);
    return requestJson<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async getMe(): Promise<AuthMeResponse> {
    if (isMockApiEnabled()) return mockApi.getMe(currentToken);
    return requestJson<AuthMeResponse>("/auth/me");
  },

  async logout(): Promise<{ ok: true }> {
    if (isMockApiEnabled()) return mockApi.logout(currentToken);
    return requestJson<{ ok: true }>("/auth/logout", { method: "POST" });
  },

  async getChildSchedule(): Promise<ChildScheduleResponse> {
    if (isMockApiEnabled()) return mockApi.getChildSchedule(currentToken);
    return requestJson<ChildScheduleResponse>("/child/schedule");
  },

  async patchChildPreferences(
    body: PatchPreferencesRequest,
  ): Promise<{ preferences: LearningPreferencesDTO }> {
    if (isMockApiEnabled()) return mockApi.patchChildPreferences(currentToken, body);
    return requestJson<{ preferences: LearningPreferencesDTO }>("/child/preferences", {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  async getChildRewards(): Promise<ChildRewardsResponse> {
    if (isMockApiEnabled()) return mockApi.getChildRewards(currentToken);
    return requestJson<ChildRewardsResponse>("/child/rewards");
  },

  async getActivities(): Promise<{ activities: LearningActivityDTO[] }> {
    if (isMockApiEnabled()) return mockApi.getActivities(currentToken);
    return requestJson<{ activities: LearningActivityDTO[] }>("/activities");
  },

  async submitProgress(body: SubmitProgressRequest): Promise<SubmitProgressResponse> {
    if (isMockApiEnabled()) return mockApi.submitProgress(currentToken, body);
    return requestJson<SubmitProgressResponse>("/progress", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async offlineSync(body: OfflineSyncRequest): Promise<OfflineSyncResponse> {
    if (isMockApiEnabled()) return mockApi.offlineSync(currentToken, body);
    return requestJson<OfflineSyncResponse>("/offline-sync", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async getTeacherStudents(): Promise<{ students: TeacherStudentSummaryDTO[] }> {
    if (isMockApiEnabled()) return mockApi.getTeacherStudents(currentToken);
    return requestJson<{ students: TeacherStudentSummaryDTO[] }>("/teacher/students");
  },

  async getTeacherAnalytics(params?: {
    studentProfileId?: string;
    activityId?: string;
    from?: string;
    to?: string;
  }): Promise<TeacherAnalyticsResponse> {
    if (isMockApiEnabled()) return mockApi.getTeacherAnalytics(currentToken, params);
    return requestJson<TeacherAnalyticsResponse>(
      `/teacher/analytics${buildQuery({
        studentProfileId: params?.studentProfileId,
        activityId: params?.activityId,
        from: params?.from,
        to: params?.to,
      })}`,
    );
  },

  async getStudentScheduleForTeacher(
    studentProfileId: string,
  ): Promise<{ assignments: ScheduleAssignmentDTO[] }> {
    if (isMockApiEnabled())
      return mockApi.getStudentScheduleForTeacher(currentToken, studentProfileId);
    return requestJson<{ assignments: ScheduleAssignmentDTO[] }>(
      `/teacher/schedules/${encodeURIComponent(studentProfileId)}`,
    );
  },

  async createAssignment(
    body: CreateAssignmentRequest,
  ): Promise<{ assignment: ScheduleAssignmentDTO }> {
    if (isMockApiEnabled()) return mockApi.createAssignment(currentToken, body);
    return requestJson<{ assignment: ScheduleAssignmentDTO }>("/teacher/assignments", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async reorderSchedule(
    studentProfileId: string,
    body: ReorderScheduleRequest,
  ): Promise<{ assignments: ScheduleAssignmentDTO[] }> {
    if (isMockApiEnabled()) return mockApi.reorderSchedule(currentToken, studentProfileId, body);
    return requestJson<{ assignments: ScheduleAssignmentDTO[] }>(
      `/teacher/schedules/${encodeURIComponent(studentProfileId)}/reorder`,
      { method: "PATCH", body: JSON.stringify(body) },
    );
  },

  async deleteAssignment(assignmentId: string): Promise<{ deleted: true }> {
    if (isMockApiEnabled()) return mockApi.deleteAssignment(currentToken, assignmentId);
    return requestJson<{ deleted: true }>(
      `/teacher/assignments/${encodeURIComponent(assignmentId)}`,
      {
        method: "DELETE",
      },
    );
  },

  async getStudentNotes(studentProfileId: string): Promise<{ notes: TeacherNoteDTO[] }> {
    if (isMockApiEnabled()) return mockApi.getStudentNotes(currentToken, studentProfileId);
    return requestJson<{ notes: TeacherNoteDTO[] }>(
      `/teacher/students/${encodeURIComponent(studentProfileId)}/notes`,
    );
  },

  async createStudentNote(
    studentProfileId: string,
    body: CreateTeacherNoteRequest,
  ): Promise<{ note: TeacherNoteDTO }> {
    if (isMockApiEnabled()) return mockApi.createStudentNote(currentToken, studentProfileId, body);
    return requestJson<{ note: TeacherNoteDTO }>(
      `/teacher/students/${encodeURIComponent(studentProfileId)}/notes`,
      { method: "POST", body: JSON.stringify(body) },
    );
  },

  async getTeacherRewards(): Promise<{ rewards: RewardItemDTO[] }> {
    if (isMockApiEnabled()) return mockApi.getTeacherRewards(currentToken);
    return requestJson<{ rewards: RewardItemDTO[] }>("/teacher/rewards");
  },

  async grantReward(
    body: GrantRewardRequest,
  ): Promise<{ award: RewardAwardDTO; newTotalPoints: number }> {
    if (isMockApiEnabled()) return mockApi.grantReward(currentToken, body);
    return requestJson<{ award: RewardAwardDTO; newTotalPoints: number }>(
      "/teacher/rewards/award",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    );
  },

  async exportReport(params: {
    format: ReportExportFormat;
    studentProfileId?: string;
    activityId?: string;
    from?: string;
    to?: string;
  }): Promise<{ blob: Blob; filename: string }> {
    if (isMockApiEnabled()) return mockApi.exportReport(currentToken, params);
    const headers = new Headers();
    if (currentToken) headers.set("Authorization", `Bearer ${currentToken}`);
    const response = await fetch(
      `${getBaseUrl()}/reports/export${buildQuery({
        format: params.format,
        studentProfileId: params.studentProfileId,
        activityId: params.activityId,
        from: params.from,
        to: params.to,
      })}`,
      { headers },
    );
    if (!response.ok) {
      throw new ApiError(
        response.status,
        "EXPORT_FAILED",
        `Report export failed (${response.status})`,
      );
    }
    const contentType = response.headers.get("Content-Type") ?? "";
    if (contentType.includes("text/html")) {
      throw new ApiError(
        502,
        "EXPORT_INVALID_RESPONSE",
        "Report export endpoint returned HTML instead of a report file. Ensure the backend API is running.",
      );
    }
    const ext = params.format.toLowerCase();
    const disposition = response.headers.get("Content-Disposition") ?? "";
    const match = disposition.match(/filename="([^"]+)"/i);
    const filename = match?.[1] ?? `bijak-ppdk-report.${ext}`;
    return { blob: await response.blob(), filename };
  },

  async getAdminUsers(): Promise<{ users: UserDTO[] }> {
    if (isMockApiEnabled()) return mockApi.getAdminUsers(currentToken);
    return requestJson<{ users: UserDTO[] }>("/admin/users");
  },

  async createAdminUser(body: CreateUserRequest): Promise<{ user: UserDTO }> {
    if (isMockApiEnabled()) return mockApi.createAdminUser(currentToken, body);
    return requestJson<{ user: UserDTO }>("/admin/users", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async updateAdminUserRole(
    userId: string,
    body: UpdateUserRoleRequest,
  ): Promise<{ user: UserDTO }> {
    if (isMockApiEnabled()) return mockApi.updateAdminUserRole(currentToken, userId, body);
    return requestJson<{ user: UserDTO }>(`/admin/users/${encodeURIComponent(userId)}/role`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  async getAdminAuditLogs(params?: {
    action?: AuditAction;
    limit?: number;
  }): Promise<AuditLogsResponse> {
    if (isMockApiEnabled()) return mockApi.getAdminAuditLogs(currentToken, params);
    return requestJson<AuditLogsResponse>(
      `/admin/audit-logs${buildQuery({ action: params?.action, limit: params?.limit })}`,
    );
  },

  async healthCheck(): Promise<HealthCheckResponse> {
    if (isMockApiEnabled()) return mockApi.healthCheck();
    return requestJson<HealthCheckResponse>("/health");
  },
};
