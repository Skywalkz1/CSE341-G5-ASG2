# AGENTS.md — Bijak PPDK Execution Contract

> Mandatory instructions for all Group 5 teammates and AI coding agents (Antigravity, Claude Code, GitHub Copilot, Cursor).

## 1. Single Source of Truth (Read Before Editing)
- **Product, Slices & QA Proofs:** `PRD.md`
- **Locked Versions & Dependencies:** `docs/specs/TECH_STACK.md`
- **Folder Layout & Layer Rules:** `docs/specs/ARCHITECTURE.md`
- **Database Schema & Enums:** `docs/specs/DATABASE.md`
- **REST Routes & Payloads:** `docs/specs/API_CONTRACTS.md`
- **Visual Tokens & Calm Mode:** `docs/specs/DESIGN.md`
- **Sprint Progress:** `TASKS.md`

## 2. Hard Architectural Boundaries (Never Violate)
1. **Strict 3-Layer Unidirectional Flow:** `frontend/` → HTTP `/api/v1` → `backend/` → `database/repository/` → `database/models/`.
2. **Frontend Package Isolation:**
   - `frontend/src/ui_components/` must NEVER import from `activities/` or `pages/`.
   - `frontend/src/activities/` must NEVER import from `pages/` or from sibling activity folders.
3. **Repository-Only Database Access:** ONLY files inside `database/repository/` may import `prismaClient` or execute queries. Never call Prisma directly from `backend/api/`, `services/`, `reports/`, `authentication/`, or `offline_sync/`.
4. **Immutable Audit Logs:** `auditLogRepository.ts` may ONLY create and read rows. Never add update or delete methods for `audit_logs`.
5. **Zero-Core-Change Plugin Rule:** Every learning exercise MUST implement `ActivityPlugin` (`launch()`, `evaluate()`) inside `frontend/src/activities/<slug>/` and register via `frontend/src/activities/registry.ts`. Never add `if (activitySlug === ...)` branches inside `ActivityRunnerPage.tsx`, `progressService.ts`, or `offlineSyncService.ts`.

## 3. Domain, Accessibility & Sensory Safety Rules
6. **Warm Classroom Storybook Tokens Only:** Use CSS variables from `docs/specs/DESIGN.md` (`frontend/src/styles/theme.css`). No arbitrary hex colours, no neon glare, no heavy UI component libraries (MUI/Ant/Chakra).
7. **Calm Mode Must Be Instant:** Every animation, shadow, and automatic celebration chime MUST respect `html[data-calm-mode="true"]` (`0ms` motion, muted palette, silent celebration chimes; user-initiated "Hear It Again" stays active).
8. **Touch Targets:** Every interactive control in Child UI MUST be `>= 48×48px` (prefer `>= 64px` buttons, `>= 88px` answer cards) with `>= 16px` spacing.
9. **Non-Punitive Child Copy:** NEVER display the word `"Wrong"`, harsh red `X` icons, `--color-danger`, or buzzer sounds in Child UI. Always use gentle encouragement (`GentleFeedbackBanner`) and optional visual hints.
10. **No Raw Emoji:** Use flat custom SVGs in `frontend/public/illustrations/` for child activities and `lucide-react` icons for UI chrome.
11. **Performance (`<100ms`):** Evaluate child taps synchronously on the client using preloaded audio (`AudioEngine.ts`) and measure latency via `latencyProbe.ts`. Never block answer feedback on a network call.

## 4. Security, Schema & Offline Integrity
12. **Never Rename Schema Identifiers:** Match exact PostgreSQL `snake_case` columns, Prisma `camelCase` fields, and exact enum strings from `docs/specs/DATABASE.md`.
13. **Server-Side RBAC Always:** Every protected route under `/api/v1/*` MUST enforce `requireAuth()` + `requireRole(...)` (and ownership checks for `CHILD`). Log `403` denials to `audit_logs` (`ACCESS_DENIED`).
14. **Never Expose Secrets or `passwordHash`:** Keep `JWT_SECRET` and `DATABASE_URL` in `backend/.env` only; never commit `.env`; never return `passwordHash` in any API response.
15. **Idempotent Offline Sync:** Every progress submission MUST carry a client-generated UUIDv4 `clientRecordId`. Replaying the same payload MUST NOT create duplicate `progress_records` or double-award points.

## 5. Git, Testing & PR Hygiene
16. **Branches & Commits:** Branch from `develop` using `feat/<name>-<topic>` or `fix/<name>-<topic>`. Use Conventional Commits (e.g., `feat(activities): add colour-shape-sorting plugin`).
17. **Required Checks Before PR:** Run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` from repo root. Update `TASKS.md` when completing a task.
18. **Every Dashboard List View Needs:** Explicit loading, empty, and error states.
