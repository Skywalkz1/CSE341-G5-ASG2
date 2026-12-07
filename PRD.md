# PRD: Bijak PPDK

> Quality-driven web/tablet digital learning platform for children with special needs (including autistic learners) at **PPDK (Pertubuhan Pemulihan Dalam Komuniti) USM**.
> Built for Group 5 teammates and AI coding agents. Read **Section 0** and [`AGENTS.md`](./AGENTS.md) first.

| Field | Value |
|---|---|
| **Course** | CKS221 / CSE341: Software Architecture and Design |
| **Deliverable** | Assignment 2: Quality-Driven Software Prototype (20%, Due Week 13) |
| **Session** | Semester 1, Academic Session 2026/2027 |
| **Institution** | School of Computer Sciences, Universiti Sains Malaysia (USM) |
| **Lecturer** | Dr. Nor Athiyah Abdullah |
| **Baseline Source** | Assignment 1 Architecture Report ([`docs/assignment/CSE341 ASG1 Group5.md`](./docs/assignment/CSE341%20ASG1%20Group5.md)) |
| **Version** | 1.0 (Brainstorming Locked Baseline) |

### Group 5 Team Ownership & Quality Attribute Leads

| Slice | Member | Matric No. | Architectural Ownership | Lead Quality Attribute Proof |
|---|---|---|---|---|
| **Slice 1** | **Hamimi Syakir bin Amir** | 23303880 | DB Foundation (`database/`), Auth, RBAC, `AuditLog`, Admin UI | **QA-5: Security & Accountability** |
| **Slice 2** | **Haris Zakuwan bin Sa-Udi** | 23302870 | Child UI Kit (`ui_components/`), Calm Mode, TTS, First-Then `VisualSchedule` | **QA-1: Usability & Accessibility** |
| **Slice 3** | **Muhammad Johan bin Talib** | 23304219 | `ActivityPlugin` Engine, Audio Preloader, Sound Matching, Daily Living Routines | **QA-4: Performance (`<100ms`)** |
| **Slice 4** | **Harith Haikal bin Shamsul Noor Azani** | 23303696 | Money & Shopping (MYR), Face-to-Emotion, 5th Proof Plugin (Colour & Shape Sorting), Rewards | **QA-2: Modularity & Extensibility** |
| **Slice 5** | **Muhammad Haris Sufyan bin Mohd Shukri** | 23303115 | `OfflineSyncService` (IndexedDB + PWA + Backend Sync), Progress Tracking, Teacher Analytics/Assignments/Notes, PDF & CSV Reports | **QA-3: Offline Resilience** |

---

## 0. Instructions for AI Coding Agents & Canonical Spec Map

Each technical concern has **one canonical file** to prevent schema, API, or visual drift:

| Before touching... | Read this canonical file first |
|---|---|
| Global rules, git workflow, forbidden patterns | [`AGENTS.md`](./AGENTS.md) |
| Dependencies, runtimes, test tools | [`docs/specs/TECH_STACK.md`](./docs/specs/TECH_STACK.md) |
| Folder layout, 3-layer boundaries, `ActivityPlugin`, `OfflineSyncService` | [`docs/specs/ARCHITECTURE.md`](./docs/specs/ARCHITECTURE.md) |
| Tables, columns, enums, Prisma schema, seed data | [`docs/specs/DATABASE.md`](./docs/specs/DATABASE.md) |
| REST endpoints, request/response JSON, RBAC & AuditLog triggers | [`docs/specs/API_CONTRACTS.md`](./docs/specs/API_CONTRACTS.md) |
| Warm Classroom Storybook palette, Calm Mode CSS, touch targets, SVGs | [`docs/specs/DESIGN.md`](./docs/specs/DESIGN.md) |
| Sprint checklist & current progress | [`TASKS.md`](./TASKS.md) |

---

## 1. Problem, Vision & Assignment 1 Alignment

Children with special needs and autistic learners at PPDK USM benefit from predictable, sensory-safe, audio-visual exercises tailored to individual pace, while educators need structured progress tracking without administrative overhead.

**Bijak PPDK** implements Group 5's Assignment 1 **4+1 Architecture** faithfully in working code:
- **Logical View (8 Modules):** User Auth & Role Management, Student Profile Management, Learning Activity Management, Activity Assignment & Personalisation, Accessibility & Learning Preferences, Progress Tracking, Rewards & Achievements, Teacher Dashboard & Reporting.
- **Process View:** Teacher assigns ordered activities → Child logs in, loads preferences + First-Then schedule, plays with gentle non-punitive retry → Progress & rewards persist online or queue offline via `OfflineSyncService` → Teacher monitors analytics and exports PDF/CSV.
- **Development View (Strict 3 Layers):** `frontend/{pages,activities,ui_components}` → `backend/{authentication,api,services,reports,offline_sync}` → `database/{models,repository,migrations}`.
- **Physical View (3 Tiers):** Child Tablet / Teacher Laptop Web Browser (PWA) ↔ Node.js/Express Web & Application Server (HTTPS/JSON) ↔ PostgreSQL 16 Relational DBMS (TCP/IP SQL).
- **Use Case View:** Distinct capabilities enforced server-side for **Child**, **Teacher**, and **Admin**.

---

## 2. Target Users & Roles

| Persona | DB Role (`Role`) | Primary Device | Core Goals |
|---|---|---|---|
| **Child (Special-Needs / Autistic Learner)** | `CHILD` | Tablet / Smartboard | Follow First-Then visual schedule, adjust Calm Mode/TTS, complete interactive activities with gentle feedback, collect stars/stickers/badges |
| **Teacher (PPDK Educator)** | `TEACHER` | Laptop / Smartboard | Assign activities & difficulty in schedule order, write timestamped notes, track accuracy & completion time, manage rewards, export PDF/CSV reports |
| **Administrator** | `ADMIN` | Laptop | Manage user accounts & RBAC roles, inspect immutable system `AuditLog` entries |

---

## 3. Quality Attributes & Measurable Proof Strategy (5 Proven — Exceeds Minimum of 4)

Assignment 2 requires proving quality attributes through **architecture + working code + concrete evidence** (never claims).

| ID | Quality Attribute | Lead | Architectural Mechanism | Concrete Implementation | Measurable / Live-Demo Evidence |
|---|---|---|---|---|---|
| **QA-1** | **Usability & Accessibility** | Haris Zakuwan | `LearningPreferences` (`calmMode`, `audioInstructions`, `textToSpeech`), `VisualSchedule` (First-Then), shared `ui_components` | Warm Classroom Storybook tokens (`#FAF7F0` low-glare canvas), 1-tap Calm Mode (`data-calm-mode="true"`), `>=56–72px` child targets (`>=48px` floor), non-punitive retry with hint/enlarge | Playwright + `@axe-core/playwright` zero critical WCAG AA violations; automated DOM bounding-box test asserting every child control `>= 48×48px`; live Calm Mode & gentle-retry demo |
| **QA-2** | **Modularity & Extensibility** | Haikal | `ActivityPlugin` interface (`launch()`, `evaluate()`) isolated inside `frontend/activities/` | Self-contained plugin folders + single-entry `registry.ts`; `ActivityRunnerPage`, `progressService`, `offlineSyncService`, and `repository` are 100% activity-agnostic | Dedicated 5th plugin (`colour-shape-sorting`) added in its own folder + 1 registry entry + seed row with **0 lines changed** in core pages/services/repository (proven via git diff + Vitest plugin contract suite) |
| **QA-3** | **Offline Resilience (Fault Tolerance)** | Haris Sufyan | `OfflineSyncService` (`saveLocally()`, `synchronise()`) + Workbox PWA cache + idempotent backend `/api/v1/offline-sync` | IndexedDB stores (`cached_schedule`, `pending_progress`) with UUIDv4 `clientRecordId`; `SyncStatusBadge`; automatic sync on `online` event | Live DevTools **Offline** demo: child finishes an activity offline (no crash, reward preview + pending badge shown), reconnects, record syncs automatically to PostgreSQL & appears on Teacher Dashboard; Supertest/Playwright idempotency test proves 0 duplicate records on replay |
| **QA-4** | **Performance (`<100ms` Feedback)** | Johan | Preloaded Web Audio `AudioBuffer`s + synchronous client-side `plugin.evaluate()` decoupled from async network save | `AudioEngine.ts` decodes audio assets on launch; `latencyProbe.ts` measures `pointerdown` → visual/audio feedback render; optional `LatencyHud` (`?debugLatency=1`) | Stored `feedbackLatencyP95Ms` on `ProgressRecord`; automated Playwright/Vitest timing test asserting p95 interaction feedback `< 100ms` even under simulated offline/3G throttling; live HUD demo |
| **QA-5** | **Security & Accountability** | Hamimi Syakir | `AuthenticationService` (bcrypt + JWT + server-side RBAC middleware) + append-only `AuditLog` | `requireAuth()`, `requireRole()`, `enforceChildOwnership()` on every route; `auditLogRepository` exposes create/read only (no update/delete) | Automated Supertest RBAC matrix testing `401` (unauthenticated) & `403` (Child calling Teacher/Admin or peer routes) + live unauthorized-access demo + Admin viewing resulting `ACCESS_DENIED` / `REPORT_EXPORTED` `AuditLog` rows |

---

## 4. Functional Requirements by Team Slice

### Slice 1 — DB Foundation, Auth, RBAC & Admin *(Owner: Hamimi Syakir)*
- **FR-1.1:** Author `database/models/schema.prisma`, initial SQL migration, deterministic `seed.ts`, and typed repositories under `database/repository/` per [`DATABASE.md`](./docs/specs/DATABASE.md).
- **FR-1.2:** Implement `backend/authentication/` (`authService.ts`, `rbacMiddleware.ts`, `auditLogger.ts`) and `/api/v1/auth/*` routes.
- **FR-1.3:** Implement `/api/v1/admin/*` endpoints (list/create users with automatic child profile/preferences/schedule creation, update role/active flag, filterable read-only audit logs).
- **FR-1.4:** Build `LoginPage.tsx`, `AdminUsersPage.tsx`, and `AdminAuditLogsPage.tsx`.
- **FR-1.5:** Write Supertest RBAC & AuditLog integration test suite (`tests/integration/rbac.test.ts`).

### Slice 2 — Child UI Kit, Accessibility & First-Then Schedule *(Owner: Haris Zakuwan)*
- **FR-2.1:** Implement Warm Classroom Storybook CSS tokens & `[data-calm-mode="true"]` overrides in `frontend/src/styles/theme.css` per [`DESIGN.md`](./docs/specs/DESIGN.md).
- **FR-2.2:** Build shared `frontend/ui_components/` primitives: `Button`, `Card`, `FirstThenBoard`, `GentleFeedbackBanner`, `CalmModeToggle`, `HearItAgainButton`, `SyncStatusBadge`.
- **FR-2.3:** Build `preferencesContext.tsx` synced with `GET /api/v1/child/schedule` & `PATCH /api/v1/child/preferences` (supports instant Calm Mode, Audio Instructions, TTS, Speech Rate).
- **FR-2.4:** Build `ChildHomePage.tsx` (First-Then Task Board auto-advancing on completion) and `PreferencesPage.tsx`.
- **FR-2.5:** Write Playwright + `@axe-core/playwright` accessibility & `>=48px` touch-target test suite (`tests/e2e/accessibility.spec.ts`).

### Slice 3 — Activity Plugin Engine, Audio Engine & 2 Core Activities *(Owner: Johan)*
- **FR-3.1:** Define `ActivityPlugin` interface (`frontend/activities/types.ts`), `registry.ts`, and activity-agnostic `ActivityRunnerPage.tsx`.
- **FR-3.2:** Implement `AudioEngine.ts` (preloaded Web Audio buffers + Web Speech API TTS with Calm Mode silence rule for celebration chimes) and `latencyProbe.ts` + `LatencyHud.tsx`.
- **FR-3.3:** Build **Sound Matching** plugin (`frontend/activities/sound-matching/`): Animal & Musical Instrument rounds across Easy/Medium/Hard (2–3 curated rounds each) with prominent "Hear It Again" button and gentle retry hints.
- **FR-3.4:** Build **Daily Living Routines** plugin (`frontend/activities/daily-living/`): Ordered step-tapping tasks (e.g., brushing teeth, washing hands, packing school bag) across difficulty levels with visual step slots and gentle retry.
- **FR-3.5:** Write `<100ms` interaction latency test suite (`tests/e2e/performance.spec.ts`).

### Slice 4 — 2 Core Activities, 5th Extensibility Proof Plugin & Rewards *(Owner: Haikal)*
- **FR-4.1:** Build **Money & Shopping** plugin (`frontend/activities/money-shopping/`): Add priced items to a virtual basket and tap Malaysian Ringgit coins/notes (`RM0.10`, `RM0.20`, `RM0.50`, `RM1`, `RM5`, `RM10`) until matching the exact total, with gentle feedback if over/under.
- **FR-4.2:** Build **Face-to-Emotion Matching** plugin (`frontend/activities/emotion-matching/`): Match clear illustrated facial expressions (Happy, Sad, Angry, Surprised, Calm, Scared) to emotion labels with TTS read-aloud.
- **FR-4.3:** Build 5th drop-in plugin **Colour & Shape Sorting** (`frontend/activities/colour-shape-sorting/`) strictly via `ActivityPlugin` without touching core pages/services/repository (documented as dedicated PR/commit for QA-2 proof).
- **FR-4.4:** Build `rewardService.ts`, `RewardCelebration.tsx`, `RewardsPage.tsx` (Child stars/stickers/badges gallery), and `ManageRewardsPage.tsx` (Teacher manual reward awarding).
- **FR-4.5:** Write Vitest `ActivityPlugin` contract compliance tests across all 5 plugins (`tests/integration/activityPlugins.test.ts`).

### Slice 5 — Offline Sync, Progress Tracking & Teacher Dashboard/Reports *(Owner: Haris Sufyan)*
- **FR-5.1:** Implement `frontend/offline/` (`db.ts`, `OfflineSyncService.ts`) + Workbox PWA caching in `vite.config.ts` so Child schedule, preferences, audio, and SVGs work offline and queue `ProgressRecord`s in IndexedDB.
- **FR-5.2:** Implement `backend/offline_sync/offlineSyncService.ts`, `backend/services/{progressService,assignmentService,analyticsService,studentService}.ts`, and corresponding API routes.
- **FR-5.3:** Implement `backend/reports/{pdfReportBuilder,csvReportBuilder}.ts` (`pdfkit` PDF + RFC-4180 CSV) wired to `GET /api/v1/reports/export` with `REPORT_EXPORTED` audit logging.
- **FR-5.4:** Build Teacher pages: `TeacherDashboardPage.tsx` (accuracy & completion-time analytics filtered by student & activity), `AssignmentsPage.tsx` (assign activity, difficulty, First-Then order), `StudentDetailPage.tsx` (timestamped `TeacherNote`s + progress history), and `ReportsPage.tsx` (PDF/CSV download).
- **FR-5.5:** Write offline sync idempotency integration tests (`tests/integration/offlineSync.test.ts`) and Playwright offline-mode E2E test (`tests/e2e/offlineSync.spec.ts`).

---

## 5. Core User Flows

### 5.1 Child Learning & Offline Sync Flow
```mermaid
flowchart TD
    A[Child Signs In] --> B[Fetch VisualSchedule + Preferences + Cache Locally]
    B --> C[Apply Calm Mode / Audio / TTS]
    C --> D[First-Then Task Board]
    D --> E[Launch ActivityPlugin + Preload Audio]
    E --> F[Child Taps Answer]
    F --> G{"evaluate() locally <100ms"}
    G -->|Needs Retry| H[GentleFeedbackBanner + Optional Hint/Enlarge]
    H --> F
    G -->|Complete| I[Show RewardCelebration — Static & Silent if Calm Mode]
    I --> J{"Network Online?"}
    J -->|Yes| K[POST /api/v1/progress]
    J -->|No| L[OfflineSyncService.saveLocally in IndexedDB]
    L --> M[Online Event Restored]
    M --> N[POST /api/v1/offline-sync Idempotent Batch]
    K --> O[Advance First-Then Board & Update Teacher Analytics]
    N --> O
```

### 5.2 Teacher Assignment & Reporting Flow
```mermaid
flowchart LR
    T[Teacher Signs In] --> A[Select Student]
    A --> B[Assign Activity + Difficulty + Schedule Order]
    A --> C[Add Timestamped Teacher Note]
    A --> D[Grant Star / Sticker / Badge]
    A --> E[Filter Analytics by Student & Activity]
    E --> F[Export PDF or CSV via backend/reports]
    B & C & D & F --> L[(AuditLog)]
```

---

## 6. MVP Build Order & Milestones (Weeks 10–13)

| Phase | Target Window | Milestone |
|---|---|---|
| **Sprint 0: Contract Lock** | Week 10 (Days 1–3) | Workspace scaffold (`shared/`, `database/`, `backend/`, `frontend/`), `docker-compose.yml`, Prisma schema + seed, `ActivityPlugin` interface, Warm Classroom Storybook `theme.css` merged to `develop` |
| **Sprint 1: Parallel Slices** | Week 10–11 | All 5 teammates build Slices 1–5 in parallel branches against locked contracts |
| **Sprint 2: Integration & 5th Plugin** | Week 11–12 | Merge Slices 1–5 to `develop`; Haikal adds 5th plugin (`colour-shape-sorting`) in isolated PR proving 0 core changes; wire live APIs end-to-end |
| **Sprint 3: Quality Proofs & QA** | Week 12 | Run & verify all 5 QA automated suites (axe-core, plugin contract, offline E2E, `<100ms` latency, RBAC matrix); fix edge cases; deploy optional hosted demo |
| **Submission & Demo** | Week 13 | Freeze `main`, record crisp system demo video covering all 5 Quality Attributes, submit 1–2 page summary + GitHub link/credentials via e-learn |

---

## 7. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| **Schema or API drift across 5 teammates** | Broken integration in Week 12 | Lock `shared/` types + `DATABASE.md` + `API_CONTRACTS.md` in Sprint 0; enforce CI `typecheck` on every PR |
| **Audio/SVG asset bloat slows development** | Delays on Slices 3–4 | Curate 2–3 rounds per difficulty; use clean lightweight flat SVGs and Web Audio synthesis fallback where helpful |
| **Offline PWA Service Worker caching issues in dev** | Flaky offline demo | Test offline mode against `vite preview` (production PWA build), not Vite HMR dev server; verify in Playwright |
| **Browser TTS voice inconsistencies across OS** | Silent prompts in demo | Wrap `window.speechSynthesis` defensively with graceful fallback to preloaded audio clips and visible prompt text |
| **Layer boundary shortcuts under deadline** | Weakens A1 architectural fidelity | Enforce 3-layer rules in `AGENTS.md` and code reviews before merging to `develop` |
