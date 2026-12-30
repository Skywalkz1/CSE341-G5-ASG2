# Tech Stack & Locked Versions — Bijak PPDK

> **Purpose:** Single source of truth for frameworks, libraries, runtimes, and dependency rules so all 5 Group 5 teammates and AI coding agents stay aligned and never introduce deprecated APIs or unapproved packages.

---

## 1. Core Stack (3-Tier Physical View Alignment)

| Layer | Technology | Locked Version | Role in Bijak PPDK |
|---|---|---|---|
| **Runtime** | Node.js | `22 LTS` (`>=22.0.0`) | Unified JS/TS runtime for build tooling and Backend Services |
| **Language** | TypeScript | `5.7.x` (`strict: true`) | Shared types across `shared/`, `frontend/`, `backend/`, `database/` |
| **Frontend Framework** | React + Vite | React `19.0.x`, Vite `6.2.x` | Tablet/laptop SPA matching A1 Client Tier |
| **Routing** | React Router | `7.x` | Role-guarded routes (`/child/*`, `/teacher/*`, `/admin/*`) |
| **Styling** | Tailwind CSS + CSS Variables | Tailwind `4.0.x` | Warm Classroom Storybook design system & Calm Mode tokens ([DESIGN.md](./DESIGN.md)) |
| **PWA / Offline Cache** | `vite-plugin-pwa` (Workbox) | `0.21.x` | Caches app shell, SVG assets, and preloaded audio for offline resilience |
| **Offline Queue Storage** | `idb` (thin IndexedDB wrapper) | `8.0.x` | Durable browser storage for `OfflineSyncService` (`saveLocally()` / `synchronise()`) |
| **Icons** | `lucide-react` | `0.475.x` | UI chrome icons (Teacher/Admin dashboard & utility controls; custom flat SVGs for child activity art) |
| **Audio & TTS** | Web Audio API + Web Speech API | Browser Native | `<100ms` preloaded sound playback (`AudioContext`) + configurable TTS (`window.speechSynthesis`) |
| **Backend Framework** | Express | `4.21.x` | REST API under `/api/v1/*` cleanly organized into A1 Backend Services packages |
| **Validation** | Zod | `3.24.x` | Shared runtime payload validation in `shared/` and `backend/api/` |
| **Auth & Security** | `jsonwebtoken`, `bcryptjs`, `helmet`, `cors` | Latest stable (`jwt 9.x`, `bcryptjs 3.x`) | JWT auth, password hashing, RBAC enforcement, secure HTTP headers |
| **Report Export** | `pdfkit` + native CSV writer | `pdfkit 0.16.x` | Server-side PDF progress reports and RFC-4180 CSV exports in `backend/reports/` |
| **Database Engine** | PostgreSQL | `16` (Alpine via Docker) | Relational DBMS connected over TCP/IP SQL (matches A1 Physical View) |
| **ORM & Migrations** | Prisma (`prisma`, `@prisma/client`) | `6.19.x` (with `@prisma/adapter-pg`, no native query engine) | Models, SQL migrations, seed script, wrapped strictly behind `database/repository/` |
| **Unit & Integration Tests** | Vitest + Supertest + React Testing Library | Vitest `3.0.x`, Supertest `7.x` | Plugin contract tests, RBAC `401/403` matrix, offline idempotency, `<100ms` logic checks |
| **E2E & Accessibility Tests** | Playwright + `@axe-core/playwright` | Playwright `1.50.x` | Live offline-sync E2E, WCAG AA contrast, `>=48px` touch targets, latency proof |
| **Code Quality** | ESLint (flat config) + Prettier | ESLint `9.x`, Prettier `3.x` | Enforced in CI and pre-PR checks |
| **Dev & Test Helpers** | `tsx`, `concurrently`, `pg` | `tsx 4.x`, `concurrently 9.x`, `pg 8.x` | Run TypeScript directly, start API + web together, prepare the test database |
| **Local Orchestration** | Docker Compose | Compose v2 | One-command PostgreSQL 16 + optional full-stack local grading |

---

## 2. Hosting & Deployment Options

| Environment | Frontend | Backend API | PostgreSQL 16 |
|---|---|---|---|
| **Local Grading (Guaranteed)** | Vite dev/preview (`:5173`) or served static bundle | Express server (`:4000`) | Docker Compose `postgres:16-alpine` (`:5432`) |
| **Hosted Demo (Optional)** | Vercel (static PWA build) | Render (Web Service) | Neon or Supabase (free-tier PostgreSQL) |

> **Rule:** Local `docker compose up` + `npm run dev` MUST always work cleanly without internet access (once dependencies are installed) so the Offline Resilience demo and grading run reliably.

---

## 3. Strict Dependency Rules

1. **No Heavy UI Component Libraries:** Do **NOT** install Material UI, Ant Design, Chakra UI, Mantine, or shadcn/Radix bloat. Build lightweight, accessible components directly in `frontend/ui_components/` using [DESIGN.md](./DESIGN.md) tokens so `>=56px` child touch targets and Calm Mode are 100% controlled.
2. **Native Browser APIs First:** Use native **Web Audio API** for `<100ms` sound cues and native **Web Speech API** for TTS. Do not add external TTS cloud APIs or paid audio SDKs.
3. **Zero Unapproved Packages:** Any teammate or AI agent wanting to add a new `npm` package must check that no existing dependency or native API solves it first, and update this file in the same PR.
4. **No Direct Prisma Imports Outside `database/repository/`:** `@prisma/client` query calls are restricted exclusively to `database/repository/`. Backend services call repository functions only.
5. **No Secrets in Frontend:** `VITE_*` environment variables may contain only public config (e.g., `VITE_API_BASE_URL`). `JWT_SECRET` and `DATABASE_URL` live strictly in `backend/.env` (git-ignored; documented in `.env.example`).
6. **Strict TypeScript Everywhere:** No `any`, no `@ts-ignore`, no untyped API responses. Share request/response DTOs and enums through `shared/`.
