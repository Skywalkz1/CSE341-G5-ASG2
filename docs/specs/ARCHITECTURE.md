# System Architecture & Directory Map — Bijak PPDK

> **Purpose:** Complete structural map tying Assignment 1's 4+1 Views directly to the Assignment 2 repository layout, dependency boundaries, and the 5 Quality Attribute mechanisms.

---

## 1. Repository Directory Structure (1:1 Alignment with A1 Figure 3)

```text
CSE341-G5-ASG2/
├── README.md                         # Setup, seeded credentials, QA verification guide
├── PRD.md                            # Master product & QA specification
├── AGENTS.md                         # AI agent & teammate guardrail contract
├── TASKS.md                          # Sprint & slice progress tracker
├── docker-compose.yml                # PostgreSQL 16 (+ optional app container)
├── package.json                      # npm workspaces root (shared, database, backend, frontend)
├── docs/
│   ├── assignment/                   # Original A1 report & A2 instructions
│   └── specs/                        # Canonical technical specs (this folder)
│       ├── TECH_STACK.md
│       ├── ARCHITECTURE.md
│       ├── DATABASE.md
│       ├── API_CONTRACTS.md
│       └── DESIGN.md
│
├── shared/                           # Pure TypeScript types, enums & Zod schemas (zero runtime coupling)
│   └── src/
│       ├── enums.ts                  # Role, ActivityType, DifficultyLevel, RewardType, AuditAction
│       ├── types.ts                  # Shared DTOs & ActivityPlugin contract types
│       └── schemas.ts                # Zod request/response validation schemas
│
├── frontend/                         # === A1 LAYER 1: FRONTEND (React 19 + Vite + PWA) ===
│   ├── public/
│   │   ├── audio/                    # Preloaded static audio clips (animals, instruments, gentle chime)
│   │   └── illustrations/            # Flat custom SVG assets for activities
│   └── src/
│       ├── main.tsx
│       ├── App.tsx                   # Role-guarded router & providers
│       ├── styles/
│       │   └── theme.css             # Warm Classroom Storybook + Calm Mode CSS variables
│       ├── pages/                    # [A1 Package: pages] — imports activities/ and ui_components/
│       │   ├── auth/                 # LoginPage.tsx
│       │   ├── child/                # ChildHomePage.tsx (First-Then), ActivityRunnerPage.tsx, RewardsPage.tsx, PreferencesPage.tsx
│       │   ├── teacher/              # TeacherDashboardPage.tsx, StudentDetailPage.tsx, AssignmentsPage.tsx, ReportsPage.tsx, ManageRewardsPage.tsx
│       │   └── admin/                # AdminUsersPage.tsx, AdminAuditLogsPage.tsx
│       ├── activities/               # [A1 Package: activities] — imports ui_components/ ONLY (never pages/)
│       │   ├── types.ts              # ActivityPlugin interface & plugin metadata
│       │   ├── registry.ts           # Plugin registry (auto/single-line registration)
│       │   ├── sound-matching/       # Animal & Musical Instrument Sound Matching
│       │   ├── daily-living/         # Ordered Daily Living Routines (e.g., brushing teeth)
│       │   ├── money-shopping/       # Virtual Basket + MYR Coins & Notes
│       │   ├── emotion-matching/     # Face-to-Emotion Matching
│       │   └── colour-shape-sorting/ # 5th drop-in plugin proving zero-core-change extensibility
│       ├── ui_components/            # [A1 Package: ui_components] — leaf UI primitives (no pages/ or activities/ imports)
│       │   ├── Button.tsx            # Enforces >=48px floor, >=64px child variant
│       │   ├── Card.tsx              # Tactile Montessori card (flattens in Calm Mode)
│       │   ├── FirstThenBoard.tsx    # A1 VisualSchedule ("First This -> Then That")
│       │   ├── GentleFeedbackBanner.tsx # Non-punitive retry + hint/enlarge trigger
│       │   ├── CalmModeToggle.tsx    # 1-tap sensory switch
│       │   ├── HearItAgainButton.tsx # Audio replay + TTS reader
│       │   ├── RewardCelebration.tsx # Stars/stickers display (static & silent in Calm Mode)
│       │   ├── SyncStatusBadge.tsx   # Online / Offline / Pending Sync indicator
│       │   ├── LatencyHud.tsx        # Optional dev/demo <100ms telemetry overlay (?debugLatency=1)
│       │   └── AudioEngine.ts        # Preloaded Web Audio buffers + Web Speech TTS service
│       ├── offline/                  # Client half of A1 OfflineSyncService
│       │   ├── db.ts                 # IndexedDB stores: cached_schedule, pending_progress
│       │   └── OfflineSyncService.ts # saveLocally(), getPendingCount(), synchronise()
│       └── lib/
│           ├── apiClient.ts          # Typed fetch wrapper attaching JWT & handling 401/403/offline
│           ├── authContext.tsx       # Auth & role state
│           ├── preferencesContext.tsx # Applies data-calm-mode, audioInstructions, textToSpeech
│           └── latencyProbe.ts       # performance.now() interaction-to-feedback tracker
│
├── backend/                          # === A1 LAYER 2: BACKEND SERVICES (Node.js + Express) ===
│   └── src/
│       ├── server.ts                 # Express bootstrap, helmet, cors, error handler
│       ├── authentication/           # [A1 Package: authentication]
│       │   ├── authService.ts        # login(), verifyToken(), hashPassword()
│       │   ├── rbacMiddleware.ts     # requireAuth(), requireRole(...roles), enforceChildOwnership()
│       │   └── auditLogger.ts        # append-only AuditLog writer
│       ├── api/                      # [A1 Package: api] — thin Express routers/controllers
│       │   ├── index.ts              # Mounts /api/v1/* routes
│       │   ├── authRoutes.ts
│       │   ├── childRoutes.ts        # schedule, preferences, rewards
│       │   ├── activityRoutes.ts     # catalogue & metadata
│       │   ├── progressRoutes.ts     # online progress submission
│       │   ├── offlineSyncRoutes.ts  # batch sync endpoint
│       │   ├── teacherRoutes.ts      # analytics, assignments, notes, rewards
│       │   ├── reportRoutes.ts       # PDF & CSV downloads
│       │   ├── adminRoutes.ts        # users, roles, audit logs
│       │   └── healthRoutes.ts       # API and database status
│       ├── services/                 # [A1 Package: services] — domain business logic
│       │   ├── adminService.ts       # Create accounts, change roles, read audit logs
│       │   ├── assignmentService.ts  # ActivityAssignment & VisualSchedule ordering
│       │   ├── progressService.ts    # Records attempts, computes accuracy, triggers rewards
│       │   ├── rewardService.ts      # Stars/stickers/badges calculation & teacher management
│       │   ├── studentService.ts     # StudentProfile, LearningPreferences, TeacherNote
│       │   └── analyticsService.ts   # Filtered accuracy & completion-time aggregations
│       ├── reports/                  # [A1 Package: reports] — depends on services/
│       │   ├── pdfReportBuilder.ts   # Generates formatted student progress PDF (pdfkit)
│       │   └── csvReportBuilder.ts   # Generates RFC-4180 raw progress CSV
│       └── offline_sync/             # [A1 Package: offline_sync]
│           └── offlineSyncService.ts # Batch validation + idempotent upsert by clientRecordId
│
├── database/                         # === A1 LAYER 3: DATABASE (PostgreSQL 16 + Prisma) ===
│   ├── models/                       # [A1 Package: models]
│   │   ├── schema.prisma             # Canonical Prisma schema
│   │   └── prismaClient.ts           # Singleton PrismaClient instance
│   ├── repository/                   # [A1 Package: repository] — ONLY package allowed to run DB queries
│   │   ├── userRepository.ts
│   │   ├── studentRepository.ts
│   │   ├── activityRepository.ts
│   │   ├── assignmentRepository.ts
│   │   ├── progressRepository.ts
│   │   ├── rewardRepository.ts
│   │   ├── noteRepository.ts
│   │   └── auditLogRepository.ts     # create() & findMany() ONLY (no update/delete!)
│   └── migrations/                   # [A1 Package: migrations]
│       ├── <timestamp>_init/         # Prisma SQL migrations
│       └── seed.ts                   # Deterministic seed data (Admin, Teacher, 2 Children, 5 Activities, Rewards)
│
└── tests/
    ├── integration/                  # Vitest + Supertest (RBAC matrix, offline idempotency, reports)
    └── e2e/                          # Playwright (axe-core, touch targets, Calm Mode, offline sync, <100ms)
```

---

## 2. Unidirectional Dependency Rules (Strictly Enforced)

```mermaid
flowchart TB
    subgraph Frontend["Layer 1: Frontend (Browser / Tablet PWA)"]
        pages["pages"] --> activities["activities"]
        pages --> ui_components["ui_components"]
        activities --> ui_components
        pages --> offline["offline (IndexedDB)"]
    end

    subgraph Backend["Layer 2: Backend Services (Express API)"]
        api["api"] --> auth["authentication"]
        api --> services["services"]
        api --> reports["reports"]
        api --> offline_sync["offline_sync"]
        reports --> services
        offline_sync --> services
    end

    subgraph Database["Layer 3: Database (PostgreSQL 16 + Prisma)"]
        repository["repository"] --> models["models"]
        migrations["migrations"] --> models
    end

    Frontend -->|HTTPS JSON /api/v1| api
    auth --> repository
    services --> repository
    offline_sync --> repository
```

**Hard Boundaries:**
1. **No Upward Imports:** `ui_components/` must NEVER import from `activities/` or `pages/`. `activities/` must NEVER import from `pages/`.
2. **No Cross-Plugin Imports:** Plugins inside `frontend/activities/<slug>/` must NEVER import from another plugin folder. Shared widgets belong in `frontend/ui_components/`.
3. **No Direct DB Access Outside `database/repository/`:** `backend/api/`, `backend/services/`, `backend/reports/`, `backend/authentication/`, and `backend/offline_sync/` must NEVER import `prismaClient` directly or write raw SQL—they call typed functions in `database/repository/`.
4. **Thin API Controllers:** `backend/api/` validates input (Zod), checks auth/RBAC middleware, delegates to `services/`/`reports/`/`offline_sync/`, and formats HTTP responses. Business logic belongs in `services/`.

---

## 3. Core Architectural Mechanisms (The 5 Quality Attribute Hooks)

### 3.1 Modularity & Extensibility — `ActivityPlugin` Contract (`frontend/activities/`)

Every learning activity implements one uniform TypeScript contract so `ActivityRunnerPage.tsx` and all backend services remain completely agnostic to specific exercises:

```ts
export interface ActivityAttemptResult {
  correct: boolean;
  hintMessage?: string;          // Gentle, encouraging guidance (never "Wrong!")
  highlightOptionId?: string;    // Option ID to visually enlarge/highlight on retry
  isActivityComplete: boolean;
  score: number;                 // 0–100
  accuracyPct: number;           // 0–100
  attemptsCount: number;
  durationMs: number;
  feedbackLatencyP95Ms: number;
}

export interface ActivityPluginProps {
  difficulty: DifficultyLevel;
  preferences: LearningPreferencesDTO;
  onInteractionLatency: (latencyMs: number) => void;
  onComplete: (result: ActivityAttemptResult) => void;
}

export interface ActivityPlugin {
  readonly slug: string;
  readonly activityType: ActivityType;
  readonly title: string;
  readonly description: string;
  readonly defaultPoints: number;
  readonly preloadAssets: string[];          // Audio/SVG URLs preloaded before launch
  launch: React.FC<ActivityPluginProps>;     // Renders the interactive activity UI
  evaluate: (roundState: unknown, input: unknown) => {
    correct: boolean;
    hintMessage?: string;
    highlightOptionId?: string;
  };
}
```

**Zero-Core-Change Guarantee:** Adding the 5th activity (`colour-shape-sorting`) touches ONLY:
1. New folder `frontend/activities/colour-shape-sorting/`
2. One entry in `frontend/activities/registry.ts`
3. One seed row in `database/migrations/seed.ts`
Zero lines changed in `ActivityRunnerPage.tsx`, `progressService.ts`, `offlineSyncService.ts`, `TeacherDashboardPage.tsx`, or `repository/`.

---

### 3.2 Offline Resilience — `OfflineSyncService` Flow

1. **Online Prefetch:** On Child login (`GET /api/v1/child/schedule`), `OfflineSyncService` stores the assigned activities, preferences, and static assets (cached via Workbox Service Worker) in IndexedDB store `cached_schedule`.
2. **Offline Execution:** If `navigator.onLine === false` or the network fetch fails during activity completion:
   - `OfflineSyncService.saveLocally()` writes a `PendingProgressPayload` with a client-generated UUIDv4 `clientRecordId` to IndexedDB store `pending_progress`.
   - Child still receives immediate positive feedback and local star/sticker preview; `SyncStatusBadge` displays `"Saved on tablet · 1 waiting to sync"`.
3. **Reconnect Sync:** Listening to browser `online` events (plus manual retry button), `OfflineSyncService.synchronise()` sends queued payloads to `POST /api/v1/offline-sync`.
4. **Server Idempotency:** `backend/offline_sync/offlineSyncService.ts` checks `progress_records.client_record_id` (unique constraint). Already-synced records are skipped cleanly (`status: "ALREADY_SYNCED"`), preventing duplicate progress records or double-awarded points.

---

### 3.3 Performance (`<100ms` Interaction Feedback)

1. **Preloaded Audio Buffers:** `AudioEngine.ts` decodes `plugin.preloadAssets` into memory `AudioBuffer` objects on activity launch so tapping an option triggers Web Audio playback synchronously (`<10ms`), never waiting on HTTP audio streaming.
2. **Local-First Evaluation:** `plugin.evaluate()` runs 100% synchronously on the client; React updates visual feedback and triggers audio immediately, decoupled from async `POST /api/v1/progress` network persistence.
3. **Measurable Telemetry:** `latencyProbe.ts` captures `performance.now()` on `pointerdown` and measures elapsed time until `requestAnimationFrame` confirms visual feedback render + audio trigger, storing `feedbackLatencyP95Ms` on each `ProgressRecord` and exposing live readings in `LatencyHud.tsx` (`?debugLatency=1`).

---

### 3.4 Usability & Accessibility (`LearningPreferences` & Calm Mode)

- `preferencesContext.tsx` synchronizes `LearningPreferences` (`calmMode`, `audioInstructions`, `textToSpeech`, `speechRate`) to the root DOM attribute `document.documentElement.dataset.calmMode = "true" | "false"`.
- Toggling Calm Mode immediately applies CSS token overrides (low-arousal palette, `0ms` transitions, no shadows/flashes) and suppresses automatic celebration chimes while preserving explicit user-triggered "Hear It Again" audio.
- `FirstThenBoard.tsx` renders A1's `VisualSchedule` as a clear two-card sequence (**First:** Current Activity → **Then:** Next Activity or Star Reward) that auto-advances upon completion.

---

### 3.5 Security & Accountability (`AuthenticationService` & `AuditLog`)

- **Authentication:** `POST /api/v1/auth/login` verifies credentials with `bcryptjs` and issues a signed JWT (`sub`, `role`, `username`).
- **Server-Side RBAC:** Every protected route runs `requireAuth()` + `requireRole(...)`. Child routes additionally verify ownership (`req.user.id === targetUserId`) so a Child cannot read or alter another student's profile, preferences, or progress (`403 Forbidden`).
- **Immutable Audit Trail:** `auditLogger.ts` records `LOGIN_SUCCESS`, `LOGIN_FAILED`, `ACCESS_DENIED`, `USER_CREATED`, `ROLE_UPDATED`, `ACTIVITY_ASSIGNED`, `NOTE_CREATED`, `REWARD_MANAGED`, `REPORT_EXPORTED`, and `OFFLINE_SYNC_COMPLETED` into `audit_logs`. `auditLogRepository.ts` intentionally exposes NO `update` or `delete` methods.
