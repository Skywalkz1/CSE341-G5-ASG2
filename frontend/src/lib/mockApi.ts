import type {
  AuditAction,
  AuditLogEntryDTO,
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
  ProgressRecordSummaryDTO,
  RegisterRequest,
  ReorderScheduleRequest,
  ReportExportFormat,
  RewardAwardDTO,
  RewardItemDTO,
  Role,
  ScheduleAssignmentDTO,
  SubmitProgressRequest,
  SubmitProgressResponse,
  TeacherAnalyticsResponse,
  TeacherNoteDTO,
  TeacherStudentSummaryDTO,
  UpdateUserRoleRequest,
  UserDTO,
} from "@bijak-ppdk/shared";
import {
  createAssignmentRequestSchema,
  createTeacherNoteRequestSchema,
  createUserRequestSchema,
  grantRewardRequestSchema,
  loginRequestSchema,
  offlineSyncRequestSchema,
  patchPreferencesRequestSchema,
  registerRequestSchema,
  reorderScheduleRequestSchema,
  submitProgressRequestSchema,
  updateUserRoleRequestSchema,
  userDtoSchema,
} from "@bijak-ppdk/shared";
import { ApiError } from "./apiClient";
import { buildProfessionalMockPdf } from "./mockPdfBuilder";
import { buildProfessionalMockXlsx } from "./mockXlsxBuilder";

// shortcut: frontend-first local mock database persisted to localStorage, replaced by Express /api/v1 once backend lands
const STORAGE_KEY = "bijak_ppdk_mock_db_v1";

interface MockUserRecord extends UserDTO {
  password: string;
}

interface MockStudentState {
  studentProfileId: string;
  userId: string;
  scheduleTitle: string;
  totalPoints: number;
  preferences: LearningPreferencesDTO;
  assignments: ScheduleAssignmentDTO[];
  awards: RewardAwardDTO[];
  notes: TeacherNoteDTO[];
}

interface MockDb {
  users: MockUserRecord[];
  activities: LearningActivityDTO[];
  rewards: RewardItemDTO[];
  students: MockStudentState[];
  progressRecords: ProgressRecordSummaryDTO[];
  auditLogs: AuditLogEntryDTO[];
}

const IDS = {
  adminUser: "11111111-1111-4111-8111-111111111111",
  teacherUser: "22222222-2222-4222-8222-222222222222",
  adamUser: "33333333-3333-4333-8333-333333333333",
  adamProfile: "33333333-3333-4333-9333-333333333331",
  saraUser: "44444444-4444-4444-8444-444444444444",
  saraProfile: "44444444-4444-4444-9444-444444444441",
  actSound: "55555555-5555-4555-8555-555555555501",
  actDaily: "55555555-5555-4555-8555-555555555502",
  actMoney: "55555555-5555-4555-8555-555555555503",
  actEmotion: "55555555-5555-4555-8555-555555555504",
  actSort: "55555555-5555-4555-8555-555555555505",
  rewStar: "66666666-6666-4666-8666-666666666601",
  rewOwl: "66666666-6666-4666-8666-666666666602",
  rewRoutine: "66666666-6666-4666-8666-666666666603",
  rewMoney: "66666666-6666-4666-8666-666666666604",
  rewCalm: "66666666-6666-4666-8666-666666666605",
} as const;

function nextUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function createInitialDb(): MockDb {
  const activities: LearningActivityDTO[] = [
    {
      id: IDS.actSound,
      slug: "sound-matching",
      title: "Sound Matching",
      description: "Listen to friendly animal and musical sounds and tap the picture.",
      activityType: "SOUND_MATCHING",
      defaultPoints: 10,
      isActive: true,
    },
    {
      id: IDS.actDaily,
      slug: "daily-living",
      title: "Daily Living Routines",
      description: "Put everyday steps like brushing teeth and washing hands in order.",
      activityType: "DAILY_LIVING",
      defaultPoints: 10,
      isActive: true,
    },
    {
      id: IDS.actMoney,
      slug: "money-shopping",
      title: "Money & Shopping",
      description: "Count Malaysian Ringgit coins and notes to match the basket total.",
      activityType: "MONEY_SHOPPING",
      defaultPoints: 10,
      isActive: true,
    },
    {
      id: IDS.actEmotion,
      slug: "emotion-matching",
      title: "Face-to-Emotion Matching",
      description: "Match clear friendly expressions with feeling words.",
      activityType: "EMOTION_MATCHING",
      defaultPoints: 10,
      isActive: true,
    },
    {
      id: IDS.actSort,
      slug: "colour-shape-sorting",
      title: "Colour & Shape Sorting",
      description: "Sort everyday items into colour and shape bins.",
      activityType: "COLOUR_SHAPE_SORTING",
      defaultPoints: 10,
      isActive: true,
    },
  ];

  const rewards: RewardItemDTO[] = [
    {
      id: IDS.rewStar,
      code: "gold_star",
      title: "Gold Star",
      rewardType: "STAR",
      pointValue: 10,
      iconKey: "star",
      isActive: true,
    },
    {
      id: IDS.rewOwl,
      code: "listening_owl_sticker",
      title: "Listening Owl Sticker",
      rewardType: "STICKER",
      pointValue: 15,
      iconKey: "owl-sticker",
      isActive: true,
    },
    {
      id: IDS.rewRoutine,
      code: "routine_helper_badge",
      title: "Routine Helper Badge",
      rewardType: "BADGE",
      pointValue: 20,
      iconKey: "routine-badge",
      isActive: true,
    },
    {
      id: IDS.rewMoney,
      code: "money_smart_sticker",
      title: "Money Smart Sticker",
      rewardType: "STICKER",
      pointValue: 15,
      iconKey: "money-sticker",
      isActive: true,
    },
    {
      id: IDS.rewCalm,
      code: "calm_explorer_badge",
      title: "Calm Explorer Badge",
      rewardType: "BADGE",
      pointValue: 25,
      iconKey: "calm-badge",
      isActive: true,
    },
  ];

  const users: MockUserRecord[] = [
    {
      id: IDS.adminUser,
      username: "admin_ppdk",
      password: "Admin@PPDK2026",
      fullName: "Admin PPDK USM",
      role: "ADMIN",
      studentProfileId: null,
      isActive: true,
      createdAt: "2026-12-01T08:00:00.000Z",
    },
    {
      id: IDS.teacherUser,
      username: "cikgu_amina",
      password: "Teacher@PPDK2026",
      fullName: "Cikgu Amina",
      role: "TEACHER",
      studentProfileId: null,
      isActive: true,
      createdAt: "2026-12-01T08:05:00.000Z",
    },
    {
      id: IDS.adamUser,
      username: "adam_student",
      password: "Child@PPDK2026",
      fullName: "Adam",
      role: "CHILD",
      studentProfileId: IDS.adamProfile,
      isActive: true,
      createdAt: "2026-12-01T08:10:00.000Z",
    },
    {
      id: IDS.saraUser,
      username: "sara_student",
      password: "Child@PPDK2026",
      fullName: "Sara",
      role: "CHILD",
      studentProfileId: IDS.saraProfile,
      isActive: true,
      createdAt: "2026-12-01T08:15:00.000Z",
    },
  ];

  const students: MockStudentState[] = [
    {
      studentProfileId: IDS.adamProfile,
      userId: IDS.adamUser,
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
          assignmentId: "77777777-7777-4777-8777-777777777701",
          scheduleOrder: 1,
          difficultyLevel: "EASY",
          isCompleted: false,
          activity: activities[0]!,
        },
        {
          assignmentId: "77777777-7777-4777-8777-777777777702",
          scheduleOrder: 2,
          difficultyLevel: "EASY",
          isCompleted: false,
          activity: activities[1]!,
        },
        {
          assignmentId: "77777777-7777-4777-8777-777777777703",
          scheduleOrder: 3,
          difficultyLevel: "EASY",
          isCompleted: false,
          activity: activities[2]!,
        },
      ],
      awards: [
        {
          awardId: "88888888-8888-4888-8888-888888888801",
          pointsEarned: 25,
          awardedAt: "2026-12-07T02:30:00.000Z",
          reward: rewards[0]!,
        },
        {
          awardId: "88888888-8888-4888-8888-888888888802",
          pointsEarned: 15,
          awardedAt: "2026-12-07T03:00:00.000Z",
          reward: rewards[1]!,
        },
      ],
      notes: [
        {
          id: "99999999-9999-4999-8999-999999999901",
          studentProfileId: IDS.adamProfile,
          content: "Adam responded cheerfully to animal sounds and used 'Hear It Again' twice.",
          teacherName: "Cikgu Amina",
          createdAt: "2026-12-07T03:15:00.000Z",
        },
        {
          id: "99999999-9999-4999-8999-999999999903",
          studentProfileId: IDS.adamProfile,
          content: "Completed morning brushing teeth routine steps with one gentle hint on Step 2.",
          teacherName: "Cikgu Amina",
          createdAt: "2026-12-06T09:10:00.000Z",
        },
      ],
    },
    {
      studentProfileId: IDS.saraProfile,
      userId: IDS.saraUser,
      scheduleTitle: "Today's Learning Board",
      totalPoints: 50,
      preferences: { audioInstructions: true, textToSpeech: true, calmMode: true, speechRate: 0.7 },
      assignments: [
        {
          assignmentId: "77777777-7777-4777-8777-777777777704",
          scheduleOrder: 1,
          difficultyLevel: "EASY",
          isCompleted: false,
          activity: activities[3]!,
        },
        {
          assignmentId: "77777777-7777-4777-8777-777777777705",
          scheduleOrder: 2,
          difficultyLevel: "MEDIUM",
          isCompleted: false,
          activity: activities[0]!,
        },
        {
          assignmentId: "77777777-7777-4777-8777-777777777706",
          scheduleOrder: 3,
          difficultyLevel: "EASY",
          isCompleted: false,
          activity: activities[4]!,
        },
      ],
      awards: [
        {
          awardId: "88888888-8888-4888-8888-888888888803",
          pointsEarned: 25,
          awardedAt: "2026-12-07T01:45:00.000Z",
          reward: rewards[4]!,
        },
        {
          awardId: "88888888-8888-4888-8888-888888888804",
          pointsEarned: 25,
          awardedAt: "2026-12-07T02:10:00.000Z",
          reward: rewards[2]!,
        },
      ],
      notes: [
        {
          id: "99999999-9999-4999-8999-999999999902",
          studentProfileId: IDS.saraProfile,
          content: "Sara prefers Calm Mode with slower speech rate (0.7x) for steady focus.",
          teacherName: "Cikgu Amina",
          createdAt: "2026-12-07T02:20:00.000Z",
        },
      ],
    },
  ];

  const progressRecords: ProgressRecordSummaryDTO[] = [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01",
      clientRecordId: "aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaa01",
      studentProfileId: IDS.adamProfile,
      activityId: IDS.actSound,
      activitySlug: "sound-matching",
      activityTitle: "Sound Matching",
      difficultyLevel: "EASY",
      completionStatus: "COMPLETED",
      score: 100,
      accuracyPct: 92,
      attemptsCount: 3,
      durationMs: 41000,
      feedbackLatencyP95Ms: 16.4,
      attemptedAt: "2026-12-07T02:25:00.000Z",
      syncedAt: "2026-12-07T02:25:02.000Z",
    },
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03",
      clientRecordId: "aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaa03",
      studentProfileId: IDS.adamProfile,
      activityId: IDS.actDaily,
      activitySlug: "daily-living",
      activityTitle: "Daily Living Routines",
      difficultyLevel: "EASY",
      completionStatus: "COMPLETED",
      score: 90,
      accuracyPct: 86,
      attemptsCount: 4,
      durationMs: 52000,
      feedbackLatencyP95Ms: 18.2,
      attemptedAt: "2026-12-06T09:05:00.000Z",
      syncedAt: "2026-12-06T09:05:03.000Z",
    },
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02",
      clientRecordId: "aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaa02",
      studentProfileId: IDS.saraProfile,
      activityId: IDS.actEmotion,
      activitySlug: "emotion-matching",
      activityTitle: "Face-to-Emotion Matching",
      difficultyLevel: "EASY",
      completionStatus: "COMPLETED",
      score: 95,
      accuracyPct: 95,
      attemptsCount: 2,
      durationMs: 36000,
      feedbackLatencyP95Ms: 14.1,
      attemptedAt: "2026-12-07T01:40:00.000Z",
      syncedAt: "2026-12-07T01:40:01.000Z",
    },
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04",
      clientRecordId: "aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaa04",
      studentProfileId: IDS.saraProfile,
      activityId: IDS.actMoney,
      activitySlug: "money-shopping",
      activityTitle: "Money & Shopping",
      difficultyLevel: "MEDIUM",
      completionStatus: "COMPLETED",
      score: 88,
      accuracyPct: 84,
      attemptsCount: 5,
      durationMs: 64000,
      feedbackLatencyP95Ms: 19.6,
      attemptedAt: "2026-12-06T03:20:00.000Z",
      syncedAt: "2026-12-06T03:20:05.000Z",
    },
  ];

  const auditLogs: AuditLogEntryDTO[] = [
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04",
      actorUsername: "adam_student",
      actorRole: "CHILD",
      action: "ACCESS_DENIED",
      targetType: "ROUTE",
      targetId: "/api/v1/admin/audit-logs",
      metadata: { method: "GET", reason: "Role CHILD denied" },
      timestamp: "2026-12-07T03:45:00.000Z",
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03",
      actorUsername: "cikgu_amina",
      actorRole: "TEACHER",
      action: "REPORT_EXPORTED",
      targetType: "REPORT",
      targetId: IDS.adamProfile,
      metadata: { format: "PDF" },
      timestamp: "2026-12-07T03:20:00.000Z",
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02",
      actorUsername: "admin_ppdk",
      actorRole: "ADMIN",
      action: "USER_CREATED",
      targetType: "USER",
      targetId: IDS.saraUser,
      metadata: { username: "sara_student", role: "CHILD" },
      timestamp: "2026-12-07T01:30:00.000Z",
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01",
      actorUsername: "cikgu_amina",
      actorRole: "TEACHER",
      action: "ACTIVITY_ASSIGNED",
      targetType: "ASSIGNMENT",
      targetId: "77777777-7777-4777-8777-777777777701",
      metadata: { student: "adam_student", activitySlug: "sound-matching" },
      timestamp: "2026-12-07T01:00:00.000Z",
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb00",
      actorUsername: "cikgu_amina",
      actorRole: "TEACHER",
      action: "LOGIN_SUCCESS",
      targetType: "USER",
      targetId: IDS.teacherUser,
      metadata: {},
      timestamp: "2026-12-07T00:55:00.000Z",
    },
  ];

  return { users, activities, rewards, students, progressRecords, auditLogs };
}

let dbCache: MockDb | null = null;

function loadDb(): MockDb {
  if (dbCache) return dbCache;
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        dbCache = JSON.parse(raw) as MockDb;
        return dbCache;
      }
    }
  } catch {
    // ignore storage read error
  }
  dbCache = createInitialDb();
  saveDb(dbCache);
  return dbCache;
}

function saveDb(db: MockDb): void {
  dbCache = db;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }
  } catch {
    // ignore quota or sandboxed storage error
  }
}

export function resetMockApiState(): void {
  dbCache = null;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

function toUserDto(record: MockUserRecord): UserDTO {
  return userDtoSchema.parse({
    id: record.id,
    username: record.username,
    fullName: record.fullName,
    role: record.role,
    studentProfileId: record.studentProfileId,
    isActive: record.isActive,
    createdAt: record.createdAt,
  });
}

function appendAudit(
  db: MockDb,
  actor: MockUserRecord | null,
  action: AuditAction,
  targetType: string,
  targetId: string | null,
  metadata: Record<string, unknown> = {},
): void {
  db.auditLogs.unshift({
    id: nextUuidV4(),
    actorUsername: actor?.username ?? null,
    actorRole: actor?.role ?? null,
    action,
    targetType,
    targetId,
    metadata,
    timestamp: new Date().toISOString(),
  });
}

function requireUser(
  db: MockDb,
  token: string | null,
  allowedRoles?: readonly Role[],
  routePath = "",
): MockUserRecord {
  if (!token || !token.startsWith("mock-jwt:")) {
    throw new ApiError(401, "UNAUTHORIZED", "Authentication required.");
  }
  const userId = token.slice("mock-jwt:".length);
  const user = db.users.find((u) => u.id === userId && u.isActive !== false);
  if (!user) {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid or expired session.");
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    appendAudit(db, user, "ACCESS_DENIED", "ROUTE", routePath || null, {
      requiredRoles: allowedRoles,
    });
    saveDb(db);
    throw new ApiError(
      403,
      "FORBIDDEN",
      `Role ${user.role} is not permitted to access this resource.`,
    );
  }
  return user;
}

function requireChildStudent(
  db: MockDb,
  token: string | null,
  routePath: string,
): { user: MockUserRecord; student: MockStudentState } {
  const user = requireUser(db, token, ["CHILD"], routePath);
  const student = db.students.find((s) => s.userId === user.id);
  if (!student) throw new ApiError(404, "NOT_FOUND", "Student profile not found.");
  return { user, student };
}

function recordProgressInternal(
  db: MockDb,
  student: MockStudentState,
  payload: SubmitProgressRequest,
): {
  status: "CREATED" | "ALREADY_SYNCED";
  record: ProgressRecordSummaryDTO;
  pointsEarned: number;
} {
  const existing = db.progressRecords.find((r) => r.clientRecordId === payload.clientRecordId);
  if (existing) {
    return { status: "ALREADY_SYNCED", record: existing, pointsEarned: 0 };
  }
  const activity = db.activities.find((a) => a.slug === payload.activitySlug);
  if (!activity) {
    throw new ApiError(404, "NOT_FOUND", `Activity '${payload.activitySlug}' not found.`);
  }

  const now = new Date().toISOString();
  const record: ProgressRecordSummaryDTO = {
    id: nextUuidV4(),
    clientRecordId: payload.clientRecordId,
    studentProfileId: student.studentProfileId,
    activityId: activity.id,
    activitySlug: activity.slug,
    activityTitle: activity.title,
    difficultyLevel: payload.difficultyLevel,
    completionStatus: payload.completionStatus,
    score: payload.score,
    accuracyPct: payload.accuracyPct,
    attemptsCount: payload.attemptsCount,
    durationMs: payload.durationMs,
    feedbackLatencyP95Ms: payload.feedbackLatencyP95Ms,
    attemptedAt: payload.attemptedAt,
    syncedAt: now,
  };
  db.progressRecords.unshift(record);

  let pointsEarned = 0;
  if (payload.completionStatus === "COMPLETED") {
    pointsEarned = activity.defaultPoints;
    student.totalPoints += pointsEarned;
    const goldStar = db.rewards[0]!;
    student.awards.unshift({
      awardId: nextUuidV4(),
      pointsEarned,
      awardedAt: now,
      reward: goldStar,
    });
    if (payload.assignmentId) {
      const target = student.assignments.find((a) => a.assignmentId === payload.assignmentId);
      if (target) target.isCompleted = true;
    }
  }

  return { status: "CREATED", record, pointsEarned };
}

export const mockApi = {
  async register(rawBody: RegisterRequest): Promise<LoginResponse> {
    const body = registerRequestSchema.parse(rawBody);
    const db = loadDb();
    if (db.users.some((u) => u.username === body.username)) {
      throw new ApiError(409, "CONFLICT", `Username '${body.username}' already exists.`);
    }
    const userId = nextUuidV4();
    const studentProfileId = nextUuidV4();
    const record: MockUserRecord = {
      id: userId,
      username: body.username,
      password: body.password,
      fullName: body.fullName,
      role: "CHILD",
      studentProfileId,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(record);

    const starterActivities = db.activities
      .filter((a) => a.slug === "sound-matching" || a.slug === "daily-living")
      .map((activity, index) => ({
        assignmentId: nextUuidV4(),
        scheduleOrder: index + 1,
        difficultyLevel: "EASY" as const,
        isCompleted: false,
        activity,
      }));

    db.students.push({
      studentProfileId,
      userId,
      scheduleTitle: "Today's Learning Board",
      totalPoints: 0,
      preferences: {
        audioInstructions: true,
        textToSpeech: true,
        calmMode: false,
        speechRate: 0.9,
      },
      assignments: starterActivities,
      awards: [],
      notes: [],
    });
    appendAudit(db, record, "USER_CREATED", "USER", userId, {
      role: "CHILD",
      username: body.username,
      selfRegistered: true,
    });
    saveDb(db);
    return { token: `mock-jwt:${userId}`, user: toUserDto(record) };
  },

  async login(rawBody: LoginRequest): Promise<LoginResponse> {
    const body = loginRequestSchema.parse(rawBody);
    const db = loadDb();
    const user = db.users.find((u) => u.username === body.username);
    if (!user || user.password !== body.password || user.isActive === false) {
      appendAudit(db, user ?? null, "LOGIN_FAILED", "USER", user?.id ?? null, {
        username: body.username,
      });
      saveDb(db);
      throw new ApiError(401, "UNAUTHORIZED", "Invalid username or password.");
    }
    appendAudit(db, user, "LOGIN_SUCCESS", "USER", user.id);
    saveDb(db);
    return { token: `mock-jwt:${user.id}`, user: toUserDto(user) };
  },

  async getMe(token: string | null): Promise<AuthMeResponse> {
    const db = loadDb();
    const user = requireUser(db, token, undefined, "/api/v1/auth/me");
    const student =
      user.role === "CHILD" ? db.students.find((s) => s.userId === user.id) : undefined;
    return { user: toUserDto(user), preferences: student ? { ...student.preferences } : undefined };
  },

  async logout(token: string | null): Promise<{ ok: true }> {
    const db = loadDb();
    const user = requireUser(db, token, undefined, "/api/v1/auth/logout");
    appendAudit(db, user, "LOGOUT", "USER", user.id);
    saveDb(db);
    return { ok: true };
  },

  async getChildSchedule(token: string | null): Promise<ChildScheduleResponse> {
    const db = loadDb();
    const { student } = requireChildStudent(db, token, "/api/v1/child/schedule");
    return {
      studentProfileId: student.studentProfileId,
      scheduleTitle: student.scheduleTitle,
      totalPoints: student.totalPoints,
      preferences: { ...student.preferences },
      assignments: [...student.assignments].sort((a, b) => a.scheduleOrder - b.scheduleOrder),
    };
  },

  async patchChildPreferences(
    token: string | null,
    rawBody: PatchPreferencesRequest,
  ): Promise<{ preferences: LearningPreferencesDTO }> {
    const body = patchPreferencesRequestSchema.parse(rawBody);
    const db = loadDb();
    const { student } = requireChildStudent(db, token, "/api/v1/child/preferences");
    student.preferences = { ...student.preferences, ...body };
    saveDb(db);
    return { preferences: { ...student.preferences } };
  },

  async getChildRewards(token: string | null): Promise<ChildRewardsResponse> {
    const db = loadDb();
    const { student } = requireChildStudent(db, token, "/api/v1/child/rewards");
    return { totalPoints: student.totalPoints, awards: [...student.awards] };
  },

  async getActivities(token: string | null): Promise<{ activities: LearningActivityDTO[] }> {
    const db = loadDb();
    requireUser(db, token, ["CHILD", "TEACHER", "ADMIN"], "/api/v1/activities");
    return { activities: db.activities.filter((a) => a.isActive !== false) };
  },

  async submitProgress(
    token: string | null,
    rawBody: SubmitProgressRequest,
  ): Promise<SubmitProgressResponse> {
    const body = submitProgressRequestSchema.parse(rawBody);
    const db = loadDb();
    const { student } = requireChildStudent(db, token, "/api/v1/progress");
    const outcome = recordProgressInternal(db, student, body);
    saveDb(db);
    return {
      status: outcome.status,
      progressRecordId: outcome.record.id,
      award:
        outcome.pointsEarned > 0
          ? {
              rewardTitle: db.rewards[0]!.title,
              rewardType: db.rewards[0]!.rewardType,
              pointsEarned: outcome.pointsEarned,
              newTotalPoints: student.totalPoints,
            }
          : null,
    };
  },

  async offlineSync(
    token: string | null,
    rawBody: OfflineSyncRequest,
  ): Promise<OfflineSyncResponse> {
    const body = offlineSyncRequestSchema.parse(rawBody);
    const db = loadDb();
    const { user, student } = requireChildStudent(db, token, "/api/v1/offline-sync");
    let syncedCount = 0;
    let alreadySyncedCount = 0;
    const results: OfflineSyncResponse["results"] = [];

    for (const item of body.records) {
      const outcome = recordProgressInternal(db, student, item);
      if (outcome.status === "CREATED") {
        syncedCount += 1;
        results.push({
          clientRecordId: item.clientRecordId,
          status: "SYNCED",
          progressRecordId: outcome.record.id,
          pointsEarned: outcome.pointsEarned,
        });
      } else {
        alreadySyncedCount += 1;
        results.push({
          clientRecordId: item.clientRecordId,
          status: "ALREADY_SYNCED",
          progressRecordId: outcome.record.id,
          pointsEarned: 0,
        });
      }
    }

    appendAudit(db, user, "OFFLINE_SYNC_COMPLETED", "PROGRESS", student.studentProfileId, {
      syncedCount,
      alreadySyncedCount,
    });
    saveDb(db);

    return {
      results,
      summary: {
        syncedCount,
        alreadySyncedCount,
        failedCount: 0,
        newTotalPoints: student.totalPoints,
      },
    };
  },

  async getTeacherStudents(
    token: string | null,
  ): Promise<{ students: TeacherStudentSummaryDTO[] }> {
    const db = loadDb();
    requireUser(db, token, ["TEACHER", "ADMIN"], "/api/v1/teacher/students");
    const students: TeacherStudentSummaryDTO[] = db.students.map((s) => {
      const user = db.users.find((u) => u.id === s.userId)!;
      const studentRecords = db.progressRecords.filter(
        (r) => r.studentProfileId === s.studentProfileId,
      );
      const completedCount = studentRecords.filter(
        (r) => r.completionStatus === "COMPLETED",
      ).length;
      return {
        studentProfileId: s.studentProfileId,
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        totalPoints: s.totalPoints,
        calmMode: s.preferences.calmMode,
        latestAccuracyPct: studentRecords[0]?.accuracyPct ?? null,
        completedCount,
      };
    });
    return { students };
  },

  async getTeacherAnalytics(
    token: string | null,
    params?: { studentProfileId?: string; activityId?: string; from?: string; to?: string },
  ): Promise<TeacherAnalyticsResponse> {
    const db = loadDb();
    requireUser(db, token, ["TEACHER", "ADMIN"], "/api/v1/teacher/analytics");
    const fromMs = params?.from ? new Date(`${params.from}T00:00:00.000+08:00`).getTime() : null;
    const toMs = params?.to ? new Date(`${params.to}T23:59:59.999+08:00`).getTime() : null;
    const filtered = db.progressRecords.filter((r) => {
      if (params?.studentProfileId && r.studentProfileId !== params.studentProfileId) return false;
      if (params?.activityId && r.activityId !== params.activityId) return false;
      const t = new Date(r.attemptedAt).getTime();
      if (fromMs !== null && t < fromMs) return false;
      if (toMs !== null && t > toMs) return false;
      return true;
    });
    const count = filtered.length;
    const avgAccuracyPct = count
      ? Number((filtered.reduce((a, r) => a + r.accuracyPct, 0) / count).toFixed(1))
      : 0;
    const avgDurationMs = count
      ? Math.round(filtered.reduce((a, r) => a + r.durationMs, 0) / count)
      : 0;
    const latencies = filtered
      .map((r) => r.feedbackLatencyP95Ms)
      .filter((v): v is number => v !== null);
    const avgFeedbackLatencyP95Ms = latencies.length
      ? Number((latencies.reduce((a, v) => a + v, 0) / latencies.length).toFixed(1))
      : null;

    return {
      avgAccuracyPct,
      avgDurationMs,
      totalAttempts: count,
      avgFeedbackLatencyP95Ms,
      recentProgress: filtered,
    };
  },

  async getStudentScheduleForTeacher(
    token: string | null,
    studentProfileId: string,
  ): Promise<{ assignments: ScheduleAssignmentDTO[] }> {
    const db = loadDb();
    requireUser(db, token, ["TEACHER", "ADMIN"], `/api/v1/teacher/schedules/${studentProfileId}`);
    const student = db.students.find((s) => s.studentProfileId === studentProfileId);
    if (!student) throw new ApiError(404, "NOT_FOUND", "Student profile not found.");
    return {
      assignments: [...student.assignments].sort((a, b) => a.scheduleOrder - b.scheduleOrder),
    };
  },

  async createAssignment(
    token: string | null,
    rawBody: CreateAssignmentRequest,
  ): Promise<{ assignment: ScheduleAssignmentDTO }> {
    const body = createAssignmentRequestSchema.parse(rawBody);
    const db = loadDb();
    const actor = requireUser(db, token, ["TEACHER", "ADMIN"], "/api/v1/teacher/assignments");
    const student = db.students.find((s) => s.studentProfileId === body.studentProfileId);
    const activity = db.activities.find((a) => a.id === body.activityId);
    if (!student || !activity)
      throw new ApiError(404, "NOT_FOUND", "Student or activity not found.");

    const assignment: ScheduleAssignmentDTO = {
      assignmentId: nextUuidV4(),
      scheduleOrder: body.scheduleOrder,
      difficultyLevel: body.difficultyLevel,
      isCompleted: false,
      activity,
    };
    student.assignments.push(assignment);
    student.assignments.sort((a, b) => a.scheduleOrder - b.scheduleOrder);
    appendAudit(db, actor, "ACTIVITY_ASSIGNED", "ASSIGNMENT", assignment.assignmentId, {
      studentProfileId: body.studentProfileId,
      activitySlug: activity.slug,
    });
    saveDb(db);
    return { assignment };
  },

  async reorderSchedule(
    token: string | null,
    studentProfileId: string,
    rawBody: ReorderScheduleRequest,
  ): Promise<{ assignments: ScheduleAssignmentDTO[] }> {
    const body = reorderScheduleRequestSchema.parse(rawBody);
    const db = loadDb();
    const actor = requireUser(
      db,
      token,
      ["TEACHER", "ADMIN"],
      `/api/v1/teacher/schedules/${studentProfileId}/reorder`,
    );
    const student = db.students.find((s) => s.studentProfileId === studentProfileId);
    if (!student) throw new ApiError(404, "NOT_FOUND", "Student profile not found.");

    const byId = new Map(student.assignments.map((a) => [a.assignmentId, a]));
    const reordered: ScheduleAssignmentDTO[] = [];
    body.orderedAssignmentIds.forEach((id, idx) => {
      const found = byId.get(id);
      if (found) {
        reordered.push({ ...found, scheduleOrder: idx + 1 });
        byId.delete(id);
      }
    });
    for (const leftover of byId.values()) {
      reordered.push({ ...leftover, scheduleOrder: reordered.length + 1 });
    }
    student.assignments = reordered;
    appendAudit(db, actor, "SCHEDULE_REORDERED", "VISUAL_SCHEDULE", studentProfileId, {
      orderedAssignmentIds: body.orderedAssignmentIds,
    });
    saveDb(db);
    return { assignments: [...student.assignments] };
  },

  async deleteAssignment(token: string | null, assignmentId: string): Promise<{ deleted: true }> {
    const db = loadDb();
    requireUser(db, token, ["TEACHER", "ADMIN"], `/api/v1/teacher/assignments/${assignmentId}`);
    for (const student of db.students) {
      const idx = student.assignments.findIndex((a) => a.assignmentId === assignmentId);
      if (idx !== -1) {
        student.assignments.splice(idx, 1);
        student.assignments.forEach((a, i) => {
          a.scheduleOrder = i + 1;
        });
        saveDb(db);
        return { deleted: true };
      }
    }
    throw new ApiError(404, "NOT_FOUND", "Assignment not found.");
  },

  async getStudentNotes(
    token: string | null,
    studentProfileId: string,
  ): Promise<{ notes: TeacherNoteDTO[] }> {
    const db = loadDb();
    requireUser(
      db,
      token,
      ["TEACHER", "ADMIN"],
      `/api/v1/teacher/students/${studentProfileId}/notes`,
    );
    const student = db.students.find((s) => s.studentProfileId === studentProfileId);
    if (!student) throw new ApiError(404, "NOT_FOUND", "Student profile not found.");
    return { notes: [...student.notes] };
  },

  async createStudentNote(
    token: string | null,
    studentProfileId: string,
    rawBody: CreateTeacherNoteRequest,
  ): Promise<{ note: TeacherNoteDTO }> {
    const body = createTeacherNoteRequestSchema.parse(rawBody);
    const db = loadDb();
    const actor = requireUser(
      db,
      token,
      ["TEACHER", "ADMIN"],
      `/api/v1/teacher/students/${studentProfileId}/notes`,
    );
    const student = db.students.find((s) => s.studentProfileId === studentProfileId);
    if (!student) throw new ApiError(404, "NOT_FOUND", "Student profile not found.");

    const note: TeacherNoteDTO = {
      id: nextUuidV4(),
      studentProfileId,
      content: body.content,
      teacherName: actor.fullName,
      createdAt: new Date().toISOString(),
    };
    student.notes.unshift(note);
    appendAudit(db, actor, "NOTE_CREATED", "TEACHER_NOTE", note.id, { studentProfileId });
    saveDb(db);
    return { note };
  },

  async getTeacherRewards(token: string | null): Promise<{ rewards: RewardItemDTO[] }> {
    const db = loadDb();
    requireUser(db, token, ["TEACHER", "ADMIN"], "/api/v1/teacher/rewards");
    return { rewards: [...db.rewards] };
  },

  async grantReward(
    token: string | null,
    rawBody: GrantRewardRequest,
  ): Promise<{ award: RewardAwardDTO; newTotalPoints: number }> {
    const body = grantRewardRequestSchema.parse(rawBody);
    const db = loadDb();
    const actor = requireUser(db, token, ["TEACHER", "ADMIN"], "/api/v1/teacher/rewards/award");
    const student = db.students.find((s) => s.studentProfileId === body.studentProfileId);
    const reward = db.rewards.find((r) => r.id === body.rewardId);
    if (!student || !reward) throw new ApiError(404, "NOT_FOUND", "Student or reward not found.");

    const pts = reward.pointValue ?? 10;
    student.totalPoints += pts;
    const award: RewardAwardDTO = {
      awardId: nextUuidV4(),
      pointsEarned: pts,
      awardedAt: new Date().toISOString(),
      reward,
    };
    student.awards.unshift(award);
    appendAudit(db, actor, "REWARD_MANAGED", "REWARD_AWARD", award.awardId, {
      studentProfileId: body.studentProfileId,
      rewardCode: reward.code,
    });
    saveDb(db);
    return { award, newTotalPoints: student.totalPoints };
  },

  async exportReport(
    token: string | null,
    params: {
      format: ReportExportFormat;
      studentProfileId?: string;
      activityId?: string;
      from?: string;
      to?: string;
    },
  ): Promise<{ blob: Blob; filename: string }> {
    const db = loadDb();
    const actor = requireUser(db, token, ["TEACHER", "ADMIN"], "/api/v1/reports/export");
    const analytics = await this.getTeacherAnalytics(token, params);
    appendAudit(db, actor, "REPORT_EXPORTED", "REPORT", params.studentProfileId ?? "ALL", {
      format: params.format,
      from: params.from ?? null,
      to: params.to ?? null,
    });
    saveDb(db);

    const { students } = await this.getTeacherStudents(token);
    const studentNameById = new Map(students.map((s) => [s.studentProfileId, s.fullName]));
    const selectedStudent = params.studentProfileId
      ? students.find((s) => s.studentProfileId === params.studentProfileId)
      : undefined;
    const selectedActivityTitle = params.activityId
      ? (db.activities.find((a) => a.id === params.activityId)?.title ?? params.activityId)
      : undefined;

    const fromMs = params.from ? new Date(`${params.from}T00:00:00.000+08:00`).getTime() : null;
    const toMs = params.to ? new Date(`${params.to}T23:59:59.999+08:00`).getTime() : null;
    const inRange = (iso: string) => {
      const t = new Date(iso).getTime();
      if (fromMs !== null && t < fromMs) return false;
      if (toMs !== null && t > toMs) return false;
      return true;
    };

    const scopeSlug = (selectedStudent?.fullName ?? "class-overview")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "class-overview";
    const today = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Kuala_Lumpur",
    }).format(new Date());
    const datePart =
      params.from && params.to
        ? `${params.from}-to-${params.to}`
        : params.from
          ? `from-${params.from}`
          : params.to
            ? `to-${params.to}`
            : today;
    const dateRangeLabel =
      params.from && params.to
        ? `${params.from} to ${params.to}`
        : params.from
          ? `From ${params.from}`
          : params.to
            ? `Up to ${params.to}`
            : "All Time";
    const buildFilename = (ext: string) => `bijak-ppdk-${scopeSlug}-${datePart}.${ext}`;

    const scopedStudentStates = params.studentProfileId
      ? db.students.filter((s) => s.studentProfileId === params.studentProfileId)
      : db.students;

    const scopedNotes = scopedStudentStates
      .flatMap((st) =>
        st.notes.map((note) => ({
          ...note,
          studentName: studentNameById.get(st.studentProfileId) ?? "Student",
        })),
      )
      .filter((n) => inRange(n.createdAt))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const scopedAwards = scopedStudentStates
      .flatMap((st) =>
        st.awards.map((award) => ({
          ...award,
          studentName: studentNameById.get(st.studentProfileId) ?? "Student",
        })),
      )
      .filter((a) => inRange(a.awardedAt))
      .sort((a, b) => b.awardedAt.localeCompare(a.awardedAt));

    if (params.format === "CSV") {
      const escapeCsv = (raw: string | number | null | undefined): string => {
        if (raw === null || raw === undefined) return "";
        let value = String(raw);
        if (/^[=+\-@\t\r]/.test(value)) value = `'${value}`;
        return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
      };
      const fmtMyt = (iso: string): string => {
        try {
          const parts = new Intl.DateTimeFormat("en-CA", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: "Asia/Kuala_Lumpur",
          }).formatToParts(new Date(iso));
          const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
          return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
        } catch {
          return iso.slice(0, 16).replace("T", " ");
        }
      };

      const header = [
        "Student",
        "Activity",
        "Difficulty",
        "Status",
        "Score",
        "Accuracy (%)",
        "Attempts",
        "Duration (s)",
        "Feedback Latency P95 (ms)",
        "Attempted At (MYT)",
      ]
        .map(escapeCsv)
        .join(",");

      const rows = analytics.recentProgress.map((r) =>
        [
          studentNameById.get(r.studentProfileId) ?? r.studentProfileId,
          r.activityTitle,
          r.difficultyLevel,
          r.completionStatus,
          r.score,
          r.accuracyPct,
          r.attemptsCount,
          Math.max(0, Math.round(r.durationMs / 1000)),
          r.feedbackLatencyP95Ms ?? "",
          fmtMyt(r.attemptedAt),
        ]
          .map(escapeCsv)
          .join(","),
      );

      return {
        blob: new Blob([`\uFEFF${[header, ...rows].join("\r\n")}\r\n`], {
          type: "text/csv; charset=utf-8",
        }),
        filename: buildFilename("csv"),
      };
    }

    if (params.format === "XLSX") {
      const bytes = buildProfessionalMockXlsx({
        actor: { fullName: actor.fullName, username: actor.username },
        analytics,
        students,
        selectedStudent,
        selectedActivityTitle,
        dateRangeLabel,
        notes: scopedNotes,
        awards: scopedAwards,
      });
      return {
        blob: new Blob([bytes.buffer as ArrayBuffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        filename: buildFilename("xlsx"),
      };
    }

    const pdfBody = buildProfessionalMockPdf({
      actor: { fullName: actor.fullName, username: actor.username },
      analytics,
      students,
      selectedStudent,
      selectedActivityTitle,
      dateRangeLabel,
      notes: scopedNotes,
      awards: scopedAwards,
    });
    return {
      blob: new Blob([pdfBody], { type: "application/pdf" }),
      filename: buildFilename("pdf"),
    };
  },

  async getAdminUsers(token: string | null): Promise<{ users: UserDTO[] }> {
    const db = loadDb();
    requireUser(db, token, ["ADMIN"], "/api/v1/admin/users");
    return { users: db.users.map(toUserDto) };
  },

  async createAdminUser(
    token: string | null,
    rawBody: CreateUserRequest,
  ): Promise<{ user: UserDTO }> {
    const body = createUserRequestSchema.parse(rawBody);
    const db = loadDb();
    const actor = requireUser(db, token, ["ADMIN"], "/api/v1/admin/users");
    if (db.users.some((u) => u.username === body.username)) {
      throw new ApiError(409, "CONFLICT", `Username '${body.username}' already exists.`);
    }
    const userId = nextUuidV4();
    const studentProfileId = body.role === "CHILD" ? nextUuidV4() : null;
    const record: MockUserRecord = {
      id: userId,
      username: body.username,
      password: body.password,
      fullName: body.fullName,
      role: body.role,
      studentProfileId,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(record);
    if (studentProfileId) {
      db.students.push({
        studentProfileId,
        userId,
        scheduleTitle: "Today's Learning Board",
        totalPoints: 0,
        preferences: {
          audioInstructions: true,
          textToSpeech: true,
          calmMode: false,
          speechRate: 0.9,
        },
        assignments: [],
        awards: [],
        notes: [],
      });
    }
    appendAudit(db, actor, "USER_CREATED", "USER", userId, {
      role: body.role,
      username: body.username,
    });
    saveDb(db);
    return { user: toUserDto(record) };
  },

  async updateAdminUserRole(
    token: string | null,
    userId: string,
    rawBody: UpdateUserRoleRequest,
  ): Promise<{ user: UserDTO }> {
    const body = updateUserRoleRequestSchema.parse(rawBody);
    const db = loadDb();
    const actor = requireUser(db, token, ["ADMIN"], `/api/v1/admin/users/${userId}/role`);
    const target = db.users.find((u) => u.id === userId);
    if (!target) throw new ApiError(404, "NOT_FOUND", "User not found.");
    if (body.role !== undefined) target.role = body.role;
    if (body.isActive !== undefined) target.isActive = body.isActive;
    appendAudit(db, actor, "ROLE_UPDATED", "USER", target.id, {
      role: target.role,
      isActive: target.isActive,
    });
    saveDb(db);
    return { user: toUserDto(target) };
  },

  async getAdminAuditLogs(
    token: string | null,
    params?: { action?: AuditAction; limit?: number },
  ): Promise<AuditLogsResponse> {
    const db = loadDb();
    requireUser(db, token, ["ADMIN"], "/api/v1/admin/audit-logs");
    const limit = params?.limit ?? 50;
    const filtered = params?.action
      ? db.auditLogs.filter((l) => l.action === params.action)
      : db.auditLogs;
    return { logs: filtered.slice(0, limit) };
  },

  async healthCheck(): Promise<HealthCheckResponse> {
    return { status: "ok", database: "connected", timestamp: new Date().toISOString() };
  },
};
