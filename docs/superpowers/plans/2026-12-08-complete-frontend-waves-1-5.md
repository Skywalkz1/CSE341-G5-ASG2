# Complete Bijak PPDK Frontend (Waves 1–5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended for Wave 3 parallel plugins) or superpowers:executing-plans (recommended for sequential Waves 1, 2, 4, 5) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and visually polish the entire Bijak PPDK frontend (Child Tablet Workspace, 5 `ActivityPlugin` exercises including the isolated QA-2 5th plugin, Login/Admin UI, Teacher Clinical Notebook Dashboard/Assignments/Notes/Reports UI, and IndexedDB + Workbox PWA offline sync) against `@bijak-ppdk/shared` and `docs/specs/API_CONTRACTS.md` with zero AI-slop and passing QA-1, QA-2, QA-3, and QA-4 automated proofs.

**Architecture:** Unidirectional React 19 SPA (`pages/` → `activities/` & `ui_components/` & `offline/` & `lib/`) talking exclusively to `@bijak-ppdk/shared` DTOs through one thin `apiClient.ts` seam backed by an env-gated in-memory `mockApi.ts` (`VITE_USE_MOCK_API=true`, tagged with `// shortcut:`). Every activity lives in its own isolated folder under `frontend/src/activities/<slug>/` registered in `registry.ts`; `ActivityRunnerPage.tsx` stays 100% activity-agnostic.

**Tech Stack:** Existing Sprint 0 stack (React `19.0.x`, Vite `6.2.x`, React Router `7.x`, Tailwind CSS `4.0.x`, `lucide-react 0.475.x`, TypeScript `5.7.x`, Zod `3.24.x`, Vitest `3.0.x` + RTL, Playwright `1.50.x` + `@axe-core/playwright`, ESLint `9.x`, Prettier `3.x`) + Wave 5 additions locked in `TECH_STACK.md`: `vite-plugin-pwa` (`~0.21.x`) and `idb` (`~8.0.x`).

**Spec:** [AGENTS.md](../../../AGENTS.md), [PRD.md](../../../PRD.md), [TASKS.md](../../../TASKS.md), [TECH_STACK.md](../../specs/TECH_STACK.md), [ARCHITECTURE.md](../../specs/ARCHITECTURE.md), [DATABASE.md](../../specs/DATABASE.md), [API_CONTRACTS.md](../../specs/API_CONTRACTS.md), [DESIGN.md](../../specs/DESIGN.md).

## Global Constraints

- **3-Layer & Frontend Isolation (`AGENTS.md` #1–#2, #5):** `ui_components/` never imports `pages/` or `activities/`; `activities/<slug>/` never imports `pages/` or sibling plugin folders; zero `if (slug === ...)` branches in `ActivityRunnerPage.tsx` or `OfflineSyncService.ts`.
- **Warm Classroom Storybook & Anti-AI-Slop (`AGENTS.md` #6–#10, `DESIGN.md`):** CSS variables from `theme.css` only (no arbitrary hex, no MUI/Ant/Chakra/Radix/shadcn, no raw emoji, no purple/neon gradients, no glassmorphism, no nested cards-inside-cards, no 1-sided colored border stripes, no bounce/confetti animations).
- **Calm Mode & Non-Punitive Rules (`AGENTS.md` #7, #9, `DESIGN.md` §3, §4.2, §5.4):** Instant `html[data-calm-mode="true"]` (`0ms` motion, muted palette, flat shadows, silent celebration chimes, user-tapped `"Hear It Again"` active); zero `transitionend`/`animationend` listeners; never `"Wrong"`, red `X`, or `--color-danger` in Child UI; never put `#FFFFFF` text on `--color-amber` or `--color-terracotta`.
- **Touch Targets (`AGENTS.md` #8, `DESIGN.md` §5.2):** `>=48×48px` floor (`--touch-floor`), `>=64px` Child primary buttons (`--touch-child`), `>=88px` Child answer cards (`--touch-option`), `>=16px` gap (`--touch-gap`).
- **Impeccable Craft Guardrail:** Never invoke `init`, `shape`, `bolder`, `animate`, `colorize`, or `overdrive` on Child UI; load Impeccable's craft floor before UI edits and run `impeccable audit` + `polish` (plus `critique`/`harden` on Teacher/Admin, `quieter` if noisy) on rendered screenshots at `1024×768`, `768×1024`, and `1280×800`.
- **Zero Unapproved Packages (`TECH_STACK.md` §3.3):** Never install MSW, MirageJS, JSON Server, Axios, or Redux. Only add `vite-plugin-pwa` + `idb` in Wave 5.
- **Mandatory Dashboard List States (`AGENTS.md` #18):** Every Teacher & Admin list/table renders explicit Loading (static in Calm Mode), Empty (icon + explanation + CTA), and Error (`Retry` button) states.
- **Windows PowerShell 5.1:** Avoid `&&`/`||` chaining in terminal commands.

## Review Focus

1. **Calm Mode audio separation & zero-CLS feedback slot (`DESIGN.md` §3, §6.1):** `AudioEngine.playCelebrationChime()` MUST be a strict no-op when `calmMode: true`, while explicit user taps on `HearItAgainButton` MUST still play sound/TTS; `GentleFeedbackBanner` must hold fixed `min-height: 72px` across idle/Attempt 1/Attempt 2+/Correct states with zero layout shift. *(Pinned in Tasks 3 & 4)*
2. **MYR floating-point cent drift in `money-shopping`:** Adding `RM0.10 + RM0.20` in IEEE-754 floats yields `0.30000000000000004` and breaks exact-total matching. All MYR arithmetic MUST use integer **sen** (`10`, `20`, `50`, `100`, `500`, `1000`) and format via one helper (`formatMYR(sen)`). *(Pinned in Task 6)*
3. **WCAG SC 1.4.1 colour-only sorting & red-object storybook guard (`DESIGN.md` §7–§8):** Every bin in `colour-shape-sorting` MUST display colour + shape silhouette + text label (never colour alone); red illustrations/RM10 note MUST use `#C44D4D`/`#B85D43`, never `--color-danger` (`#B42318`). *(Pinned in Tasks 6 & 8)*
4. **Offline sync replay idempotency & stale dashboard state (`AGENTS.md` #15, `PRD.md` QA-3):** Replaying `OfflineSyncService.synchronise()` with the same UUIDv4 `clientRecordId` (double `online` event or double-clicking `"Sync Now"`) MUST NOT duplicate progress records or double-award points. *(Pinned in Task 11)*
5. **Client-side RBAC route isolation & Teacher/Admin list error recovery (`AGENTS.md` #13, #18):** A `CHILD` session visiting `/teacher` or `/admin/audit-logs` must be redirected away cleanly (no staff chrome leaked), and simulated API errors on Teacher/Admin lists must show the accessible error banner with a working `Retry` button. *(Pinned in Tasks 9 & 10)*

---

## File Structure

| Wave | Paths Created / Modified | Responsibility |
|---|---|---|
| Pre-Flight | Git branches + `frontend/.env.example` | Merge Sprint 0 to `develop`, branch `feat/frontend-complete`, document `VITE_USE_MOCK_API=true` & `VITE_API_BASE_URL`. |
| Wave 1 | `frontend/src/lib/{apiClient,mockApi,authContext,preferencesContext,latencyProbe}.ts(x)` + unit tests | Typed `/api/v1/*` client, Zod-verified in-memory mock seeded with 4 `DATABASE.md` personas, Auth/Preferences contexts, `<100ms` latency tracker. |
| Wave 2 | `frontend/src/ui_components/{Button,Card,FirstThenBoard,GentleFeedbackBanner,CalmModeToggle,HearItAgainButton,SyncStatusBadge,RewardCelebration,LatencyHud,AudioEngine}.ts(x)` + `frontend/src/pages/child/{ChildHomePage,PreferencesPage,RewardsPage}.tsx` + `frontend/src/App.tsx` + `tests/e2e/accessibility.spec.ts` | Leaf Warm Classroom Storybook UI kit, Child workspace, Impeccable Checkpoint #1, QA-1 Playwright proof. |
| Wave 3 | `frontend/src/pages/child/ActivityRunnerPage.tsx`, `frontend/public/illustrations/*.svg`, `frontend/src/activities/{sound-matching,daily-living,money-shopping,emotion-matching}/*`, `frontend/src/activities/registry.ts`, `tests/e2e/performance.spec.ts` | Plugin-agnostic runner, flat SVGs (zero emoji), 4 core activity plugins, Impeccable Checkpoint #2, QA-4 `<100ms` proof. |
| Wave 4 | `frontend/src/activities/colour-shape-sorting/*` + 1-line edit in `registry.ts` (**isolated commit**), then `tests/integration/activityPlugins.test.ts` + root Vitest wiring | 5th proof plugin touching **0 core files** + QA-2 contract test suite across all 5 plugins. |
| Wave 5 | `frontend/src/pages/auth/LoginPage.tsx`, `frontend/src/pages/admin/{AdminUsersPage,AdminAuditLogsPage}.tsx`, `frontend/src/pages/teacher/{TeacherDashboardPage,AssignmentsPage,StudentDetailPage,ManageRewardsPage,ReportsPage}.tsx`, `frontend/src/offline/{db,OfflineSyncService}.ts`, `frontend/vite.config.ts`, `playwright.config.ts`, `tests/e2e/offlineSync.spec.ts` | Login/Admin/Teacher workspaces, Clinical Notebook polish (Impeccable Checkpoint #3), Workbox PWA + IndexedDB sync, QA-3 offline E2E proof. |
| Final Gate | `.graphifyignore`, `TASKS.md` | Graphify AST boundary verification, `/ponytail-review`, `/ponytail-debt`, `verification-before-completion`. |

---

### Task 0: Pre-Flight — Merge Sprint 0 Baseline & Branch `feat/frontend-complete`

**Files:**
- Commit existing: `docs/superpowers/plans/2026-12-08-sprint0-frontend-scaffold.md`
- Create: `frontend/.env.example`

**Interfaces:**
- Consumes: Clean Sprint 0 commits on `feat/sprint0-frontend-scaffold`.
- Produces: Merged `develop` + new working branch `feat/frontend-complete` + documented `VITE_USE_MOCK_API` & `VITE_API_BASE_URL` env vars.

- [ ] **Step 1: Commit untracked Sprint 0 plan and merge Sprint 0 into `develop`**
  ```powershell
  git add docs/superpowers/
  git commit -m "docs(plans): record sprint 0 and frontend waves 1-5 plans"
  git checkout develop
  git merge --no-ff feat/sprint0-frontend-scaffold -m "chore: merge sprint 0 frontend contract baseline"
  git checkout -b feat/frontend-complete
  ```
  Expected: `git branch --show-current` prints `feat/frontend-complete`.

- [ ] **Step 2: Create `frontend/.env.example` and commit**
  - Contents:
    ```dotenv
    VITE_API_BASE_URL=http://localhost:4000/api/v1
    VITE_USE_MOCK_API=true
    ```
  - Commit: `git add frontend/.env.example; git commit -m "chore(frontend): add frontend .env.example for mock/live api toggle"`

---

## Wave 1 — Client Seam, Mock Backend & Core Contexts

### Task 1: Typed `apiClient.ts` & Zod-Verified `mockApi.ts`

**Files:**
- Create: `frontend/src/lib/mockApi.ts`
- Create: `frontend/src/lib/apiClient.ts`
- Test: `frontend/src/lib/mockApi.test.ts`

**Interfaces:**
- Consumes: All DTO types and Zod schemas from `@bijak-ppdk/shared`.
- Produces:
  - `ApiError` class (`status: number`, `code: string`, `message: string`) in `apiClient.ts`.
  - `apiClient` object with typed methods covering every `API_CONTRACTS.md` endpoint:
    - Auth: `login(body: LoginRequest): Promise<LoginResponse>`, `getMe(): Promise<AuthMeResponse>`, `logout(): Promise<{ ok: true }>`
    - Child: `getChildSchedule(): Promise<ChildScheduleResponse>`, `patchChildPreferences(body: PatchPreferencesRequest): Promise<{ preferences: LearningPreferencesDTO }>`, `getChildRewards(): Promise<ChildRewardsResponse>`
    - Activities & Progress: `getActivities(): Promise<{ activities: LearningActivityDTO[] }>`, `submitProgress(body: SubmitProgressRequest): Promise<SubmitProgressResponse>`, `offlineSync(body: OfflineSyncRequest): Promise<OfflineSyncResponse>`
    - Teacher & Reports: `getTeacherStudents(): Promise<{ students: TeacherStudentSummaryDTO[] }>`, `getTeacherAnalytics(params?: { studentProfileId?: string; activityId?: string }): Promise<TeacherAnalyticsResponse>`, `getStudentScheduleForTeacher(studentProfileId: string): Promise<{ assignments: ScheduleAssignmentDTO[] }>`, `createAssignment(body: CreateAssignmentRequest): Promise<{ assignment: ScheduleAssignmentDTO }>`, `reorderSchedule(studentProfileId: string, body: ReorderScheduleRequest): Promise<{ assignments: ScheduleAssignmentDTO[] }>`, `deleteAssignment(assignmentId: string): Promise<{ deleted: true }>`, `getStudentNotes(studentProfileId: string): Promise<{ notes: TeacherNoteDTO[] }>`, `createStudentNote(studentProfileId: string, body: CreateTeacherNoteRequest): Promise<{ note: TeacherNoteDTO }>`, `getTeacherRewards(): Promise<{ rewards: RewardItemDTO[] }>`, `grantReward(body: GrantRewardRequest): Promise<{ award: RewardAwardDTO; newTotalPoints: number }>`, `exportReport(params: { format: ReportExportFormat; studentProfileId?: string; activityId?: string }): Promise<{ blob: Blob; filename: string }>`
    - Admin: `getAdminUsers(): Promise<{ users: UserDTO[] }>`, `createAdminUser(body: CreateUserRequest): Promise<{ user: UserDTO }>`, `updateAdminUserRole(userId: string, body: UpdateUserRoleRequest): Promise<{ user: UserDTO }>`, `getAdminAuditLogs(params?: { action?: AuditAction; limit?: number }): Promise<AuditLogsResponse>`
  - `resetMockApiState()` exported from `mockApi.ts` for deterministic unit tests.

- [ ] **Step 1: Write failing `frontend/src/lib/mockApi.test.ts`**
  - Assert every seeded response parses through its `@bijak-ppdk/shared` Zod schema (`loginResponseSchema`, `childScheduleResponseSchema`, `childRewardsResponseSchema`, `submitProgressResponseSchema`, `offlineSyncResponseSchema`, `teacherAnalyticsResponseSchema`, `auditLogsResponseSchema`, `userDtoSchema`).
  - Assert all 4 `DATABASE.md` §3 users log in (`adam_student` with `calmMode: false`, `sara_student` with `calmMode: true`, `cikgu_amina`, `admin_ppdk`), bad password rejects with `ApiError(401, "UNAUTHORIZED")`, and `passwordHash` never appears on any returned user.
  - Assert `submitProgress` and `offlineSync` deduplicate identical `clientRecordId` values (`status: "ALREADY_SYNCED"`, zero double points).
  - Assert `patchChildPreferences` mutates in-memory preferences and `reorderSchedule` reorders assignments persistently in-session.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npm --workspace frontend run test`
  - Expected: FAIL (`Cannot find module './mockApi'`).

- [ ] **Step 3: Implement `frontend/src/lib/mockApi.ts` and `frontend/src/lib/apiClient.ts`**
  - `mockApi.ts`: Seed 4 personas (`adam_student`, `sara_student`, `cikgu_amina`, `admin_ppdk`), 5 activities (`sound-matching`, `daily-living`, `money-shopping`, `emotion-matching`, `colour-shape-sorting`), ordered schedules (3–4 items for Adam & Sara), 5 rewards (Gold Star, Listening Owl Sticker, Routine Helper Badge, Money Smart Sticker, Calm Explorer Badge), baseline progress records, teacher notes, and audit logs. Persist the mock snapshot to `localStorage` (`bijak_ppdk_mock_db_v1`) when available so browser reloads and cross-persona E2E flows (`adam_student` offline sync → `cikgu_amina` Teacher Dashboard) share live state (`resetMockApiState()` clears it). Append audit entries on login, role update, assignment, reorder, note, reward, report export, and offline sync. Enforce role checks (`403 FORBIDDEN` + `ACCESS_DENIED` audit log if `CHILD` calls Teacher/Admin endpoints). Keep token/session state keyed by mock token.
  - `apiClient.ts`: Native `fetch` wrapper attaching `Authorization: Bearer <token>` from a getter/setter (`setAuthToken`), parsing `ApiErrorEnvelope` on non-2xx, and delegating to `mockApi` when `import.meta.env.VITE_USE_MOCK_API === "true"` with comment:
    `// shortcut: in-memory mockApi for frontend-first dev, default false once backend /api/v1 is live`

- [ ] **Step 4: Run tests and typecheck**
  - Run: `npm --workspace frontend run test`
  - Run: `npm run typecheck`
  - Expected: Both PASS.

- [ ] **Step 5: Commit**
  ```powershell
  git add frontend/src/lib/mockApi.ts frontend/src/lib/apiClient.ts frontend/src/lib/mockApi.test.ts
  git commit -m "feat(frontend): add typed apiClient and Zod-verified in-memory mockApi seam"
  ```

---

### Task 2: `authContext.tsx`, `preferencesContext.tsx` & `latencyProbe.ts`

**Files:**
- Create: `frontend/src/lib/authContext.tsx`
- Create: `frontend/src/lib/preferencesContext.tsx`
- Create: `frontend/src/lib/latencyProbe.ts`
- Test: `frontend/src/lib/contexts.test.tsx`

**Interfaces:**
- Consumes: `apiClient`, `@bijak-ppdk/shared` (`UserDTO`, `LearningPreferencesDTO`, `PatchPreferencesRequest`).
- Produces:
  - `AuthProvider`, `useAuth()` → `{ user: UserDTO | null; token: string | null; isLoading: boolean; login(username: string, password: string): Promise<UserDTO>; logout(): Promise<void> }`
  - `PreferencesProvider`, `usePreferences()` → `{ preferences: LearningPreferencesDTO; updatePreferences(patch: PatchPreferencesRequest): Promise<void>; toggleCalmMode(): Promise<void> }`
  - `createLatencyProbe()` → `{ markPointerDown(): number; measureFeedback(startMs: number): Promise<number>; getSamples(): readonly number[]; getLastMs(): number | null; getP95Ms(): number; reset(): void }`

- [ ] **Step 1: Write failing `frontend/src/lib/contexts.test.tsx`**
  - Assert `PreferencesProvider` sets `document.documentElement.dataset.calmMode` to `"false"` initially and switches synchronously to `"true"` on `toggleCalmMode()` BEFORE awaiting `apiClient.patchChildPreferences` (instant sensory switch per `AGENTS.md` #7).
  - Assert `sara_student` login loads `calmMode: true` onto `document.documentElement.dataset.calmMode`.
  - Assert `createLatencyProbe()` computes accurate p95 across sample arrays (e.g., 20 samples `[10..29]` → p95 `28` or `29`) and returns `0` when empty.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npm --workspace frontend run test`
  - Expected: FAIL (`Cannot find module './preferencesContext'`).

- [ ] **Step 3: Implement `authContext.tsx`, `preferencesContext.tsx`, and `latencyProbe.ts`**
  - `authContext.tsx`: Persists token in `sessionStorage` (clears on logout/401), hydrates `/api/v1/auth/me` on mount, exposes `useAuth()`.
  - `preferencesContext.tsx`: Applies `document.documentElement.dataset.calmMode = String(prefs.calmMode)` immediately via `useLayoutEffect`/optimistic update, persists via `apiClient.patchChildPreferences()` when logged in as `CHILD` (swallows network offline errors gracefully so local Calm Mode stays active).
  - `latencyProbe.ts`: Captures `performance.now()` on `pointerdown`, resolves on `requestAnimationFrame` callback, records elapsed ms, computes 95th percentile.

- [ ] **Step 4: Run tests, lint, and typecheck**
  - Run: `npm --workspace frontend run test`
  - Run: `npm run lint`
  - Run: `npm run typecheck`
  - Expected: All PASS.

- [ ] **Step 5: Commit**
  ```powershell
  git add frontend/src/lib/authContext.tsx frontend/src/lib/preferencesContext.tsx frontend/src/lib/latencyProbe.ts frontend/src/lib/contexts.test.tsx
  git commit -m "feat(frontend): add authContext, instant Calm Mode preferencesContext, and latencyProbe"
  ```

---

## Wave 2 — Child UI Kit, First-Then Workspace, Impeccable Checkpoint #1 & QA-1

### Task 3: Leaf `frontend/src/ui_components/` Kit & `AudioEngine.ts`

**Files:**
- Create: `frontend/src/ui_components/AudioEngine.ts`
- Create: `frontend/src/ui_components/Button.tsx`
- Create: `frontend/src/ui_components/Card.tsx`
- Create: `frontend/src/ui_components/FirstThenBoard.tsx`
- Create: `frontend/src/ui_components/GentleFeedbackBanner.tsx`
- Create: `frontend/src/ui_components/CalmModeToggle.tsx`
- Create: `frontend/src/ui_components/HearItAgainButton.tsx`
- Create: `frontend/src/ui_components/SyncStatusBadge.tsx`
- Create: `frontend/src/ui_components/RewardCelebration.tsx`
- Create: `frontend/src/ui_components/LatencyHud.tsx`
- Test: `frontend/src/ui_components/ui_components.test.tsx`

**Interfaces:**
- Consumes: `@bijak-ppdk/shared` types only, `lucide-react` icons (`strokeWidth={2.25}`, `aria-hidden="true"`), CSS variables from `theme.css`. **STRICTLY ZERO imports from `pages/` or `activities/`.**
- Produces:
  - `Button`: `variant?: "primary" | "secondary" | "sky" | "sage" | "danger"`, `size?: "floor" | "child"` (`min-h-[48px]` / `min-h-[64px]`), `loading?: boolean`, `loadingLabel?: string`, full 7-state styling from `DESIGN.md` §5.4.
  - `Card`: `interactive?: boolean`, `selected?: boolean`, `hinted?: boolean`, `completed?: boolean` (tactile surface, `>=88px` option class support, flattens in Calm Mode).
  - `FirstThenBoard`: props `{ assignments: ScheduleAssignmentDTO[]; onStartActivity: (assignment: ScheduleAssignmentDTO) => void; onViewRewards: () => void }` — computes first incomplete assignment as `FIRST` and next incomplete assignment (or `"Earn Your Star!"` card) as `THEN`; renders warm sage all-done card when all completed.
  - `GentleFeedbackBanner`: props `{ state: "idle" | "retry" | "hint" | "correct"; message?: string }` — always reserves `min-h-[72px]`, `role="status" aria-live="polite"`, terracotta soft on retry/hint, sage soft on correct; strictly forbids `"Wrong"` and `--color-danger`.
  - `CalmModeToggle`: props `{ calmMode: boolean; onToggle: () => void }` — `role="switch" aria-checked={calmMode}`, `min-h-[48px]`, visible label `"Calm Mode: On"` / `"Calm Mode: Off"`.
  - `HearItAgainButton`: props `{ onPlay: () => Promise<void> | void; isPlaying?: boolean; label?: string; disabled?: boolean }` — `min-h-[64px]`, `--color-sky` fill, switches to `--color-sky-soft` + `3px solid var(--color-sky)` + `"Playing..."` while active.
  - `SyncStatusBadge`: props `{ status: "online" | "offline" | "pending" | "error"; pendingCount?: number; onRetrySync?: () => void; detailedError?: string }` — icon + text pill matching `DESIGN.md` §6.1.
  - `RewardCelebration`: props `{ rewardTitle: string; pointsEarned: number; calmMode: boolean; hasNextActivity: boolean; onNext: () => void; onBackToBoard: () => void }` — static confirmation card in Calm Mode.
  - `LatencyHud`: props `{ visible: boolean; lastMs: number | null; p95Ms: number }` — returns `null` when `!visible`; bottom-right `pointer-events-none` mono pill (`sage` `<100ms`, `amber` `>=100ms`).
  - `AudioEngine` (`audioEngine` singleton + class): `preload(urls: string[]): Promise<void>`, `playCue(keyOrUrl: string, prefs: LearningPreferencesDTO): Promise<void>`, `speak(text: string, prefs: LearningPreferencesDTO): Promise<void>`, `playCelebrationChime(prefs: LearningPreferencesDTO): void` (strict no-op when `prefs.calmMode === true` or `!prefs.audioInstructions`), `stop(): void`. Includes lightweight Web Audio oscillator synthesis fallback so cues play `<10ms` even without external MP3s.

- [ ] **Step 1: Read Impeccable craft-floor rules before authoring UI code**
  - Read `C:\Users\USER\.gemini\config\skills\impeccable\reference\craft-floor.md` to ensure zero AI-slop patterns while strictly obeying `docs/specs/DESIGN.md`.

- [ ] **Step 2: Write failing `frontend/src/ui_components/ui_components.test.tsx`**
  - Assert `AudioEngine.playCelebrationChime({ calmMode: true, audioInstructions: true, textToSpeech: true, speechRate: 0.9 })` does NOT invoke Web Audio output, while `playCue` / `speak` (explicit user-initiated `"Hear It Again"`) still executes when `calmMode: true` and `audioInstructions`/`textToSpeech` are `true`.
  - Assert `GentleFeedbackBanner` keeps `min-h-[72px]` in `idle`, `retry`, `hint`, and `correct` states, uses `role="status" aria-live="polite"`, and never renders `"Wrong"` or `color-danger`.
  - Assert `FirstThenBoard` shows assignment #1 as `FIRST` and assignment #2 as `THEN`, auto-advances when #1 has `isCompleted: true`, shows `"Earn Your Star!"` when on the last incomplete task, and shows `"You finished today's board!"` with a Rewards button when all are completed.
  - Assert `CalmModeToggle` renders `role="switch"` with `aria-checked` and visible text `"Calm Mode: On"` / `"Calm Mode: Off"`.
  - Assert `LatencyHud` renders nothing when `visible={false}` and renders `Last:` / `p95:` with `tabular-nums` when `visible={true}`.

- [ ] **Step 3: Run test to verify it fails**
  - Run: `npm --workspace frontend run test`
  - Expected: FAIL (missing `ui_components` modules).

- [ ] **Step 4: Implement all 10 files in `frontend/src/ui_components/`**
  - Follow `DESIGN.md` §4.2 contrast pairs, §5.2 touch target classes, §5.4 7-state matrix, and §6.1 specs verbatim. Use only `theme.css` tokens and `lucide-react` icons (`aria-hidden="true"`).

- [ ] **Step 5: Run tests, ESLint boundary check, and typecheck**
  - Run: `npm --workspace frontend run test`
  - Run: `npm run lint`
  - Run: `npm run typecheck`
  - Expected: All PASS with zero `no-restricted-imports` warnings/errors.

- [ ] **Step 6: Commit**
  ```powershell
  git add frontend/src/ui_components/
  git commit -m "feat(ui): build Warm Classroom Storybook leaf UI kit and AudioEngine"
  ```

---

### Task 4: Child Workspace Pages, Role-Guarded Router, Impeccable Checkpoint #1 & QA-1 Accessibility Proof

**Files:**
- Create: `frontend/src/pages/child/ChildLayout.tsx`
- Create: `frontend/src/pages/child/ChildHomePage.tsx`
- Create: `frontend/src/pages/child/PreferencesPage.tsx`
- Create: `frontend/src/pages/child/RewardsPage.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/App.test.tsx`
- Create: `tests/e2e/accessibility.spec.ts`

**Interfaces:**
- Consumes: `useAuth`, `usePreferences`, `apiClient`, all Wave 2 `ui_components/`.
- Produces:
  - Routes `/child`, `/child/preferences`, `/child/rewards`, `/child/activity/:slug` (placeholder until Wave 3) wrapped in `ChildLayout` (76px Top Strip: Home/Back `>=64px` inside sub-pages, `SyncStatusBadge`, `CalmModeToggle`, Star total pill, Preferences button `>=48px` — zero multi-level menus).
  - QA-1 E2E proof in `tests/e2e/accessibility.spec.ts`.

- [ ] **Step 1: Implement `ChildLayout.tsx`, `ChildHomePage.tsx`, `PreferencesPage.tsx`, `RewardsPage.tsx`, and wire providers/routes in `App.tsx`**
  - `ChildHomePage.tsx`: Fetches `apiClient.getChildSchedule()`, syncs preferences, renders `FirstThenBoard` inside `max-w-[var(--canvas-child-max)]`, shows explicit calm loading/error state.
  - `PreferencesPage.tsx`: Three `>=64px` toggle rows (**Calm Mode**, **Audio Instructions**, **Text-to-Speech**) + 3 discrete `>=64px` Speech Rate segmented buttons (`Slow 0.7×`, `Normal 0.9×`, `Fast 1.1×`) — no range slider (`DESIGN.md` §6.1).
  - `RewardsPage.tsx`: Total stars banner + responsive 2–3 col shelf distinguishing **Earned** (full colour + formatted date) vs **Locked** (muted outline + `"Complete activities to unlock"`).
  - `App.tsx`: Wraps routes in `AuthProvider` + `PreferencesProvider`; keeps skip link + `<main id="main-content">`. Update `App.test.tsx` to test the routed Child workspace.

- [ ] **Step 2: Write `tests/e2e/accessibility.spec.ts` (QA-1 Proof)**
  - Test `/child`, `/child/preferences`, and `/child/rewards` in both **Standard Mode** and **Calm Mode**:
    1. `@axe-core/playwright` (`AxeBuilder`) returns `0` violations.
    2. Bounding-box loop over every visible `button, a, [role="switch"]` inside `<main>` and `<header>` asserts `width >= 48` and `height >= 48`, primary child CTAs (`data-touch-tier="child"`) `height >= 64`, and sibling child button gaps `>= 16px`.
    3. Clicking `CalmModeToggle` immediately sets `html[data-calm-mode="true"]`, `background-color: rgb(243, 244, 242)`, `transition-duration: 0s`, and `box-shadow: none` on cards.
    4. Assert zero occurrences of `"Wrong"` or `#b42318` / `rgb(180, 35, 24)` anywhere in Child UI DOM/computed styles.

- [ ] **Step 3: Run tests + Impeccable Visual Audit & Polish Checkpoint #1**
  - Run: `npm --workspace frontend run test`
  - Run: `npm run test:e2e`
  - Launch Vite (`VITE_USE_MOCK_API=true`) and run **`impeccable audit`** + **`impeccable polish`** (and **`impeccable quieter`** if anything looks cluttered) inspecting rendered screenshots of `/child`, `/child/preferences`, `/child/rewards` at `1024×768`, `768×1024`, and `1280×800` in both Standard and Calm Mode. Apply targeted visual refinements while preserving every `DESIGN.md` token. Re-run `npm run test:e2e`.

- [ ] **Step 4: Commit**
  ```powershell
  git add frontend/src/pages/child/ frontend/src/App.tsx frontend/src/App.test.tsx tests/e2e/accessibility.spec.ts
  git commit -m "feat(child): build ChildHome, Preferences, Rewards pages and QA-1 accessibility proof"
  ```

---

## Wave 3 — Activity Runner, Flat SVGs, 4 Core Plugins & QA-4 (`<100ms`)

### Task 5: Plugin-Agnostic `ActivityRunnerPage.tsx` & Flat Storybook SVG Assets

**Files:**
- Create: `frontend/src/pages/child/ActivityRunnerPage.tsx`
- Create: `frontend/public/illustrations/` flat SVGs (animals: `cat`, `dog`, `bird`, `cow`, `duck`, `frog`; instruments: `drum`, `piano`, `guitar`, `bell`; daily routines: `brush-teeth`, `wash-hands`, `pack-bag` step SVGs; MYR notes/coins & shopping items; emotions: `happy`, `sad`, `angry`, `surprised`, `calm`, `scared`; rewards: `star`, `owl-sticker`, `routine-badge`, `money-sticker`, `calm-badge`)
- Modify: `frontend/src/App.tsx` (wire `/child/activity/:slug` → `ActivityRunnerPage`)
- Test: `frontend/src/pages/child/ActivityRunnerPage.test.tsx`

**Interfaces:**
- Consumes: `getActivityPlugin(slug)` from `activities/registry.ts`, `audioEngine`, `createLatencyProbe`, `LatencyHud`, `RewardCelebration`, `apiClient.submitProgress`.
- Produces: 100% plugin-agnostic runner hosting any `ActivityPlugin` (`zero` slug conditionals), parsing `?difficulty=EASY|MEDIUM|HARD`, `?assignmentId=...`, and `?debugLatency=1`.

- [ ] **Step 1: Author consistent flat custom SVGs in `frontend/public/illustrations/`**
  - Consistent `2px–2.5px` stroke weight (`#1F2933` ink), warm storybook fills, muted crimson `#C44D4D`/`#B85D43` for red objects (e.g. RM10 note, apple), zero raw Unicode emoji, clean `viewBox="0 0 120 120"`.

- [ ] **Step 2: Write failing `frontend/src/pages/child/ActivityRunnerPage.test.tsx`**
  - Assert unknown slug renders a calm recovery card with `"Back to Board"` button (`>=64px`).
  - Assert valid plugin (injected/mocked via registry) calls `audioEngine.preload(plugin.preloadAssets)`, mounts `plugin.launch`, shows `LatencyHud` ONLY when `?debugLatency=1` is in URL, shows `RewardCelebration` on `onComplete`, and submits a valid UUIDv4 `clientRecordId` via `apiClient.submitProgress`.
  - Assert `ActivityRunnerPage.tsx` source contains zero hardcoded activity slug strings (`sound-matching`, `daily-living`, `money-shopping`, `emotion-matching`, `colour-shape-sorting`).

- [ ] **Step 3: Implement `ActivityRunnerPage.tsx` and wire route in `App.tsx`**
  - Decouple visual/audio feedback completely from async `apiClient.submitProgress` so network calls never block child taps (`AGENTS.md` #11).

- [ ] **Step 4: Run tests, lint, and typecheck**
  - Run: `npm --workspace frontend run test`
  - Run: `npm run lint`
  - Run: `npm run typecheck`
  - Expected: All PASS.

- [ ] **Step 5: Commit**
  ```powershell
  git add frontend/public/illustrations/ frontend/src/pages/child/ActivityRunnerPage.tsx frontend/src/pages/child/ActivityRunnerPage.test.tsx frontend/src/App.tsx
  git commit -m "feat(runner): add plugin-agnostic ActivityRunnerPage and flat storybook SVG assets"
  ```

---

### Task 6: 4 Core `ActivityPlugin` Modules (`sound-matching`, `daily-living`, `money-shopping`, `emotion-matching`)

*(Can be executed sequentially via `executing-plans` or fanned out across 4 isolated subagents via `subagent-driven-development`, since each plugin folder is completely independent!)*

**Files:**
- Create: `frontend/src/activities/sound-matching/{index.ts,data.ts,SoundMatchingActivity.tsx,soundMatching.test.ts}`
- Create: `frontend/src/activities/daily-living/{index.ts,data.ts,DailyLivingActivity.tsx,dailyLiving.test.ts}`
- Create: `frontend/src/activities/money-shopping/{index.ts,data.ts,MoneyShoppingActivity.tsx,moneyShopping.test.ts}`
- Create: `frontend/src/activities/emotion-matching/{index.ts,data.ts,EmotionMatchingActivity.tsx,emotionMatching.test.ts}`
- Modify: `frontend/src/activities/registry.ts` (register the 4 core plugins)

**Interfaces:**
- Consumes: `ActivityPlugin`, `ActivityPluginProps`, `ActivityEvaluateResult` from `../types`, `ui_components/*`, `@bijak-ppdk/shared`. **Never imports `pages/` or sibling plugin folders.**
- Produces: 4 `ActivityPlugin` exports registered in `frontend/src/activities/registry.ts` under slugs `"sound-matching"`, `"daily-living"`, `"money-shopping"`, `"emotion-matching"`.

- [ ] **Step 1: Write failing unit tests for all 4 plugins' pure `evaluate()` functions & integer-sen MYR math**
  - `soundMatching.test.ts`: Correct option returns `{ correct: true }`; wrong option returns `{ correct: false, hintMessage }` (never `"Wrong"`), and attempt 2+ populates `highlightOptionId`.
  - `dailyLiving.test.ts`: Tapping expected next step index advances sequence; tapping out-of-order step returns gentle hint + `highlightOptionId` for the next required step.
  - `moneyShopping.test.ts`: Integer-sen arithmetic proves `10 + 20 === 30` (`RM0.30`) matches target `30` exactly with zero float drift; under-amount prompts to add more; over-amount returns terracotta guidance `"A little too much — tap 'Take One Back'"` (never `"Wrong"`).
  - `emotionMatching.test.ts`: Matching facial expression returns `{ correct: true }`; mismatch returns gentle hint + `highlightOptionId` on retry.

- [ ] **Step 2: Run tests to verify they fail**
  - Run: `npm --workspace frontend run test`
  - Expected: FAIL (missing plugin modules).

- [ ] **Step 3: Implement all 4 plugins following `DESIGN.md` §7 contracts verbatim**
  - Every plugin captures `pointerdown` → `requestAnimationFrame` latency and invokes `onInteractionLatency(ms)`, uses `HearItAgainButton` + `GentleFeedbackBanner` + `Card`/`Button` (`>=88px` answer cards, `>=16px` grid gaps), curates 2–3 rounds per difficulty (`EASY`, `MEDIUM`, `HARD`), and fires `onComplete(ActivityAttemptResult)` on final round.
  - Register the 4 plugins in `frontend/src/activities/registry.ts`. Update `registry.test.ts` to assert those 4 plugins are registered.

- [ ] **Step 4: Run tests, ESLint boundary check, and typecheck**
  - Run: `npm --workspace frontend run test`
  - Run: `npm run lint`
  - Run: `npm run typecheck`
  - Expected: All PASS (including sibling-plugin isolation lint rules).

- [ ] **Step 5: Commit**
  ```powershell
  git add frontend/src/activities/
  git commit -m "feat(activities): implement sound-matching, daily-living, money-shopping, and emotion-matching plugins"
  ```

---

### Task 7: Impeccable Checkpoint #2 & QA-4 Performance (`<100ms`) E2E Proof

**Files:**
- Create: `tests/e2e/performance.spec.ts`

**Interfaces:**
- Consumes: Running Child activity routes (`/child/activity/sound-matching?debugLatency=1`, `/child/activity/daily-living?debugLatency=1`, etc.).
- Produces: Automated QA-4 proof (`tests/e2e/performance.spec.ts`) + visually audited/polished activity screens.

- [ ] **Step 1: Write `tests/e2e/performance.spec.ts` (QA-4 Proof)**
  - Navigate to `/child/activity/sound-matching?debugLatency=1` and `/child/activity/daily-living?debugLatency=1`.
  - Tap through multiple answer interactions (including under simulated slow 3G / offline network conditions via `context.setOffline(true)`).
  - Assert `LatencyHud` is visible with `?debugLatency=1`, hidden without it, and parsed `p95` latency is `< 100` ms (`expect(p95Ms).toBeLessThan(100)`).

- [ ] **Step 2: Run QA-4 E2E & Impeccable Visual Audit/Polish Checkpoint #2**
  - Run: `npm run test:e2e`
  - Run **`impeccable audit`** + **`impeccable polish`** on screenshots of all 4 activity screens at `1024×768` and `768×1024` (Standard & Calm Mode), verifying zero visual clutter, crisp card hierarchy, `>=88px` cards, and `>=16px` gaps. Fix any visual rough edges and re-run `npm run test:e2e`.

- [ ] **Step 3: Commit**
  ```powershell
  git add tests/e2e/performance.spec.ts frontend/src/
  git commit -m "test(e2e): add QA-4 <100ms latency proof and polish activity screens"
  ```

---

## Wave 4 — 5th Proof Plugin in Isolated Zero-Core-Change Commit & QA-2

### Task 8: Isolated 5th Plugin (`colour-shape-sorting`) Commit + QA-2 Plugin Contract Suite

**Files (Commit A — STRICTLY 0 CORE FILES):**
- Create: `frontend/src/activities/colour-shape-sorting/data.ts`
- Create: `frontend/src/activities/colour-shape-sorting/ColourShapeSortingActivity.tsx`
- Create: `frontend/src/activities/colour-shape-sorting/index.ts`
- Modify: `frontend/src/activities/registry.ts` (1 import + 1 registry entry ONLY)

**Files (Commit B — QA-2 Contract Test Suite):**
- Create: `tests/integration/activityPlugins.test.ts`
- Modify: `package.json` & create `vitest.config.ts` (so root `npm run test` also executes `tests/integration/**/*.test.ts`)
- Modify: `frontend/src/activities/registry.test.ts` (assert 5 plugins)

**Interfaces:**
- Consumes: `ActivityPlugin` from `../types`, `ui_components/*`, `@bijak-ppdk/shared`.
- Produces: 5th drop-in plugin proving `AGENTS.md` #5 & QA-2 Modularity + automated plugin contract verification across all 5 plugins.

- [ ] **Step 1: Implement `frontend/src/activities/colour-shape-sorting/` + 1-line registration in `registry.ts`**
  - Renders active item card (inline crisp SVG shape with muted storybook fills `#C44D4D` crimson, `#2E6F95` sky, `#3D7A5E` sage, `#C47A1E` amber) + 2–3 large labelled sorting bins (`min-h-[100px]`), each displaying **colour + shape silhouette SVG + crisp text label** (WCAG SC 1.4.1).
  - Pure `evaluate(roundState, binId)` with gentle non-punitive retry + `highlightOptionId` hint.
  - Register in `frontend/src/activities/registry.ts` (1 import + 1 entry). Touch **ZERO** other files!

- [ ] **Step 2: Verify 0-core-file diff and make the standalone QA-2 commit (Commit A)**
  - Run: `git status --short` → verify ONLY `frontend/src/activities/colour-shape-sorting/*` and `frontend/src/activities/registry.ts` are modified/untracked.
  - Run: `npm run lint` and `npm run typecheck` and `npm run build`
  - Commit:
    ```powershell
    git add frontend/src/activities/colour-shape-sorting/ frontend/src/activities/registry.ts
    git commit -m "feat(activities): add colour-shape-sorting 5th plugin with zero core changes"
    ```
  - Run: `git show --stat HEAD` → confirm **0 core files touched**.

- [ ] **Step 3: Write `tests/integration/activityPlugins.test.ts` (QA-2 Proof) and wire root integration tests (Commit B)**
  - Assert `listActivityPlugins()` returns all 5 canonical slugs (`sound-matching`, `daily-living`, `money-shopping`, `emotion-matching`, `colour-shape-sorting`), every plugin has valid `activityType`, `defaultPoints > 0`, `typeof launch === "function"`, synchronous `evaluate()` returning non-punitive feedback (never containing `"wrong"` case-insensitively), and `colour-shape-sorting` bin UI renders both shape silhouette SVG and visible text label.
  - Add root `vitest.config.ts` (jsdom) covering `tests/integration/**/*.test.ts` and include `vitest run` in root `package.json` `"test"` script. Update `frontend/src/activities/registry.test.ts` for 5 plugins.
  - Run: `npm run test` → Expected: PASS (shared + frontend + `tests/integration/activityPlugins.test.ts`).
  - Commit:
    ```powershell
    git add tests/integration/activityPlugins.test.ts vitest.config.ts package.json frontend/src/activities/registry.test.ts
    git commit -m "test(integration): add QA-2 5-plugin contract compliance suite"
    ```

---

## Wave 5 — Auth, Admin, Teacher Workspaces, Frontend Offline Sync & QA-3

### Task 9: `LoginPage.tsx`, `AdminUsersPage.tsx`, `AdminAuditLogsPage.tsx` & Role-Guarded Routing

**Files:**
- Create: `frontend/src/pages/auth/LoginPage.tsx`
- Create: `frontend/src/pages/admin/AdminLayout.tsx`
- Create: `frontend/src/pages/admin/AdminUsersPage.tsx`
- Create: `frontend/src/pages/admin/AdminAuditLogsPage.tsx`
- Create: `frontend/src/pages/RoleGuard.tsx`
- Modify: `frontend/src/App.tsx`
- Test: `frontend/src/pages/admin/admin.test.tsx`

**Interfaces:**
- Consumes: `useAuth`, `apiClient` (`login`, `getAdminUsers`, `createAdminUser`, `updateAdminUserRole`, `getAdminAuditLogs`), `ui_components/{Button,Card}`.
- Produces:
  - `/login`: Warm Classroom Storybook card (`max-w-[440px]`), `>=48px` labelled Username/Password inputs, `>=48px` show/hide password toggle, `>=56px` Sign In CTA, `role="alert"` danger error box, plus clean demo persona quick-fill buttons shown ONLY when `VITE_USE_MOCK_API === "true"`.
  - `/admin/users` & `/admin/audit-logs`: Clinical Notebook sidebar (`240px` desktop / drawer mobile), semantic `<table>` (`scope="col"`, sticky header, `overflow-x-auto`), exact `DESIGN.md` §6.3 role & audit badge color/icon pairs, Create User modal/form, Role/Active toggle controls (`>=48px`), read-only filterable Audit Logs (zero edit/delete buttons), and explicit Loading/Empty/Error (`Retry`) states.
  - `RoleGuard`: Redirects unauthenticated users to `/login` and wrong-role users (e.g., `CHILD` visiting `/teacher` or `/admin/*`) back to their home workspace (`/child`, `/teacher`, `/admin/users`).

- [ ] **Step 1: Write failing `frontend/src/pages/admin/admin.test.tsx`**
  - Assert `RoleGuard` redirects `CHILD` away from `/admin/audit-logs` and `/teacher`.
  - Assert `AdminUsersPage` and `AdminAuditLogsPage` render Loading skeletons, Empty states, Error + working `Retry` button, and never show edit/delete buttons on audit logs.
  - Assert `LoginPage` shows `role="alert"` error on invalid credentials and routes `CHILD` → `/child`, `TEACHER` → `/teacher`, `ADMIN` → `/admin/users`.

- [ ] **Step 2: Run test to verify it fails, then implement `RoleGuard.tsx`, `LoginPage.tsx`, `AdminLayout.tsx`, `AdminUsersPage.tsx`, `AdminAuditLogsPage.tsx`, and update `App.tsx`**
  - Also add a tiny Playwright login helper (`tests/e2e/helpers.ts`) and update `tests/e2e/accessibility.spec.ts` and `tests/e2e/performance.spec.ts` to sign in as `adam_student` via `/login` so `RoleGuard` keeps all earlier E2E suites green.

- [ ] **Step 3: Run tests, lint, and typecheck**
  - Run: `npm run test`
  - Run: `npm run lint`
  - Run: `npm run typecheck`
  - Expected: All PASS.

- [ ] **Step 4: Commit**
  ```powershell
  git add frontend/src/pages/RoleGuard.tsx frontend/src/pages/auth/ frontend/src/pages/admin/ frontend/src/App.tsx
  git commit -m "feat(auth-admin): build LoginPage, RoleGuard, AdminUsers, and read-only AdminAuditLogs UI"
  ```

---

### Task 10: Teacher Clinical Notebook Workspace + Impeccable Checkpoint #3

**Files:**
- Create: `frontend/src/pages/teacher/TeacherLayout.tsx`
- Create: `frontend/src/pages/teacher/TeacherDashboardPage.tsx`
- Create: `frontend/src/pages/teacher/AssignmentsPage.tsx`
- Create: `frontend/src/pages/teacher/StudentDetailPage.tsx`
- Create: `frontend/src/pages/teacher/ManageRewardsPage.tsx`
- Create: `frontend/src/pages/teacher/ReportsPage.tsx`
- Modify: `frontend/src/App.tsx`
- Test: `frontend/src/pages/teacher/teacher.test.tsx`

**Interfaces:**
- Consumes: `useAuth`, `apiClient` (all Teacher & Reports methods), `ui_components/{Button,Card}`.
- Produces:
  - `/teacher` (`TeacherDashboardPage`): 4-col KPI summary row (`Avg Accuracy %`, `Avg Completion Time`, `Total Completed`, `Avg Feedback p95 ms` — all `tabular-nums`), Student & Activity `<select>` filter toolbar (`min-h-[48px]`), recent progress table, quick PDF/CSV export triggers, explicit Loading/Empty/Error states.
  - `/teacher/assignments` (`AssignmentsPage`): Select student → assign activity + difficulty + order → reorder schedule via accessible `Move Up` / `Move Down` (`>=48×48px`) and `Remove` buttons (no fragile drag-and-drop).
  - `/teacher/students/:studentProfileId` (`StudentDetailPage`): Student profile summary, progress history table, timestamped `TeacherNote` feed + add note form (2000-char counter + validation).
  - `/teacher/rewards` (`ManageRewardsPage`): Catalogue grid + manual Star/Sticker/Badge award form for selected student.
  - `/teacher/reports` (`ReportsPage`): Student & Activity filters + paired `Export PDF` (`--color-primary`) & `Export CSV` (secondary) buttons showing `"Exporting..."` while downloading Blob.

- [ ] **Step 1: Write failing `frontend/src/pages/teacher/teacher.test.tsx`**
  - Assert KPI metrics render with `tabular-nums` and update when Student/Activity filter changes.
  - Assert `AssignmentsPage` `Move Up`/`Move Down` buttons call `apiClient.reorderSchedule` with the swapped `orderedAssignmentIds`.
  - Assert `StudentDetailPage` submits a new timestamped note and renders Loading/Empty/Error (`Retry`) states.
  - Assert `ReportsPage` triggers PDF & CSV export downloads and shows `"Exporting..."` during pending state.

- [ ] **Step 2: Run test to verify it fails, then implement all 6 Teacher pages and wire `/teacher/*` routes in `App.tsx`**

- [ ] **Step 3: Run tests + Impeccable Checkpoint #3 (`audit`, `critique`, `harden`, `polish`)**
  - Run: `npm run test`
  - Inspect rendered screenshots of `/login`, `/teacher`, `/teacher/assignments`, `/teacher/students/:id`, `/teacher/rewards`, `/teacher/reports`, `/admin/users`, and `/admin/audit-logs` at `1280×800` and `768×1024`. Run **`impeccable audit`**, **`impeccable critique`**, **`impeccable harden`**, and **`impeccable polish`** to eliminate any AI-slop, layout crowding, table overflow, or contrast/focus blemishes while keeping `DESIGN.md` tokens intact.

- [ ] **Step 4: Commit**
  ```powershell
  git add frontend/src/pages/teacher/ frontend/src/App.tsx
  git commit -m "feat(teacher): build Clinical Notebook dashboard, assignments, notes, rewards, and reports UI"
  ```

---

### Task 11: Frontend Offline Sync (`vite-plugin-pwa` + `idb`) & QA-3 Offline E2E Proof

**Files:**
- Modify: `frontend/package.json` (add approved `vite-plugin-pwa` `~0.21.1`, `idb` `~8.0.2`)
- Modify: `frontend/vite.config.ts` (configure Workbox precaching of app shell, `/fonts/*.woff2`, `/illustrations/*.svg`, `/audio/*`)
- Create: `frontend/src/offline/db.ts`
- Create: `frontend/src/offline/OfflineSyncService.ts`
- Test: `frontend/src/offline/offlineSync.test.ts`
- Modify: `frontend/src/pages/child/{ChildLayout,ChildHomePage,ActivityRunnerPage}.tsx` (cache schedule on load, fall back to `cached_schedule` when offline, save to `pending_progress` when offline, auto-sync on `online` event + wire `SyncStatusBadge` `"Sync Now (N)"`)
- Modify: `playwright.config.ts` (serve production PWA `vite preview --port 5173` after build so Workbox Service Worker caching is tested faithfully per `PRD.md` §7)
- Create: `tests/e2e/offlineSync.spec.ts`

**Interfaces:**
- Consumes: `idb` (`openDB`), `apiClient.offlineSync`, `@bijak-ppdk/shared` (`ChildScheduleResponse`, `SubmitProgressRequest`).
- Produces:
  - `openOfflineDb()` (`db.ts`): IndexedDB database `"bijak-ppdk-offline"` with object stores `cached_schedule` (keyPath `"studentProfileId"`) and `pending_progress` (keyPath `"clientRecordId"`).
  - `OfflineSyncService`: `cacheSchedule(schedule)`, `getCachedSchedule(studentProfileId)`, `saveLocally(record: SubmitProgressRequest)`, `getPendingCount()`, `synchronise()`, `subscribe(listener)` + browser `online` listener.

- [ ] **Step 1: Install `vite-plugin-pwa` and `idb` in `frontend/`**
  - Run: `npm --workspace frontend install vite-plugin-pwa@~0.21.1 idb@~8.0.2`
  - Expected: Only those 2 `TECH_STACK.md`-approved packages added to `frontend/package.json`.

- [ ] **Step 2: Write failing `frontend/src/offline/offlineSync.test.ts`**
  - Keep `TECH_STACK.md` #3 clean (no `fake-indexeddb` package): inject a minimal in-memory `OfflineStore` adapter into `OfflineSyncService` for Vitest (`db.ts` provides the real `idb` adapter in Chromium, verified end-to-end in `tests/e2e/offlineSync.spec.ts`).
  - Assert `saveLocally(record)` persists to `pending_progress`, increments `getPendingCount()`, and `synchronise()` posts batch to `apiClient.offlineSync` and deletes `SYNCED` / `ALREADY_SYNCED` entries.
  - Assert replaying `synchronise()` twice concurrently or sequentially with the same `clientRecordId` sends zero duplicate mutations and leaves `pendingCount === 0`.

- [ ] **Step 3: Implement `db.ts`, `OfflineSyncService.ts`, Workbox config in `frontend/vite.config.ts`, and wire into Child pages**
  - Update `playwright.config.ts` to run `npm --workspace frontend run build` + `npm --workspace frontend run preview -- --port 5173` with `VITE_USE_MOCK_API=true` (so Workbox SW precache actually activates in E2E).

- [ ] **Step 4: Write and run `tests/e2e/offlineSync.spec.ts` (QA-3 Frontend Proof)**
  - Sign in as `adam_student` online so schedule & assets precache.
  - Switch Playwright context offline (`await context.setOffline(true)`).
  - Complete an activity offline → assert no crash, `RewardCelebration` displays, and `SyncStatusBadge` shows `"Offline · Saved on tablet"` / pending count.
  - Restore online (`await context.setOffline(false)`) → assert automatic sync completes (`SyncStatusBadge` returns to `"Online"` with `0` pending) and Teacher Dashboard reflects the newly synced completion with zero duplicate rows.

- [ ] **Step 5: Run unit tests, build, and full Playwright E2E suite**
  - Run: `npm run test`
  - Run: `npm run build`
  - Run: `npm run test:e2e`
  - Expected: All PASS (`smoke.spec.ts`, `accessibility.spec.ts`, `performance.spec.ts`, `offlineSync.spec.ts`).

- [ ] **Step 6: Commit**
  ```powershell
  git add frontend/ package-lock.json playwright.config.ts tests/e2e/offlineSync.spec.ts
  git commit -m "feat(offline): add Workbox PWA cache, IndexedDB OfflineSyncService, and QA-3 offline E2E proof"
  ```

---

## Final Gate — Graphify Boundary Proof, Ponytail Review/Debt & Verification

### Task 12: Graphify AST Layer Audit, Ponytail Review/Debt, `TASKS.md` Update & Full Gate

**Files:**
- Create: `.graphifyignore`
- Modify: `TASKS.md` (tick all completed frontend items across Slices 1–5; leave backend Express/Prisma/Docker items unchecked)

**Interfaces:**
- Consumes: Complete frontend codebase on `feat/frontend-complete`.
- Produces: Verified architectural boundaries, debt ledger of mock shortcuts, updated `TASKS.md`, green CI/PR gate.

- [ ] **Step 1: Run Graphify local AST extraction and verify `AGENTS.md` #2 layer boundaries**
  - Create `.graphifyignore` containing `package.json` (per Graphify monorepo guidance).
  - Run (if `graphify` CLI is installed):
    ```powershell
    graphify extract . --code-only
    graphify importers frontend/src/pages
    graphify importers frontend/src/activities
    ```
  - Expected: Zero `ui_components/` files import `pages/` or `activities/`; zero `activities/` files import `pages/` or sibling plugin folders. *(If `graphify` CLI is not installed on PATH, verify via `npm run lint` + `rg` import check and note it in the final report.)*

- [ ] **Step 2: Run `/ponytail-review branch` and `/ponytail-debt`**
  - Fix any Must-Fix findings from `/ponytail-review branch`.
  - Confirm `/ponytail-debt` lists every `// shortcut:` mock hook cleanly so nothing is forgotten when wiring the real Express backend.

- [ ] **Step 3: Update `TASKS.md` for completed frontend deliverables and run full `verification-before-completion` gate**
  - Update `TASKS.md` (mark completed frontend items `[x]` and mixed frontend/backend items `[/]` with clear note that backend awaits backend sprint).
  - Run every required check (`AGENTS.md` #17):
    ```powershell
    npm run lint
    npm run typecheck
    npm run test
    npm run test:e2e
    npm run build
    npm run format:check
    ```
  - Expected: All 6 commands exit `0`.

- [ ] **Step 4: Commit and run `finishing-a-development-branch`**
  ```powershell
  git add .graphifyignore TASKS.md
  git commit -m "docs(tasks): update completed frontend slices and add graphifyignore"
  ```
  - Present merge/PR options to merge `feat/frontend-complete` into `develop`.
