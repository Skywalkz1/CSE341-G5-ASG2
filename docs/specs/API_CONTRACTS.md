# Backend API Routes & Contracts — Bijak PPDK

> **Purpose:** Exact REST API contract under `/api/v1/*` between `frontend/` and `backend/api/`. Every endpoint specifies its RBAC guard, request payload, response envelope, error codes, and whether it records an `AuditLog` event.

---

## 1. Conventions

- **Base URL:** `/api/v1` (e.g., `http://localhost:4000/api/v1`)
- **Authentication Header:** `Authorization: Bearer <jwt_token>`
- **Standard Error Envelope:**
  ```json
  {
    "error": {
      "code": "FORBIDDEN",
      "message": "Role CHILD is not permitted to access this resource."
    }
  }
  ```
- **Standard Status Codes:** `200 OK`, `201 Created`, `400 Bad Request` (Zod validation), `401 Unauthorized` (missing/invalid JWT), `403 Forbidden` (wrong role or cross-student access — **auto-logged to `audit_logs` as `ACCESS_DENIED`**), `404 Not Found`, `409 Conflict`, `500 Internal Server Error`.

---

## 2. Authentication (`backend/api/authRoutes.ts`)

### `POST /api/v1/auth/register`
- **Access:** Public (always creates a `CHILD` account with `StudentProfile`, `LearningPreferences`, and `VisualSchedule`; `TEACHER` and `ADMIN` accounts remain restricted to `POST /api/v1/admin/users`)
- **AuditLog:** `USER_CREATED` (`metadata.selfRegistered = true`)
- **Request:**
  ```json
  { "fullName": "Aisyah", "username": "aisyah_student", "password": "Child@PPDK2026" }
  ```
- **Response (`201 Created`):** Same `{ "token": "<jwt>", "user": { ... } }` shape as `POST /api/v1/auth/login` (`409 Conflict` if username already exists).

### `POST /api/v1/auth/login`
- **Access:** Public
- **AuditLog:** `LOGIN_SUCCESS` or `LOGIN_FAILED`
- **Request:**
  ```json
  { "username": "adam_student", "password": "Child@PPDK2026" }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "token": "<jwt>",
    "user": {
      "id": "uuid",
      "username": "adam_student",
      "fullName": "Adam",
      "role": "CHILD",
      "studentProfileId": "uuid-or-null"
    }
  }
  ```

### `GET /api/v1/auth/me`
- **Access:** Authenticated (`CHILD`, `TEACHER`, `ADMIN`)
- **Response (`200 OK`):** Returns `{ "user": { ... }, "preferences": { ... } }` (`preferences` included when role is `CHILD`).

### `POST /api/v1/auth/logout`
- **Access:** Authenticated (`CHILD`, `TEACHER`, `ADMIN`)
- **AuditLog:** `LOGOUT`
- **Response (`200 OK`):** `{ "ok": true }`

---

## 3. Child Learning, Preferences & Schedule (`backend/api/childRoutes.ts`)

### `GET /api/v1/child/schedule`
Returns the authenticated child's `VisualSchedule` (ordered `ActivityAssignment` items), `LearningPreferences`, and current `totalPoints` (cached locally by `OfflineSyncService` for offline play).
- **Access:** `CHILD` (strictly scoped to `req.user.id`)
- **Response (`200 OK`):**
  ```json
  {
    "studentProfileId": "uuid",
    "scheduleTitle": "Today's Learning Board",
    "totalPoints": 40,
    "preferences": {
      "audioInstructions": true,
      "textToSpeech": true,
      "calmMode": false,
      "speechRate": 0.9
    },
    "assignments": [
      {
        "assignmentId": "uuid",
        "scheduleOrder": 1,
        "difficultyLevel": "EASY",
        "isCompleted": false,
        "activity": {
          "id": "uuid",
          "slug": "sound-matching",
          "title": "Sound Matching",
          "activityType": "SOUND_MATCHING",
          "defaultPoints": 10
        }
      }
    ]
  }
  ```

### `PATCH /api/v1/child/preferences`
Updates the authenticated child's sensory/accessibility settings (Calm Mode, audio instructions, TTS, speech rate).
- **Access:** `CHILD` (own profile only)
- **Request:**
  ```json
  {
    "audioInstructions": true,
    "textToSpeech": true,
    "calmMode": true,
    "speechRate": 0.85
  }
  ```
- **Response (`200 OK`):** `{ "preferences": { ... } }`

### `GET /api/v1/child/rewards`
Returns earned stars, stickers, badges, and `totalPoints`.
- **Access:** `CHILD` (own profile only)
- **Response (`200 OK`):**
  ```json
  {
    "totalPoints": 50,
    "awards": [
      {
        "awardId": "uuid",
        "pointsEarned": 10,
        "awardedAt": "2026-12-08T02:30:00.000Z",
        "reward": { "code": "gold_star", "title": "Gold Star", "rewardType": "STAR", "iconKey": "star" }
      }
    ]
  }
  ```

---

## 4. Activities & Progress (`activityRoutes.ts`, `progressRoutes.ts`, `offlineSyncRoutes.ts`)

### `GET /api/v1/activities`
Lists active registered `LearningActivity` metadata.
- **Access:** Authenticated (`CHILD`, `TEACHER`, `ADMIN`)
- **Response (`200 OK`):** `{ "activities": [ { "id": "uuid", "slug": "sound-matching", "title": "...", "activityType": "SOUND_MATCHING", "defaultPoints": 10 } ] }`

### `POST /api/v1/progress`
Submits a single activity result online. Idempotent on `clientRecordId`. Automatically marks matching `assignmentId` completed and awards points/stars when `completionStatus === "COMPLETED"`.
- **Access:** `CHILD` (own profile only)
- **Request:**
  ```json
  {
    "clientRecordId": "uuid-v4-generated-on-client",
    "activitySlug": "sound-matching",
    "assignmentId": "uuid-or-null",
    "difficultyLevel": "EASY",
    "completionStatus": "COMPLETED",
    "score": 100,
    "accuracyPct": 100,
    "attemptsCount": 3,
    "durationMs": 42000,
    "feedbackLatencyP95Ms": 18.4,
    "attemptedAt": "2026-12-08T02:35:00.000Z"
  }
  ```
- **Response (`201 Created` or `200 OK` if already synced):**
  ```json
  {
    "status": "CREATED",
    "progressRecordId": "uuid",
    "award": {
      "rewardTitle": "Gold Star",
      "rewardType": "STAR",
      "pointsEarned": 10,
      "newTotalPoints": 50
    }
  }
  ```

### `POST /api/v1/offline-sync`
Batch synchronization endpoint called by `OfflineSyncService.synchronise()` when Wi-Fi reconnects.
- **Access:** `CHILD` (own profile only)
- **AuditLog:** `OFFLINE_SYNC_COMPLETED` (logs synced & deduplicated counts)
- **Request:**
  ```json
  {
    "records": [
      {
        "clientRecordId": "uuid-v4",
        "activitySlug": "daily-living",
        "assignmentId": "uuid-or-null",
        "difficultyLevel": "EASY",
        "completionStatus": "COMPLETED",
        "score": 90,
        "accuracyPct": 85.5,
        "attemptsCount": 4,
        "durationMs": 55000,
        "feedbackLatencyP95Ms": 14.2,
        "attemptedAt": "2026-12-08T02:40:00.000Z"
      }
    ]
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "results": [
      { "clientRecordId": "uuid-v4", "status": "SYNCED", "progressRecordId": "uuid", "pointsEarned": 10 }
    ],
    "summary": { "syncedCount": 1, "alreadySyncedCount": 0, "failedCount": 0, "newTotalPoints": 60 }
  }
  ```

---

## 5. Teacher Dashboard & Reporting (`teacherRoutes.ts`, `reportRoutes.ts`)

> **Access for all routes in Section 5:** `TEACHER` or `ADMIN`. Calling any of these as `CHILD` returns `403 Forbidden` and logs `ACCESS_DENIED`.

### `GET /api/v1/teacher/students`
Lists all student profiles with latest accuracy, total points, calm mode status, and completed count.

### `GET /api/v1/teacher/analytics?studentProfileId=&activityId=`
Returns aggregated accuracy (`avgAccuracyPct`), average completion time (`avgDurationMs`), total attempts, average p95 feedback latency, and recent `ProgressRecord` list—filterable by `studentProfileId` and/or `activityId`.

### `POST /api/v1/teacher/assignments`
Assigns a learning activity with difficulty level and schedule order to a student's `VisualSchedule`.
- **AuditLog:** `ACTIVITY_ASSIGNED`
- **Request:**
  ```json
  {
    "studentProfileId": "uuid",
    "activityId": "uuid",
    "difficultyLevel": "MEDIUM",
    "scheduleOrder": 2
  }
  ```
- **Response (`201 Created`):** `{ "assignment": { ... } }`

### `GET /api/v1/teacher/schedules/:studentProfileId`
Lists a student's assignments in First-Then order (called by `AssignmentsPage`).
- **Response (`200 OK`):** `{ "assignments": [ ... ] }`

### `PATCH /api/v1/teacher/schedules/:studentProfileId/reorder`
Reorders a student's First-Then visual schedule assignments.
- **AuditLog:** `SCHEDULE_REORDERED`
- **Request:** `{ "orderedAssignmentIds": ["uuid-1", "uuid-2", "uuid-3"] }`
- **Response (`200 OK`):** `{ "assignments": [ ... ] }`

### `DELETE /api/v1/teacher/assignments/:assignmentId`
Removes an assignment from a student's schedule.
- **Response (`200 OK`):** `{ "deleted": true }`

### `GET /api/v1/teacher/students/:studentProfileId/notes`
Lists timestamped `TeacherNote` records for a student (newest first).

### `POST /api/v1/teacher/students/:studentProfileId/notes`
Creates a timestamped observation note on a student's profile.
- **AuditLog:** `NOTE_CREATED`
- **Request:** `{ "content": "Responded very well to Calm Mode during Sound Matching." }`
- **Response (`201 Created`):** `{ "note": { "id": "uuid", "content": "...", "teacherName": "Cikgu Amina", "createdAt": "..." } }`

### `GET /api/v1/teacher/rewards`
Lists all reward items in the catalogue.

### `POST /api/v1/teacher/rewards/award`
Manually grants a star, sticker, or badge to a student.
- **AuditLog:** `REWARD_MANAGED`
- **Request:** `{ "studentProfileId": "uuid", "rewardId": "uuid" }`
- **Response (`201 Created`):** `{ "award": { ... }, "newTotalPoints": 70 }`

### `GET /api/v1/reports/export?format=PDF|CSV&studentProfileId=&activityId=`
Generates and streams a real downloadable **PDF** (`application/pdf` via `pdfkit`) or **CSV** (`text/csv; charset=utf-8`) progress report.
- **AuditLog:** `REPORT_EXPORTED`
- **Headers:** `Content-Disposition: attachment; filename="bijak-ppdk-report.<pdf|csv>"`

---

## 6. Administration (`backend/api/adminRoutes.ts`)

> **Access for all routes in Section 6:** `ADMIN` ONLY. Calling as `CHILD` or `TEACHER` returns `403 Forbidden` and logs `ACCESS_DENIED`.

### `GET /api/v1/admin/users`
Lists all users (never includes `passwordHash`).

### `POST /api/v1/admin/users`
Creates a new user (`CHILD`, `TEACHER`, or `ADMIN`). If `role === "CHILD"`, automatically creates their `StudentProfile`, `LearningPreferences`, and `VisualSchedule` inside one database transaction.
- **AuditLog:** `USER_CREATED`
- **Request:** `{ "username": "new_user", "password": "...", "fullName": "...", "role": "CHILD" }`
- **Response (`201 Created`):** `{ "user": { ... } }`

### `PATCH /api/v1/admin/users/:userId/role`
Updates a user's `role` or `isActive` status.
- **AuditLog:** `ROLE_UPDATED`
- **Request:** `{ "role": "TEACHER", "isActive": true }`
- **Error (`409 Conflict`):** an admin cannot change their own role or status, which prevents a lockout.
- **Response (`200 OK`):** `{ "user": { ... } }`

### `GET /api/v1/admin/audit-logs?action=&limit=50`
Returns read-only system `AuditLog` entries ordered newest first.
- **Response (`200 OK`):**
  ```json
  {
    "logs": [
      {
        "id": "uuid",
        "actorUsername": "adam_student",
        "actorRole": "CHILD",
        "action": "ACCESS_DENIED",
        "targetType": "ROUTE",
        "targetId": "/api/v1/admin/audit-logs",
        "metadata": { "method": "GET" },
        "timestamp": "2026-12-08T02:45:00.000Z"
      }
    ]
  }
  ```

---

## 7. Health Check

### `GET /api/v1/health`
- **Access:** Public
- **Response (`200 OK`):** `{ "status": "ok", "database": "connected", "timestamp": "..." }`
