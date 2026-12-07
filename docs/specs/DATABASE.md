# Database Schema Cheatsheet — Bijak PPDK

> **Purpose:** Canonical single source of truth for PostgreSQL 16 tables, columns, Prisma enums, constraints, and seed records. Every teammate and AI coding agent must use these exact names—never invent columns or bypass `database/repository/`.

---

## 1. Enums (Exact Values)

```prisma
enum Role {
  CHILD
  TEACHER
  ADMIN
}

enum ActivityType {
  SOUND_MATCHING
  DAILY_LIVING
  MONEY_SHOPPING
  EMOTION_MATCHING
  COLOUR_SHAPE_SORTING
}

enum DifficultyLevel {
  EASY
  MEDIUM
  HARD
}

enum CompletionStatus {
  IN_PROGRESS
  COMPLETED
}

enum RewardType {
  STAR
  STICKER
  BADGE
}

enum AuditAction {
  LOGIN_SUCCESS
  LOGIN_FAILED
  LOGOUT
  ACCESS_DENIED
  USER_CREATED
  ROLE_UPDATED
  ACTIVITY_ASSIGNED
  SCHEDULE_REORDERED
  NOTE_CREATED
  REWARD_MANAGED
  REPORT_EXPORTED
  OFFLINE_SYNC_COMPLETED
}
```

---

## 2. Tables & Columns (PostgreSQL `snake_case` ↔ Prisma/TS `camelCase`)

### `users` (Maps A1: `User`, `Child`, `Teacher`, `Admin`)
Core authentication and role identity table.

| Column (`snake_case`) | Prisma Field (`camelCase`) | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `username` | `username` | `VARCHAR(64) UNIQUE NOT NULL` | Login handle |
| `password_hash` | `passwordHash` | `VARCHAR(255) NOT NULL` | `bcryptjs` hash (never returned in API responses) |
| `full_name` | `fullName` | `VARCHAR(120) NOT NULL` | Display name |
| `role` | `role` | `Role NOT NULL` | `CHILD` \| `TEACHER` \| `ADMIN` |
| `is_active` | `isActive` | `BOOLEAN NOT NULL DEFAULT true` | Soft-disable without breaking audit history |
| `created_at` | `createdAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

---

### `student_profiles` (Maps A1: `StudentProfile`)
1-to-1 profile owned by every `CHILD` user.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `userId` | `UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE` | |
| `date_of_birth` | `dateOfBirth` | `DATE NULL` | Optional |
| `support_summary` | `supportSummary` | `TEXT NOT NULL DEFAULT ''` | Learning/sensory support summary |
| `total_points` | `totalPoints` | `INTEGER NOT NULL DEFAULT 0` | Denormalized total updated transactionally on `reward_awards` insert |
| `created_at` | `createdAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

---

### `learning_preferences` (Maps A1: `LearningPreferences`)
1-to-1 sensory and accessibility configuration for each child.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `student_profile_id` | `studentProfileId` | `UUID UNIQUE NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE` | |
| `audio_instructions` | `audioInstructions` | `BOOLEAN NOT NULL DEFAULT true` | Enable sound cues & voice prompts |
| `text_to_speech` | `textToSpeech` | `BOOLEAN NOT NULL DEFAULT true` | Enable Web Speech API read-aloud |
| `calm_mode` | `calmMode` | `BOOLEAN NOT NULL DEFAULT false` | Muted palette, 0ms motion, no sudden chimes |
| `speech_rate` | `speechRate` | `DOUBLE PRECISION NOT NULL DEFAULT 0.9` | `0.6` to `1.2` (slightly slower default for clarity) |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

---

### `learning_activities` (Maps A1: `LearningActivity`)
Catalogue of registered learning activity plugins.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `slug` | `slug` | `VARCHAR(64) UNIQUE NOT NULL` | Must match `ActivityPlugin.slug` (e.g. `sound-matching`) |
| `title` | `title` | `VARCHAR(120) NOT NULL` | |
| `description` | `description` | `TEXT NOT NULL` | |
| `activity_type` | `activityType` | `ActivityType NOT NULL` | |
| `default_points` | `defaultPoints` | `INTEGER NOT NULL DEFAULT 10` | Base star/point reward on completion |
| `is_active` | `isActive` | `BOOLEAN NOT NULL DEFAULT true` | |
| `created_at` | `createdAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

---

### `visual_schedules` (Maps A1: `VisualSchedule`)
1-to-1 ordered task board ("First This → Then That") per child.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `student_profile_id` | `studentProfileId` | `UUID UNIQUE NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE` | |
| `title` | `title` | `VARCHAR(120) NOT NULL DEFAULT 'Today''s Learning Board'` | |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

---

### `activity_assignments` (Maps A1: `ActivityAssignment`)
Activities assigned by a Teacher to a Child's `VisualSchedule`, with difficulty and sequence order.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `visual_schedule_id` | `visualScheduleId` | `UUID NOT NULL REFERENCES visual_schedules(id) ON DELETE CASCADE` | |
| `student_profile_id` | `studentProfileId` | `UUID NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE` | |
| `activity_id` | `activityId` | `UUID NOT NULL REFERENCES learning_activities(id)` | |
| `assigned_by_teacher_id` | `assignedByTeacherId` | `UUID NOT NULL REFERENCES users(id)` | |
| `difficulty_level` | `difficultyLevel` | `DifficultyLevel NOT NULL DEFAULT 'EASY'` | |
| `schedule_order` | `scheduleOrder` | `INTEGER NOT NULL` | 1-based position in First-Then board |
| `is_completed` | `isCompleted` | `BOOLEAN NOT NULL DEFAULT false` | Auto-advances board when `true` |
| `created_at` | `createdAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

**Index:** `(student_profile_id, schedule_order ASC)`

---

### `progress_records` (Maps A1: `ProgressRecord`)
Tracks every completed or attempted activity, including offline-synced outcomes and `<100ms` latency telemetry.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `client_record_id` | `clientRecordId` | `UUID UNIQUE NOT NULL` | **Idempotency key** generated on client for `OfflineSyncService` |
| `student_profile_id` | `studentProfileId` | `UUID NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE` | |
| `activity_id` | `activityId` | `UUID NOT NULL REFERENCES learning_activities(id)` | |
| `assignment_id` | `assignmentId` | `UUID NULL REFERENCES activity_assignments(id) ON DELETE SET NULL` | |
| `difficulty_level` | `difficultyLevel` | `DifficultyLevel NOT NULL` | |
| `completion_status` | `completionStatus` | `CompletionStatus NOT NULL` | `IN_PROGRESS` \| `COMPLETED` |
| `score` | `score` | `INTEGER NOT NULL` | `0–100` |
| `accuracy_pct` | `accuracyPct` | `DOUBLE PRECISION NOT NULL` | `0.0–100.0` (for Teacher Analytics) |
| `attempts_count` | `attemptsCount` | `INTEGER NOT NULL DEFAULT 1` | Includes gentle retries |
| `duration_ms` | `durationMs` | `INTEGER NOT NULL` | Completion time in ms (for Teacher Analytics) |
| `feedback_latency_p95_ms` | `feedbackLatencyP95Ms` | `DOUBLE PRECISION NULL` | Measured client tap-to-feedback p95 ms (Performance QA proof) |
| `attempted_at` | `attemptedAt` | `TIMESTAMPTZ NOT NULL` | Client timestamp when child completed activity |
| `synced_at` | `syncedAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | Server timestamp when stored/synced |
| `created_at` | `createdAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

**Indexes:** `(student_profile_id, attempted_at DESC)`, `(activity_id, attempted_at DESC)`

---

### `rewards` (Maps A1: `Reward`)
Catalogue of stars, stickers, and badges.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `code` | `code` | `VARCHAR(64) UNIQUE NOT NULL` | e.g., `gold_star`, `listening_owl_sticker`, `daily_hero_badge` |
| `title` | `title` | `VARCHAR(120) NOT NULL` | |
| `reward_type` | `rewardType` | `RewardType NOT NULL` | `STAR` \| `STICKER` \| `BADGE` |
| `point_value` | `pointValue` | `INTEGER NOT NULL` | |
| `icon_key` | `iconKey` | `VARCHAR(64) NOT NULL` | Maps to clean SVG asset key |
| `is_active` | `isActive` | `BOOLEAN NOT NULL DEFAULT true` | |
| `created_at` | `createdAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

---

### `reward_awards` (Maps A1: `RewardAward`)
Records rewards earned through activities or granted manually by a Teacher.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `student_profile_id` | `studentProfileId` | `UUID NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE` | |
| `reward_id` | `rewardId` | `UUID NOT NULL REFERENCES rewards(id)` | |
| `progress_record_id` | `progressRecordId` | `UUID NULL REFERENCES progress_records(id) ON DELETE SET NULL` | Populated for automatic activity awards |
| `awarded_by_teacher_id` | `awardedByTeacherId` | `UUID NULL REFERENCES users(id)` | Populated when manually granted by Teacher |
| `points_earned` | `pointsEarned` | `INTEGER NOT NULL` | |
| `awarded_at` | `awardedAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

**Index:** `(student_profile_id, awarded_at DESC)`

---

### `teacher_notes` (Maps A1: `TeacherNote`)
Timestamped developmental observations written by teachers on a student profile.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `student_profile_id` | `studentProfileId` | `UUID NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE` | |
| `teacher_id` | `teacherId` | `UUID NOT NULL REFERENCES users(id)` | |
| `content` | `content` | `TEXT NOT NULL` | Max 2000 chars validated by Zod |
| `created_at` | `createdAt` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

**Index:** `(student_profile_id, created_at DESC)`

---

### `audit_logs` (Maps A1: `AuditLog`)
**Append-only** accountability trail for authentication, RBAC denials, admin changes, teacher actions, exports, and syncs.

| Column | Prisma Field | Type & Constraints | Notes |
|---|---|---|---|
| `id` | `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `actor_user_id` | `actorUserId` | `UUID NULL REFERENCES users(id) ON DELETE SET NULL` | Nullable for failed login attempts |
| `actor_role` | `actorRole` | `Role NULL` | Role snapshot at time of action |
| `action` | `action` | `AuditAction NOT NULL` | |
| `target_type` | `targetType` | `VARCHAR(64) NOT NULL` | e.g., `USER`, `ASSIGNMENT`, `REPORT`, `PROGRESS` |
| `target_id` | `targetId` | `VARCHAR(64) NULL` | Entity UUID or route path |
| `metadata_json` | `metadataJson` | `JSONB NOT NULL DEFAULT '{}'` | Contextual info (never store passwords/tokens) |
| `ip_address` | `ipAddress` | `VARCHAR(64) NULL` | Request IP |
| `timestamp` | `timestamp` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | |

**Indexes:** `(timestamp DESC)`, `(action, timestamp DESC)`

---

## 3. Deterministic Seed Data (`database/migrations/seed.ts`)

Running `npm run db:seed` must be idempotent (`upsert`) and create:
1. **4 Demo Users:**
   - `admin_ppdk` (`ADMIN`) — Admin PPDK USM
   - `cikgu_amina` (`TEACHER`) — Cikgu Amina
   - `adam_student` (`CHILD`, `calmMode: false`) — Adam (Standard Mode demo)
   - `sara_student` (`CHILD`, `calmMode: true`) — Sara (Calm Mode pre-enabled demo)
2. **5 Registered Activities** matching `frontend/activities/registry.ts`:
   - `sound-matching` (`SOUND_MATCHING`)
   - `daily-living` (`DAILY_LIVING`)
   - `money-shopping` (`MONEY_SHOPPING`)
   - `emotion-matching` (`EMOTION_MATCHING`)
   - `colour-shape-sorting` (`COLOUR_SHAPE_SORTING`)
3. **Initial Visual Schedules & Assignments** (3–4 ordered activities assigned to Adam & Sara so First-Then works immediately upon login).
4. **Seeded Progress Records, Teacher Notes & Rewards** (Gold Star, Listening Owl Sticker, Routine Helper Badge, Money Smart Sticker, Calm Explorer Badge) so Teacher Analytics & PDF/CSV exports have realistic baseline data on first run.

---

## 4. Query & Migration Conventions

1. **Strict Column Mapping:** Every Prisma model uses `@map("snake_case")` for columns and `@@map("plural_snake_case")` for tables so PostgreSQL follows `snake_case` while TypeScript stays `camelCase`.
2. **Repository-Only Access:** Only files inside `database/repository/` may call `prisma.*`. All other backend modules import repository functions.
3. **Immutable Audit Logs:** `auditLogRepository.ts` must ONLY export `createAuditLog()` and `listAuditLogs()`. Never expose `update` or `delete`.
4. **No Unapproved Schema Changes:** Any column or enum change must update `database/models/schema.prisma`, generate a Prisma migration in `database/migrations/`, and update this file + `shared/src/` in the same PR.
