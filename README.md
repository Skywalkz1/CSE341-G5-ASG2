# Bijak PPDK

> Quality-driven digital learning platform for children with special needs (including autistic learners) at **PPDK (Pertubuhan Pemulihan Dalam Komuniti) USM**.
> **CKS221 / CSE341: Software Architecture and Design — Assignment 2 (Group 5, Semester 1 2026/2027)**

---

## 1. Architecture Overview (1:1 Alignment with Assignment 1)

Bijak PPDK implements our Assignment 1 **4+1 Architecture** across a strict **3-layer / 3-tier** design:

- **Layer 1 — Frontend (`frontend/`, React 19 + Vite + TypeScript + Tailwind v4 PWA):**
  - `pages/` → `activities/` (`ActivityPlugin` registry + 5 plugins) → `ui_components/` (Warm Classroom Storybook kit, Calm Mode, First-Then `VisualSchedule`, Audio/TTS) + `offline/` (`OfflineSyncService` IndexedDB queue).
- **Layer 2 — Backend Services (`backend/`, Node.js 22 + Express + TypeScript):**
  - `api/` → `authentication/` (JWT, bcrypt, RBAC, `AuditLog`), `services/`, `reports/` (`pdfkit` PDF + CSV), `offline_sync/` (idempotent batch sync).
- **Layer 3 — Database (`database/`, PostgreSQL 16 + Prisma):**
  - `repository/` (only layer allowed to query DB) → `models/` (`schema.prisma`), `migrations/` (SQL migrations + deterministic `seed.ts`).

See [`PRD.md`](./PRD.md) and [`docs/specs/ARCHITECTURE.md`](./docs/specs/ARCHITECTURE.md) for the complete architecture specification.

---

## 2. Quickstart (Local Grading Setup)

### Prerequisites
- **Node.js `22 LTS`** (`node -v`)
- **Docker Desktop** (for local PostgreSQL 16 via Docker Compose) — *or any local/cloud PostgreSQL 16 URL in `backend/.env`*

### Run Locally
```powershell
# 1. Start PostgreSQL 16
docker compose up -d

# 2. Configure environment variables
Copy-Item backend\.env.example backend\.env

# 3. Install workspace dependencies
npm install

# 4. Run database migrations & seed demo accounts + 5 activities
npm run db:migrate
npm run db:seed

# 5. Start Backend API (:4000) and Frontend (:5173)
npm run dev
```

> **Mock or live data:** without a `frontend/.env` file the app uses the real backend. To work on screens whose backend routes are not finished yet, run `Copy-Item frontend\.env.example frontend\.env` and restart `npm run dev`; the app then uses in-browser mock data. Delete `frontend/.env` to go back to live data.

> **Tests need PostgreSQL:** `npm run test` rebuilds a separate `bijak_ppdk_test` database, so keep Docker running. Your demo data is not touched.

Open `http://localhost:5173` in a browser (use tablet viewport in DevTools for Child mode, desktop for Teacher/Admin).

> **Testing Offline Resilience (PWA):** Run `npm run build` and `npm run preview --workspace=frontend` so Workbox Service Worker caching is active before toggling DevTools **Network → Offline**.

---

## 3. Seeded Demo Accounts (For Grading & System Demo)

| Role | Username | Password | Pre-Seeded Experience |
|---|---|---|---|
| **Admin** | `admin_ppdk` | `Admin@PPDK2026` | Full RBAC user management + filterable `AuditLog` viewer |
| **Teacher** | `cikgu_amina` | `Teacher@PPDK2026` | Analytics dashboard, assignments, student notes, reward grants, PDF/CSV export |
| **Child (Standard Mode)** | `adam_student` | `Child@PPDK2026` | First-Then task board with assigned activities, audio & TTS enabled |
| **Child (Calm Mode)** | `sara_student` | `Child@PPDK2026` | Pre-configured with **Calm Mode** active (muted palette, 0ms motion, silent chimes) |

---

## 4. How to Verify All 5 Quality Attributes (Evidence Guide)

| Quality Attribute | Lead | Automated Proof Command | Live-Demo Steps |
|---|---|---|---|
| **1. Usability & Accessibility** | Haris Zakuwan | `npm run test:e2e -- accessibility` | Log in as `adam_student`, toggle **Calm Mode** (instant muted stone palette + zero animation), trigger a wrong tap to see non-punitive `GentleFeedbackBanner` + hint enlargement, and follow the First-Then board. |
| **2. Modularity & Extensibility** | Haikal | `npm run test -- activityPlugins` | Inspect `frontend/src/activities/colour-shape-sorting/` and its isolated PR/commit: the 5th activity plugs into `registry.ts` with **0 lines changed** in `ActivityRunnerPage`, `services/`, or `repository/`. |
| **3. Offline Resilience** | Haris Sufyan | `npm run test -- offlineSync` & `npm run test:e2e -- offlineSync` | Log in as `adam_student` on PWA preview, open DevTools → **Network → Offline**, complete an activity (no crash, local pending-sync badge shown), go back **Online** → auto-syncs to PostgreSQL and appears on `cikgu_amina`'s Teacher Dashboard with zero duplicates. |
| **4. Performance (`<100ms`)** | Johan | `npm run test:e2e -- performance` | Append `?debugLatency=1` on a Child activity URL to display `LatencyHud`, tap answers in **Sound Matching** (including offline/Slow 3G), and verify p95 tap-to-feedback latency `< 100ms` (also saved on each `ProgressRecord`). |
| **5. Security & Accountability** | Hamimi Syakir | `npm run test -- rbac` | Sign in as `adam_student`, open DevTools → Console and run `fetch("/api/v1/teacher/analytics", { headers: { Authorization: "Bearer " + sessionStorage.getItem("bijak_ppdk_session_token") } }).then((r) => console.log(r.status))` → `403`. (Opening `/admin/audit-logs` in the address bar only redirects, because the frontend guard stops it before the API is called.) Then sign in as `admin_ppdk` and view the immutable `ACCESS_DENIED` & `REPORT_EXPORTED` rows in `AuditLog`. |

---

## 5. Application Routes

| Workspace | Routes | Allowed Roles |
|---|---|---|
| **Auth** | `/login` | Public |
| **Child Tablet** | `/child`, `/child/activity/:slug`, `/child/rewards`, `/child/preferences` | `CHILD` |
| **Teacher Dashboard** | `/teacher`, `/teacher/students/:id`, `/teacher/assignments`, `/teacher/rewards`, `/teacher/reports` | `TEACHER`, `ADMIN` |
| **Admin Panel** | `/admin/users`, `/admin/audit-logs` | `ADMIN` |

---

## 6. Validation Commands

Run from repository root before opening any PR:

```powershell
npm run lint        # ESLint across all workspaces
npm run typecheck   # TypeScript strict check across shared, database, backend, frontend
npm run test        # Vitest unit & Supertest integration tests (RBAC, plugins, offline idempotency)
npm run build       # Production build (verifies Vite PWA + Express TypeScript compilation)
npm run test:e2e    # Playwright E2E (axe-core WCAG AA, touch targets, offline sync, <100ms latency)
```

---

## 7. Team & Canonical Documentation Index

| Member (Group 5) | Matric No. | Slice & Lead QA Proof |
|---|---|---|
| Hamimi Syakir bin Amir | 23303880 | Slice 1: DB, Auth, RBAC, Admin (`QA-5: Security`) |
| Haris Zakuwan bin Sa-Udi | 23302870 | Slice 2: Child UI Kit, Calm Mode, First-Then (`QA-1: Usability`) |
| Muhammad Johan bin Talib | 23304219 | Slice 3: ActivityPlugin Engine, Audio, Sound & Daily Living (`QA-4: Performance`) |
| Harith Haikal bin Shamsul Noor Azani | 23303696 | Slice 4: Money, Emotion, 5th Proof Plugin, Rewards (`QA-2: Modularity`) |
| Muhammad Haris Sufyan bin Mohd Shukri | 23303115 | Slice 5: Offline Sync, Progress, Teacher Dashboard & PDF/CSV (`QA-3: Offline`) |

**Canonical Specifications:**
- [`PRD.md`](./PRD.md) — Product requirements, A1 traceability, QA proof matrix, timeline
- [`AGENTS.md`](./AGENTS.md) — Mandatory coding & architecture guardrails
- [`TASKS.md`](./TASKS.md) — Shared sprint progress tracker
- [`docs/specs/TECH_STACK.md`](./docs/specs/TECH_STACK.md) — Locked versions & dependency policy
- [`docs/specs/ARCHITECTURE.md`](./docs/specs/ARCHITECTURE.md) — Directory map, 3-layer rules, plugin & offline design
- [`docs/specs/DATABASE.md`](./docs/specs/DATABASE.md) — PostgreSQL/Prisma schema cheatsheet & seed data
- [`docs/specs/API_CONTRACTS.md`](./docs/specs/API_CONTRACTS.md) — `/api/v1/*` routes, payloads, RBAC & AuditLog triggers
- [`docs/specs/DESIGN.md`](./docs/specs/DESIGN.md) — Warm Classroom Storybook palette, Calm Mode CSS, accessibility rules
