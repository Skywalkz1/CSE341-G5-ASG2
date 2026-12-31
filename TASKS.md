# Sprint Tasks & Progress Tracker — Bijak PPDK

> **Purpose:** Shared progress tracker (`To-Do`, `In-Progress`, `Done`) across all 5 Group 5 teammates and AI coding agents. Update checkboxes in the same PR that completes a task.

## Status Legend
- `[x]` **Done:** Completed, tested, and verified.
- `[/]` **In-Progress:** Currently being worked on.
- `[ ]` **To-Do:** Queued for implementation.

---

## Phase 0 — Architecture & Documentation Baseline
- [x] Finalize Assignment 2 architecture, 5 Quality Attributes, stack, Warm Classroom Storybook direction, and 5-member split
- [x] Author canonical project specs (`PRD.md`, `AGENTS.md`, `README.md`, `TASKS.md`, `docs/specs/*`)

---

## Sprint 0 — Contract Lock & Monorepo Scaffold (Week 10, Days 1–3)
- [x] Initialize npm workspaces (`shared/`, `database/`, `backend/`, `frontend/`) + root `package.json`, TypeScript strict config, ESLint, Prettier *(Hamimi Syakir — all four workspaces complete)*
- [x] Create `docker-compose.yml` (PostgreSQL 16) + `.env.example` *(Hamimi Syakir)*
- [x] Populate `shared/src/{enums.ts,types.ts,schemas.ts}` matching `DATABASE.md` & `API_CONTRACTS.md` *(Hamimi Syakir + Johan)*
- [x] Scaffold `database/models/schema.prisma`, initial migration, and deterministic `seed.ts` *(Hamimi Syakir)*
- [x] Lock `ActivityPlugin` interface (`frontend/src/activities/types.ts`) and empty `registry.ts` *(Johan)*
- [x] Lock Warm Classroom Storybook tokens + Calm Mode CSS in `frontend/src/styles/theme.css` *(Haris Zakuwan)*
- [ ] Merge Sprint 0 contract baseline into `develop` *(All)*

---

## Slice 1 — DB Foundation, Auth, RBAC & Admin *(Owner: Hamimi Syakir | QA-5: Security)*
- [x] Implement all repositories in `database/repository/` (strictly append-only `auditLogRepository.ts`)
- [x] Implement `backend/src/authentication/` (`authService.ts`, `rbacMiddleware.ts`, `auditLogger.ts`)
- [x] Implement `/api/v1/auth/*`, `/api/v1/admin/*`, and `/api/v1/health` routes
- [x] Build `LoginPage.tsx`, `AdminUsersPage.tsx`, and `AdminAuditLogsPage.tsx` (with loading/empty/error states)
- [x] **QA-5 Proof:** Write & pass `tests/integration/rbac.test.ts` (401/403 matrix + `ACCESS_DENIED` & admin `AuditLog` assertions)

---

## Slice 2 — Child UI Kit, Accessibility & First-Then Schedule *(Owner: Haris Zakuwan | QA-1: Usability)*
- [x] Build `frontend/src/ui_components/` (`Button`, `Card`, `FirstThenBoard`, `GentleFeedbackBanner`, `CalmModeToggle`, `HearItAgainButton`, `SyncStatusBadge`)
- [x] Implement `preferencesContext.tsx` syncing `data-calm-mode` and persisting via `PATCH /api/v1/child/preferences`
- [x] Build `ChildHomePage.tsx` (First-Then board auto-advancing on completion) and `PreferencesPage.tsx`
- [x] Verify WCAG AA contrast, visible focus rings, and zero harsh red/"Wrong" copy in Child UI
- [x] **QA-1 Proof:** Write & pass `tests/e2e/accessibility.spec.ts` (`@axe-core/playwright` + `>=48px` touch-target bounding-box checks + Calm Mode CSS verification)

---

## Slice 3 — Activity Plugin Engine, Audio Engine & 2 Core Activities *(Owner: Johan | QA-4: Performance `<100ms`)*
- [x] Build `ActivityRunnerPage.tsx` (100% plugin-agnostic host), `AudioEngine.ts` (preloaded Web Audio buffers + Web Speech TTS), and `latencyProbe.ts` + `LatencyHud.tsx`
- [x] Create flat SVG & lightweight audio assets for Sound Matching & Daily Living Routines
- [x] Build **Sound Matching** plugin (`frontend/src/activities/sound-matching/` — Animal & Instrument, 3 difficulties, "Hear It Again", gentle retry)
- [x] Build **Daily Living Routines** plugin (`frontend/src/activities/daily-living/` — ordered step tapping, 3 difficulties, gentle retry)
- [x] **QA-4 Proof:** Write & pass `tests/e2e/performance.spec.ts` asserting p95 tap-to-feedback latency `< 100ms` (including offline/throttled network)

---

## Slice 4 — 2 Core Activities, 5th Proof Plugin & Rewards *(Owner: Haikal | QA-2: Modularity)*
- [x] Create flat SVG assets for Money & Shopping (MYR coins/notes), Face-to-Emotion, Colour & Shape Sorting, and Rewards
- [x] Build **Money & Shopping** plugin (`frontend/src/activities/money-shopping/` — virtual basket + MYR payment matching)
- [x] Build **Face-to-Emotion Matching** plugin (`frontend/src/activities/emotion-matching/` — expressions to emotion labels + TTS)
- [/] Build `rewardService.ts`, `RewardCelebration.tsx` (static & silent in Calm Mode), `RewardsPage.tsx`, and Teacher `ManageRewardsPage.tsx` *(Frontend UI complete; backend `rewardService.ts` pending)*
- [x] **QA-2 Proof:** Add 5th plugin **Colour & Shape Sorting** (`frontend/src/activities/colour-shape-sorting/`) in a clean standalone PR touching **0 core files** + write & pass `tests/integration/activityPlugins.test.ts`

---

## Slice 5 — Offline Sync, Progress Tracking & Teacher Dashboard/Reports *(Owner: Haris Sufyan | QA-3: Offline Resilience)*
- [x] Configure `vite-plugin-pwa` (Workbox precaching app shell, SVGs, audio) and implement `frontend/src/offline/{db.ts,OfflineSyncService.ts}`
- [x] Implement `backend/src/offline_sync/offlineSyncService.ts` (idempotent batch upsert by `clientRecordId`) and `POST /api/v1/offline-sync`
- [x] Implement `backend/src/services/{progressService,assignmentService,analyticsService,studentService}.ts` and corresponding `/api/v1/child/*`, `/api/v1/progress`, `/api/v1/teacher/*` routes
- [x] Implement `backend/src/reports/{pdfReportBuilder.ts,csvReportBuilder.ts}` (`pdfkit` PDF + RFC-4180 CSV) and `GET /api/v1/reports/export`
- [x] Build Teacher pages: `TeacherDashboardPage.tsx`, `AssignmentsPage.tsx`, `StudentDetailPage.tsx` (timestamped notes), `ReportsPage.tsx`
- [/] **QA-3 Proof:** Write & pass `tests/integration/offlineSync.test.ts` (idempotency / zero duplicates) and `tests/e2e/offlineSync.spec.ts` (offline completion → reconnect → Teacher Dashboard update) *(Suites written; requires local PostgreSQL via `docker compose up -d` and `npx playwright install chromium` to execute)*

---

## Sprint 3 — Integration, End-to-End QA & Week 13 Submission (Weeks 12–13)
- [ ] Full integration merge of Slices 1–5 onto `develop` and verification of all 3 layers (no upward imports, no Prisma outside `repository/`)
- [ ] Run full automated suite (`npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`, `npm run build`)
- [ ] Verify clean fresh-start grading flow via `docker compose up -d` + `npm run db:migrate` + `npm run db:seed`
- [ ] *(Optional)* Deploy hosted preview (Vercel + Render + Neon PostgreSQL) and smoke-test live URL
- [ ] Freeze `main`, record system demonstration video showcasing all 5 Quality Attributes, and submit 1–2 page summary + GitHub link/credentials via e-learn by Week 13
