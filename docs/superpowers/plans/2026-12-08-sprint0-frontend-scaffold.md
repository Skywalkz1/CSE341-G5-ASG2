# Sprint 0 Frontend-First Scaffold & Contract Lock Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish the minimal Sprint 0 npm-workspace monorepo (`shared/` + `frontend/`), lock all shared enums/DTOs/Zod schemas, lock the Warm Classroom Storybook `theme.css` + self-hosted offline WOFF2 fonts, lock the `ActivityPlugin` interface + empty registry, and pass all root quality gates (`lint`, `typecheck`, `test`, `test:e2e`, `build`).

**Architecture:** Strict 3-layer unidirectional frontend foundation inside npm workspaces (`@bijak-ppdk/shared` consumed by `@bijak-ppdk/frontend`). Types in `shared/src/types.ts` are derived from `shared/src/schemas.ts` (`z.infer`) so compile-time DTOs and runtime Zod validators cannot drift; ESLint flat config enforces `AGENTS.md` #2 import boundaries statically.

**Tech Stack:** Node 24.12 (satisfies `>=22.0.0`), TypeScript `5.7.x` (`strict: true`), React `19.0.x`, Vite `6.2.x`, React Router `7.x`, Tailwind CSS `4.0.x` (`@tailwindcss/vite`), `lucide-react 0.475.x`, Zod `3.24.x`, Vitest `3.0.x` + React Testing Library + `jsdom`, Playwright `1.50.x` + `@axe-core/playwright`, ESLint `9.x`, Prettier `3.x`.

**Spec:** [AGENTS.md](../../../AGENTS.md), [TASKS.md](../../../TASKS.md), [TECH_STACK.md](../../specs/TECH_STACK.md), [ARCHITECTURE.md](../../specs/ARCHITECTURE.md), [DATABASE.md](../../specs/DATABASE.md), [API_CONTRACTS.md](../../specs/API_CONTRACTS.md), [DESIGN.md](../../specs/DESIGN.md).

## Global Constraints

- Exact schema/enum identifiers only (`DATABASE.md` §1–§2): `Role`, `ActivityType`, `DifficultyLevel`, `CompletionStatus`, `RewardType`, `AuditAction`; never expose `passwordHash` in any DTO or response (`AGENTS.md` #12, #14).
- Strict TypeScript everywhere (`strict: true`, zero `any`, zero `@ts-ignore`) (`TECH_STACK.md` §3.6).
- Frontend package isolation (`AGENTS.md` #2): `frontend/src/ui_components/` must NEVER import from `activities/` or `pages/`; `frontend/src/activities/` must NEVER import from `pages/` or sibling plugin folders.
- Warm Classroom Storybook tokens only (`AGENTS.md` #6, `DESIGN.md` §2–§3): verbatim CSS variables, `html[data-calm-mode="true"]` overrides (`0ms` motion, muted palette, zero shadows), self-hosted `/fonts/*.woff2` only (zero Google Fonts CDN links), no arbitrary hex values, no raw emoji.
- Zero unapproved dependencies (`TECH_STACK.md` §3.1, §3.3): NO MUI/Ant/Chakra/Radix/shadcn, NO Axios/MSW/MirageJS/Redux, and defer `vite-plugin-pwa`/`idb` until Slice 5.
- Branching & gates (`AGENTS.md` #16–#17): work stays on `feat/sprint0-frontend-scaffold` with Conventional Commits; final gate runs `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`, and `npm run build`.
- Windows PowerShell 5.1 shell: avoid `&&`/`||` chaining in scripts and commands.

## Review Focus

1. **Invalid enum / out-of-range numeric / non-v4 UUID payloads in `shared/src/schemas.ts`** — `speechRate` outside `0.6–1.2`, `score`/`accuracyPct` outside `0–100`, non-UUIDv4 `clientRecordId`, empty `records: []` in offline sync, or `TeacherNote.content > 2000` chars must be rejected by Zod. *(Pinned in Task 2: `shared/src/schemas.test.ts`)*
2. **Accidental `passwordHash` leakage on `userDtoSchema`** — parsing a raw DB user object containing `passwordHash` must strip `passwordHash` so it never appears on serialized DTOs. *(Pinned in Task 2: `shared/src/schemas.test.ts`)*
3. **Corrupt font downloads or external font CDN links** — every file in `frontend/public/fonts/*.woff2` must begin with the `wOF2` binary signature (`0x77 0x4F 0x46 0x32`), `theme.css`/`index.html` must contain zero external `https://` font links, and the browser must serve all 3 font files with HTTP `200`. *(Pinned in Task 3 & Task 5)*
4. **Upward frontend layer imports sneaking past review** — `frontend/src/ui_components/*` importing `../pages/*` or `../activities/*`, and `frontend/src/activities/*` importing `../pages/*`, must fail `eslint`. *(Pinned in Task 4)*
5. **Tailwind v4 cascade breaking Calm Mode overrides** — toggling `document.documentElement.dataset.calmMode = 'true'` in a live browser must change computed `html` background from `#FAF7F0` (`rgb(250, 247, 240)`) to `#F3F4F2` (`rgb(243, 244, 242)`) and set computed `transition-duration` to `0s`. *(Pinned in Task 5: `tests/e2e/smoke.spec.ts`)*

---

## File Structure

| Path | Responsibility |
|---|---|
| `package.json` | Root npm workspaces (`shared`, `frontend`) and unified scripts (`lint`, `typecheck`, `test`, `test:e2e`, `build`, `format:check`). |
| `tsconfig.base.json` | Shared strict TypeScript `5.7.x` compiler base (`strict`, `noUncheckedIndexedAccess`, `noEmit`). |
| `eslint.config.js` | ESLint `9.x` flat config (TypeScript + React Hooks + Prettier compat + `no-restricted-imports` enforcing `AGENTS.md` #2). |
| `.prettierrc` / `.prettierignore` | Prettier `3.x` formatting defaults and ignore list. |
| `playwright.config.ts` | Playwright `1.50.x` config pointing at `tests/e2e/` and launching Vite dev server on `http://localhost:5173`. |
| `shared/package.json` & `shared/tsconfig.json` | Workspace package `@bijak-ppdk/shared` exposing ESM TypeScript/compiled types + Zod schemas. |
| `shared/src/enums.ts` | Canonical `as const` arrays + union types for all 6 `DATABASE.md` §1 enums. |
| `shared/src/schemas.ts` | Canonical Zod `3.24.x` schemas matching `API_CONTRACTS.md` §1–§7. |
| `shared/src/types.ts` | `z.infer` DTO type exports re-exporting all request/response contracts (zero manual duplication). |
| `shared/src/index.ts` | Barrel exporting `enums`, `schemas`, and `types`. |
| `shared/src/schemas.test.ts` | Vitest contract tests covering valid payloads, boundary failures, and `passwordHash` stripping. |
| `frontend/package.json` & `frontend/tsconfig.json` | Workspace package `@bijak-ppdk/frontend` with locked React/Vite/Tailwind/Vitest/RTL deps. |
| `frontend/vite.config.ts` & `frontend/vitest.config.ts` | Vite `6.2.x` + `@tailwindcss/vite` + Vitest `jsdom` test setup. |
| `frontend/index.html` | Accessible HTML5 shell (`lang="en"`, title `"Bijak PPDK"`, zero external font links). |
| `frontend/public/fonts/*.woff2` | Self-hosted `Lexend-Variable.woff2`, `Nunito-Variable.woff2`, `Inter-Variable.woff2`. |
| `frontend/src/styles/theme.css` | Verbatim Warm Classroom Storybook tokens, `@font-face`, `@layer base`, reduced-motion, and `html[data-calm-mode="true"]` overrides from `DESIGN.md` §2–§3. |
| `frontend/src/main.tsx` & `frontend/src/App.tsx` | Minimal router shell rendering skip link + `<main id="main-content">` on Warm Classroom Storybook canvas. |
| `frontend/src/App.test.tsx` | RTL smoke test verifying landmark markup, skip link, and `@bijak-ppdk/shared` resolution. |
| `frontend/src/activities/types.ts` | Locked `ActivityAttemptResult`, `ActivityPluginProps`, `ActivityPlugin` interfaces (`ARCHITECTURE.md` §3.1). |
| `frontend/src/activities/registry.ts` | Empty typed `activityRegistry` + `getActivityPlugin(slug)` helper (zero-core-change hook). |
| `frontend/src/activities/registry.test.ts` | Vitest tests pinning empty initial registry and `ActivityPlugin` contract compatibility. |
| `tests/e2e/smoke.spec.ts` | Playwright E2E verifying rendered canvas tokens, Calm Mode DOM toggle, self-hosted fonts HTTP 200, and zero external requests. |
| `TASKS.md` | Tick completed frontend/shared Sprint 0 items only. |

---

### Task 1: Root npm Workspaces, Strict TypeScript, ESLint Boundary Rules & Playwright Config

**Files:**
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `eslint.config.js`
- Create: `.prettierrc`
- Create: `.prettierignore`
- Create: `playwright.config.ts`
- Create: `shared/package.json`
- Create: `frontend/package.json`

**Interfaces:**
- Consumes: Locked versions from `docs/specs/TECH_STACK.md` §1 and import boundaries from `AGENTS.md` #2.
- Produces:
  - Root scripts: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`, `npm run build`, `npm run format:check`.
  - Workspace packages `@bijak-ppdk/shared` and `@bijak-ppdk/frontend` linked via npm workspaces.
  - ESLint rules blocking `@typescript-eslint/no-explicit-any` (`error`) and upward imports in `frontend/src/ui_components/**` and `frontend/src/activities/**`.

- [ ] **Step 1: Create root `package.json` and workspace manifests (`shared/package.json`, `frontend/package.json`)**
  - Root `package.json`: `"private": true`, `"type": "module"`, `"engines": { "node": ">=22.0.0" }`, `"workspaces": ["shared", "frontend"]` (shortcut: `backend` and `database` added to `workspaces` when Slice 1 starts so no empty dummy manifests exist).
  - Root scripts using `--workspaces --if-present`:
    - `"lint": "eslint ."`
    - `"typecheck": "npm run typecheck --workspaces --if-present"`
    - `"test": "npm run test --workspaces --if-present"`
    - `"test:e2e": "playwright test"`
    - `"build": "npm run build --workspace shared && npm run build --workspace frontend"` (note: runs inside Node/npm scripts cross-platform; build `shared` before `frontend`).
    - `"format:check": "prettier --check ."`
  - Root `devDependencies` (locked to `TECH_STACK.md`): `typescript` `~5.7.3`, `eslint` `^9.20.0`, `@eslint/js` `^9.20.0`, `typescript-eslint` `^8.24.0`, `eslint-plugin-react-hooks` `^5.1.0`, `eslint-config-prettier` `^10.0.1`, `prettier` `^3.5.0`, `vitest` `~3.0.7`, `@playwright/test` `~1.50.1`, `@axe-core/playwright` `^4.10.2`, `globals` `^15.14.0`.
  - `shared/package.json`: `"name": "@bijak-ppdk/shared"`, `"type": "module"`, `"main": "./dist/index.js"`, `"types": "./dist/index.d.ts"`, `"exports": { ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" } }`, `"dependencies": { "zod": "~3.24.2" }`, scripts: `build` (`tsc -p tsconfig.json`), `typecheck` (`tsc -p tsconfig.json --noEmit`), `test` (`vitest run`).
  - `frontend/package.json`: `"name": "@bijak-ppdk/frontend"`, `"type": "module"`, `"dependencies": { "@bijak-ppdk/shared": "*", "react": "~19.0.0", "react-dom": "~19.0.0", "react-router": "^7.2.0", "lucide-react": "~0.475.0" }`, `"devDependencies": { "@tailwindcss/vite": "~4.0.9", "@testing-library/jest-dom": "^6.6.3", "@testing-library/react": "^16.2.0", "@types/react": "~19.0.10", "@types/react-dom": "~19.0.4", "@vitejs/plugin-react": "^4.3.4", "jsdom": "^26.0.0", "tailwindcss": "~4.0.9", "vite": "~6.2.0" }`, scripts: `dev` (`vite`), `build` (`vite build`), `preview` (`vite preview`), `typecheck` (`tsc -p tsconfig.json --noEmit`), `test` (`vitest run`).

- [ ] **Step 2: Create `tsconfig.base.json`, `.prettierrc`, `.prettierignore`, `eslint.config.js`, and `playwright.config.ts`**
  - `tsconfig.base.json`: `target: "ES2022"`, `module: "ESNext"`, `moduleResolution: "Bundler"`, `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: false`, `isolatedModules: true`, `skipLibCheck: true`, `forceConsistentCasingInFileNames: true`.
  - `eslint.config.js` (ESLint 9 flat config):
    - Ignores: `**/dist/**`, `**/node_modules/**`, `playwright-report/**`, `test-results/**`, `graphify-out/**`, `Skills/**`.
    - Extends `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-config-prettier`.
    - Sets `globals.node` for root/config files (`*.config.{js,ts}`, `shared/**`, `tests/**`) and `globals.browser` for `frontend/src/**`.
    - Enables `@typescript-eslint/no-explicit-any: "error"` and `react-hooks` recommended rules on `frontend/src/**/*.{ts,tsx}`.
    - Boundary rule 1 (`files: ["frontend/src/ui_components/**/*.{ts,tsx}"]`): `no-restricted-imports` pattern groups `["**/pages", "**/pages/**", "**/activities", "**/activities/**"]` with message `"AGENTS.md #2: ui_components/ must never import from pages/ or activities/."`
    - Boundary rule 2 (`files: ["frontend/src/activities/**/*.{ts,tsx}"]`): `no-restricted-imports` pattern groups `["**/pages", "**/pages/**"]` with message `"AGENTS.md #2: activities/ must never import from pages/."`
  - `playwright.config.ts`: `testDir: "./tests/e2e"`, `use: { baseURL: "http://localhost:5173" }`, `webServer: { command: "npm --workspace frontend run dev -- --port 5173", url: "http://localhost:5173", reuseExistingServer: !process.env.CI }`, single `chromium` project for fast local/CI execution.

- [ ] **Step 3: Install dependencies and verify toolchain runs cleanly**
  - Run: `npm install`
  - Expected: `package-lock.json` generated, exit code `0`, `@bijak-ppdk/shared` linked inside `node_modules/`.
  - Run: `npx prettier --check package.json tsconfig.base.json eslint.config.js playwright.config.ts shared/package.json frontend/package.json`
  - Expected: exit code `0` (`All matched files use Prettier code style!`).

- [ ] **Step 4: Commit**
  ```powershell
  git add package.json package-lock.json tsconfig.base.json eslint.config.js .prettierrc .prettierignore playwright.config.ts shared/package.json frontend/package.json
  git commit -m "chore(scaffold): initialize npm workspaces, strict ts, eslint boundaries, and playwright"
  ```

---

### Task 2: `shared/` Contract Lock (`enums.ts`, `schemas.ts`, `types.ts`) + Unit Tests

**Files:**
- Create: `shared/tsconfig.json`
- Create: `shared/src/enums.ts`
- Create: `shared/src/schemas.ts`
- Create: `shared/src/types.ts`
- Create: `shared/src/index.ts`
- Test: `shared/src/schemas.test.ts`

**Interfaces:**
- Consumes: `zod` (`~3.24.2`), `tsconfig.base.json`.
- Produces (exported from `@bijak-ppdk/shared`):
  - Enums (`as const` tuple + type): `ROLES`/`Role`, `ACTIVITY_TYPES`/`ActivityType`, `DIFFICULTY_LEVELS`/`DifficultyLevel`, `COMPLETION_STATUSES`/`CompletionStatus`, `REWARD_TYPES`/`RewardType`, `AUDIT_ACTIONS`/`AuditAction`, `REPORT_EXPORT_FORMATS`/`ReportExportFormat`.
  - Zod schemas: `apiErrorEnvelopeSchema`, `userDtoSchema`, `loginRequestSchema`, `loginResponseSchema`, `authMeResponseSchema`, `learningPreferencesSchema`, `patchPreferencesRequestSchema`, `learningActivitySchema`, `scheduleAssignmentSchema`, `childScheduleResponseSchema`, `rewardItemSchema`, `rewardAwardSchema`, `childRewardsResponseSchema`, `submitProgressRequestSchema`, `submitProgressResponseSchema`, `offlineSyncRequestSchema`, `offlineSyncResponseSchema`, `teacherStudentSummarySchema`, `teacherAnalyticsResponseSchema`, `createAssignmentRequestSchema`, `reorderScheduleRequestSchema`, `teacherNoteSchema`, `createTeacherNoteRequestSchema`, `grantRewardRequestSchema`, `createUserRequestSchema`, `updateUserRoleRequestSchema`, `auditLogEntrySchema`, `auditLogsResponseSchema`, `healthCheckResponseSchema`.
  - DTO types (`shared/src/types.ts`): `z.infer` type aliases matching every schema (`UserDTO`, `LearningPreferencesDTO`, `LearningActivityDTO`, `ChildScheduleResponse`, `SubmitProgressRequest`, `OfflineSyncRequest`, etc.).

- [ ] **Step 1: Create `shared/tsconfig.json` and write failing `shared/src/schemas.test.ts`**
  - `shared/tsconfig.json`: extends `../tsconfig.base.json`, `rootDir: "src"`, `outDir: "dist"`, `declaration: true`, `noEmit: false`, `include: ["src"]`, `exclude: ["src/**/*.test.ts"]`.
  - Write `shared/src/schemas.test.ts` asserting:
    1. Exact enum value lists match `DATABASE.md` §1 (`ROLES`, `ACTIVITY_TYPES`, `DIFFICULTY_LEVELS`, `COMPLETION_STATUSES`, `REWARD_TYPES`, `AUDIT_ACTIONS`).
    2. `patchPreferencesRequestSchema` accepts `{ audioInstructions: true, textToSpeech: true, calmMode: true, speechRate: 0.9 }` and rejects `speechRate: 0.59` and `speechRate: 1.21`.
    3. `submitProgressRequestSchema` accepts a valid UUIDv4 `clientRecordId` (`550e8400-e29b-41d4-a716-446655440000`), `score: 100`, `accuracyPct: 85.5`, `durationMs: 42000`, `feedbackLatencyP95Ms: 18.4`, and rejects non-UUIDv4 (`not-a-uuid`, UUIDv1 `6ba7b810-9dad-11d1-80b4-00c04fd430c8`), `score: 101`, `score: -1`, `accuracyPct: 100.1`, and `attemptsCount: 0`.
    4. `offlineSyncRequestSchema` accepts `{ records: [validRecord] }` and rejects `{ records: [] }`.
    5. `createTeacherNoteRequestSchema` accepts `"Responded well to Calm Mode"` and rejects empty string `""` and `"a".repeat(2001)`.
    6. `userDtoSchema` strips `passwordHash` when parsing `{ id: uuid, username: "adam_student", fullName: "Adam", role: "CHILD", studentProfileId: uuid, passwordHash: "secret" }` (`"passwordHash" in parsed === false`).
    7. `childScheduleResponseSchema` parses the exact JSON example from `API_CONTRACTS.md` §3.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npm --workspace shared run test`
  - Expected: FAIL (`Cannot find module './index.js'` or `./schemas.js`).

- [ ] **Step 3: Implement `shared/src/enums.ts`, `shared/src/schemas.ts`, `shared/src/types.ts`, and `shared/src/index.ts`**
  - `shared/src/enums.ts`: export readonly tuples and derived union types matching `DATABASE.md` §1 verbatim.
  - `shared/src/schemas.ts`: implement all request/response Zod schemas matching `API_CONTRACTS.md` §1–§7. Enforce UUIDv4 regex on `clientRecordId` (`/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i`), `speechRate` `z.number().min(0.6).max(1.2)`, `score` `z.number().int().min(0).max(100)`, `accuracyPct` `z.number().min(0).max(100)`, `attemptsCount` `z.number().int().min(1)`, `durationMs` `z.number().int().min(0)`, `records` `z.array(submitProgressRequestSchema).min(1)`, `TeacherNote.content` `z.string().trim().min(1).max(2000)`. Use default `.strip()` on `userDtoSchema` (explicitly omitting `passwordHash`).
  - `shared/src/types.ts`: export `z.infer` types for every schema so DTO types and validators share one definition.
  - `shared/src/index.ts`: re-export `*` from `./enums.js`, `./schemas.js`, `./types.js`.

- [ ] **Step 4: Run tests, typecheck, and build `shared`**
  - Run: `npm --workspace shared run test`
  - Expected: PASS (all contract tests green).
  - Run: `npm --workspace shared run typecheck`
  - Expected: exit code `0`.
  - Run: `npm --workspace shared run build`
  - Expected: exit code `0`, `shared/dist/index.js` and `shared/dist/index.d.ts` created.

- [ ] **Step 5: Commit**
  ```powershell
  git add shared/
  git commit -m "feat(shared): lock canonical enums, DTO types, and Zod schemas"
  ```

---

### Task 3: `frontend/` Scaffold, Tailwind v4, Verbatim `theme.css` & Self-Hosted Offline WOFF2 Fonts

**Files:**
- Create: `frontend/tsconfig.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/vitest.config.ts`
- Create: `frontend/index.html`
- Create: `frontend/public/fonts/Lexend-Variable.woff2`
- Create: `frontend/public/fonts/Nunito-Variable.woff2`
- Create: `frontend/public/fonts/Inter-Variable.woff2`
- Create: `frontend/src/styles/theme.css`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Test: `frontend/src/App.test.tsx`

**Interfaces:**
- Consumes: `@bijak-ppdk/shared` (`Role`), `docs/specs/DESIGN.md` §2–§3 tokens verbatim.
- Produces:
  - Bootable Vite + React 19 + React Router 7 + Tailwind v4 app shell with semantic `<a href="#main-content" className="skip-link">Skip to main content</a>`, `<header>`, `<main id="main-content">`.
  - Locked `frontend/src/styles/theme.css` + verified self-hosted WOFF2 fonts in `frontend/public/fonts/`.

- [ ] **Step 1: Download the 3 self-hosted WOFF2 variable fonts into `frontend/public/fonts/` and verify binary magic bytes**
  - Create `frontend/public/fonts/` and download the official latin variable WOFF2 files (zero npm package bloat, zero CDN runtime links):
    - `Lexend-Variable.woff2` ← `https://cdn.jsdelivr.net/npm/@fontsource-variable/lexend/files/lexend-latin-wght-normal.woff2`
    - `Nunito-Variable.woff2` ← `https://cdn.jsdelivr.net/npm/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2`
    - `Inter-Variable.woff2` ← `https://cdn.jsdelivr.net/npm/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2`
  - Verify each file begins with the 4-byte ASCII header `wOF2` (`0x77 0x4F 0x46 0x32`) and size `> 10 KB`:
    ```powershell
    Get-ChildItem frontend/public/fonts/*.woff2 | ForEach-Object {
      $b = [System.IO.File]::ReadAllBytes($_.FullName)[0..3]
      $sig = [System.Text.Encoding]::ASCII.GetString($b)
      if ($sig -ne "wOF2" -or $_.Length -lt 10000) { throw "Invalid WOFF2: $($_.Name) ($sig, $($_.Length)B)" }
      "$($_.Name): $sig ($($_.Length) bytes)"
    }
    ```
  - Expected: All 3 fonts print `wOF2` with valid byte sizes.

- [ ] **Step 2: Create `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/vitest.config.ts`, `frontend/index.html`, and `frontend/src/styles/theme.css`**
  - `frontend/tsconfig.json`: extends `../tsconfig.base.json`, `jsx: "react-jsx"`, `lib: ["ES2022", "DOM", "DOM.Iterable"]`, `types: ["vite/client"]`, `noEmit: true`, `include: ["src"]`.
  - `frontend/vite.config.ts`: plugins `[react(), tailwindcss()]` (`@vitejs/plugin-react` + `@tailwindcss/vite`).
  - `frontend/vitest.config.ts`: `test: { environment: "jsdom", globals: false }`.
  - `frontend/index.html`: `<html lang="en">`, `<meta charset="UTF-8" />`, `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`, `<title>Bijak PPDK</title>`, `<div id="root"></div>`, `<script type="module" src="/src/main.tsx"></script>` (zero `<link>` to Google Fonts).
  - `frontend/src/styles/theme.css`: copy verbatim from `docs/specs/DESIGN.md` §2 (`@import "tailwindcss"`, `@font-face` blocks, `@theme` tokens, `@layer base`, `.child-interactive`, `.tabular-nums`) and §3 (`@media (prefers-reduced-motion: reduce)`, `html[data-calm-mode="true"]` overrides), plus `.skip-link` styles (visually offscreen until `:focus-visible`, `z-index: var(--z-skip-link)`).

- [ ] **Step 3: Write failing `frontend/src/App.test.tsx`**
  - Assert:
    1. Rendering `<App />` inside `MemoryRouter` displays heading `"Bijak PPDK"`, `<main id="main-content">`, and skip link `a[href="#main-content"]`.
    2. `theme.css` contains `html[data-calm-mode="true"]` and `--color-canvas: #FAF7F0`, and contains NO `https://` URLs.
    3. Importing `ROLES` from `@bijak-ppdk/shared` resolves cleanly in Vitest (`expect(ROLES).toContain('CHILD')`).

- [ ] **Step 4: Run test to verify it fails**
  - Run: `npm --workspace frontend run test`
  - Expected: FAIL (`Cannot find module './App'`).

- [ ] **Step 5: Implement `frontend/src/main.tsx` and minimal `frontend/src/App.tsx`**
  - `frontend/src/main.tsx`: imports `./styles/theme.css`, mounts `<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>`.
  - `frontend/src/App.tsx`: minimal shell exporting `App` with `<a href="#main-content" className="skip-link">Skip to main content</a>`, `<header>`, `<nav aria-label="Primary">`, and `<main id="main-content">` rendering `"Bijak PPDK"` using Warm Classroom Storybook tokens only (no arbitrary hex, no raw emoji, no Slice 2 UI components).

- [ ] **Step 6: Run tests, typecheck, and build `frontend`**
  - Run: `npm --workspace frontend run test`
  - Expected: PASS.
  - Run: `npm --workspace frontend run typecheck`
  - Expected: exit code `0`.
  - Run: `npm --workspace frontend run build`
  - Expected: exit code `0`, `frontend/dist/` created cleanly.

- [ ] **Step 7: Commit**
  ```powershell
  git add frontend/
  git commit -m "feat(frontend): scaffold react-vite-tailwind app, theme.css, and offline fonts"
  ```

---

### Task 4: Locked `ActivityPlugin` Contract, Empty Registry & ESLint Boundary Verification

**Files:**
- Create: `frontend/src/activities/types.ts`
- Create: `frontend/src/activities/registry.ts`
- Test: `frontend/src/activities/registry.test.ts`

**Interfaces:**
- Consumes: `ActivityType`, `DifficultyLevel`, `LearningPreferencesDTO` from `@bijak-ppdk/shared`, `React.FC` from `react`.
- Produces:
  - `ActivityEvaluateResult`, `ActivityAttemptResult`, `ActivityPluginProps`, `ActivityPlugin` in `frontend/src/activities/types.ts` (exact match to `docs/specs/ARCHITECTURE.md` §3.1).
  - `activityRegistry: Readonly<Record<string, ActivityPlugin>>`, `getActivityPlugin(slug: string): ActivityPlugin | undefined`, `listActivityPlugins(): readonly ActivityPlugin[]` in `frontend/src/activities/registry.ts`.

- [ ] **Step 1: Write failing `frontend/src/activities/registry.test.ts`**
  - Assert:
    1. `listActivityPlugins()` returns `[]` on the Sprint 0 empty registry.
    2. `getActivityPlugin('sound-matching')` returns `undefined`.
    3. A mock object implementing `ActivityPlugin` with `slug`, `activityType: 'SOUND_MATCHING'`, `title`, `description`, `defaultPoints: 10`, `preloadAssets: []`, `launch`, and `evaluate` typechecks cleanly and returns `{ correct: true }` from `evaluate`.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npm --workspace frontend run test`
  - Expected: FAIL (`Cannot find module './registry'`).

- [ ] **Step 3: Implement `frontend/src/activities/types.ts` and `frontend/src/activities/registry.ts`**
  - `frontend/src/activities/types.ts`: define exact `ActivityAttemptResult`, `ActivityPluginProps`, and `ActivityPlugin` interfaces from `docs/specs/ARCHITECTURE.md` §3.1 (`launch: React.FC<ActivityPluginProps>`, `evaluate(roundState: unknown, input: unknown)` returning `{ correct: boolean; hintMessage?: string; highlightOptionId?: string }`).
  - `frontend/src/activities/registry.ts`: declare empty `const registry: Record<string, ActivityPlugin> = {};` and export `activityRegistry`, `getActivityPlugin`, and `listActivityPlugins`.

- [ ] **Step 4: Run tests and verify ESLint boundary guardrails reject upward imports**
  - Run: `npm --workspace frontend run test`
  - Expected: PASS.
  - Verify `AGENTS.md` #2 ESLint rules reject forbidden imports (stdin check, creates zero files):
    ```powershell
    "import { x } from '../pages/Home';" | npx eslint --stdin --stdin-filename frontend/src/ui_components/Button.tsx
    "import { x } from '../activities/types';" | npx eslint --stdin --stdin-filename frontend/src/ui_components/Button.tsx
    "import { x } from '../../pages/Home';" | npx eslint --stdin --stdin-filename frontend/src/activities/sound-matching/index.ts
    ```
  - Expected: Each of the 3 commands exits non-zero reporting `no-restricted-imports` (`AGENTS.md #2`).

- [ ] **Step 5: Commit**
  ```powershell
  git add frontend/src/activities/
  git commit -m "feat(activities): lock ActivityPlugin contract and empty plugin registry"
  ```

---

### Task 5: Playwright Browser Smoke Proof, Full Quality Gate & `TASKS.md` Update

**Files:**
- Create: `tests/e2e/smoke.spec.ts`
- Modify: `TASKS.md:18-25`

**Interfaces:**
- Consumes: `playwright.config.ts`, running `frontend/` Vite server, `frontend/src/styles/theme.css`, `frontend/public/fonts/*.woff2`.
- Produces: Verified end-to-end Sprint 0 baseline and accurately updated Sprint 0 checkboxes in `TASKS.md`.

- [ ] **Step 1: Write `tests/e2e/smoke.spec.ts`**
  - Assertions:
    1. Track all network requests; assert zero requests leave `localhost` / `127.0.0.1` (no external CDN font calls).
    2. Navigate to `/`, assert `<main id="main-content">` is visible and page heading `"Bijak PPDK"` is present.
    3. Assert computed `html` `background-color` equals `rgb(250, 247, 240)` (`#FAF7F0`, Warm Classroom Storybook canvas).
    4. Set `document.documentElement.dataset.calmMode = 'true'`; assert computed `html` `background-color` immediately equals `rgb(243, 244, 242)` (`#F3F4F2`) and computed `transition-duration` equals `0s`.
    5. Fetch `/fonts/Lexend-Variable.woff2`, `/fonts/Nunito-Variable.woff2`, `/fonts/Inter-Variable.woff2` via `page.request.get(...)` and assert HTTP `200` and `content-length > 10000`.
    6. Run `@axe-core/playwright` (`AxeBuilder`) on `/` in both Standard Mode and Calm Mode and assert `violations` length is `0`.

- [ ] **Step 2: Ensure Playwright Chromium is installed and run `npm run test:e2e`**
  - Run: `npx playwright install chromium` (if not already cached locally)
  - Run: `npm run test:e2e`
  - Expected: PASS (all assertions in `tests/e2e/smoke.spec.ts` green).

- [ ] **Step 3: Update Sprint 0 checkboxes in `TASKS.md` (lines 18–25)**
  - Mark `[x]` on completed frontend/shared tasks:
    - `Populate shared/src/{enums.ts,types.ts,schemas.ts} matching DATABASE.md & API_CONTRACTS.md`
    - `Lock ActivityPlugin interface (frontend/src/activities/types.ts) and empty registry.ts`
    - `Lock Warm Classroom Storybook tokens + Calm Mode CSS in frontend/src/styles/theme.css`
  - Mark `[/]` on `Initialize npm workspaces ...` with note `(shared/ + frontend/ complete; backend/ + database/ deferred to backend sprint)`.
  - Leave `docker-compose.yml`, `schema.prisma`/seed, and `Merge Sprint 0 contract baseline into develop` as `[ ]`.

- [ ] **Step 4: Run the full required PR gate (`AGENTS.md` #17)**
  - Run: `npm run lint` → Expected: exit `0`
  - Run: `npm run typecheck` → Expected: exit `0`
  - Run: `npm run test` → Expected: exit `0`
  - Run: `npm run test:e2e` → Expected: exit `0`
  - Run: `npm run build` → Expected: exit `0`
  - Run: `npm run format:check` → Expected: exit `0`

- [ ] **Step 5: Commit**
  ```powershell
  git add tests/e2e/smoke.spec.ts TASKS.md
  git commit -m "test(e2e): add sprint 0 calm-mode/font smoke proof and update TASKS.md"
  ```

---

## Assumptions, Font Caveats & Open Decisions Before Execution

1. **Workspace list (`shared` + `frontend` only for now):** Root `package.json` registers `workspaces: ["shared", "frontend"]` instead of creating empty placeholder `backend/` and `database/` manifests. Teammates add `"backend"` and `"database"` to the array when Sprint 0 backend work begins. *(Confirm if you prefer empty placeholder manifests created now instead.)*
2. **Self-hosted WOFF2 font download:** Task 3 Step 1 fetches the 3 official variable `.woff2` fonts from jsDelivr (`@fontsource-variable/*`) and saves them directly in `frontend/public/fonts/` so zero extra packages enter `package.json`. That download step + `npm install` + `npx playwright install chromium` will require outbound network access during execution.
3. **Node version:** Local environment is `Node v24.12.0` / `npm 11.6.2` (satisfies `>=22.0.0` in `TECH_STACK.md`).
