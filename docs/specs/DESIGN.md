# Visual Rules & Design System — Bijak PPDK ("Warm Classroom Storybook")

> **Purpose:** Single source of truth for UI tokens, WCAG 2.1 AA contrast rules, Calm Mode overrides, offline typography, responsive breakpoints, shared component states, and the 5 `ActivityPlugin` UI contracts. Every file in `frontend/src/pages/`, `frontend/src/activities/`, and `frontend/src/ui_components/` MUST follow this spec—never invent hex codes, import heavy UI libraries (MUI/Ant/Chakra/shadcn), or use raw emoji.

---

## 1. Design Philosophy: Warm Classroom Storybook

Bijak PPDK serves **children with special needs (including autistic learners)** on tablets and classroom smartboards alongside **teachers and administrators** on laptops. Both workspaces share one calm visual language with clear functional boundaries:

1. **Low Sensory Glare & Predictable Affordances (Child Tablet Workspace — `/child/*`):**
   - Warm cream paper canvas (`#FAF7F0`) replaces harsh pure-white (`#FFFFFF`) screens that trigger visual fatigue.
   - Tactile Montessori-style rounded cards with crisp `>= 3:1` interactive borders and soft bottom depth clearly signal what is tappable.
   - Muted nature-inspired accents verified to **WCAG 2.1 AA** (zero neon colours, zero flashing gradients, zero cluttering sidebars, zero nested cards, zero one-sided accent stripes on rounded boxes).
   - **Non-Punitive Gentle Feedback:** Never show harsh red `X` icons, `--color-danger`, buzzing sounds, or the word `"Wrong"` in Child UI. Always encourage (`"Good try! Let's try once more."`) with optional hints and calm visual cues.
2. **Clinical Notebook Clarity (Teacher & Admin Workspace — `/teacher/*`, `/admin/*`):**
   - Uses the same warm-neutral paper canvas paired with calm deep-teal navigation, clean tabular data (`tabular-nums`), explicit loading/empty/error states, and a clear layout boundary so children cannot wander into staff controls.

---

## 2. Design Tokens (`frontend/src/styles/theme.css`)

```css
@import "tailwindcss";

/* Self-hosted offline WOFF2 fonts (precached by Workbox — NEVER link external CDN fonts) */
@font-face {
  font-family: "Lexend";
  src: url("/fonts/Lexend-Variable.woff2") format("woff2");
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Nunito";
  src: url("/fonts/Nunito-Variable.woff2") format("woff2");
  font-weight: 600 800;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Inter";
  src: url("/fonts/Inter-Variable.woff2") format("woff2");
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}

@theme {
  /* Typography */
  --font-child: "Lexend", "Nunito", system-ui, sans-serif;
  --font-display: "Nunito", "Lexend", system-ui, sans-serif;
  --font-dashboard: "Inter", system-ui, sans-serif;
  --font-mono: ui-monospace, "Cascadia Mono", "SFMono-Regular", Menlo, monospace;

  /* Standard Mode — Surfaces & Text */
  --color-canvas: #FAF7F0;             /* Warm cream paper background */
  --color-surface: #FFFFFF;            /* Primary card surface */
  --color-surface-muted: #F2ECE1;      /* Soft linen tray / First-Then bar */
  --color-ink: #1F2933;                /* Primary text (13.78:1 AAA on canvas, 14.75:1 on white) */
  --color-ink-muted: #52606D;          /* Secondary text & input placeholders (6.03:1 AA on canvas) */
  --color-on-accent: #FFFFFF;          /* Text on dark filled accents ONLY (see §4 Contrast Matrix) */

  /* Standard Mode — Borders (Decorative vs. Interactive split per WCAG 1.4.11) */
  --color-border-decorative: #DDD4C4;  /* Non-interactive dividers & table hairlines ONLY */
  --color-border-interactive: #7E7362; /* Interactive cards, inputs, switches (4.35:1 on canvas >= 3:1) */
  --color-border-strong: #5E5548;      /* Selected / active card emphasis (6.63:1 on canvas) */
  --color-focus-ring: #1F2933;         /* Universal dark outer focus ring paired with surface halo */

  /* Standard Mode — Semantic Nature Accents (Fills, Hovers, Soft Tints & AA Text Tokens) */
  --color-primary: #2F6F6D;            /* Calm Deep Teal — primary CTA & Teacher nav (5.81:1 w/ white) */
  --color-primary-hover: #245755;
  --color-primary-soft: #E5F0EF;
  --color-primary-text: #1F514F;       /* AA text on canvas / primary-soft (7.4:1+) */

  --color-sage: #3D7A5E;               /* Success fill / border (5.07:1 w/ white) */
  --color-sage-hover: #2F634B;
  --color-sage-soft: #E6F2EC;
  --color-sage-text: #275A42;          /* AA text on canvas / sage-soft (6.7:1) */

  --color-sky: #2E6F95;                /* Audio / "Hear It Again" / TTS fill (5.49:1 w/ white) */
  --color-sky-hover: #235878;
  --color-sky-soft: #E5F1F8;
  --color-sky-text: #1E5475;           /* AA text on canvas / sky-soft (6.8:1) */

  --color-amber: #C47A1E;              /* Stars, Stickers & "Then" border/icon (NO white text!) */
  --color-amber-soft: #FDF3E1;
  --color-amber-text: #854F0B;         /* AA text on canvas / amber-soft (6.2:1) */

  --color-terracotta: #B85D43;         /* Gentle retry border/icon ONLY (NO white or light-bg text!) */
  --color-terracotta-soft: #FAECE7;
  --color-terracotta-text: #8C3F2A;    /* AA text on canvas / terracotta-soft (6.5:1) */

  --color-danger: #B42318;             /* Teacher/Admin auth & destructive errors ONLY — BANNED in Child UI */
  --color-danger-hover: #912018;
  --color-danger-soft: #FDECEC;
  --color-danger-text: #912018;        /* AA text on danger-soft (7.1:1) */

  --color-disabled-bg: #E9E4DA;
  --color-disabled-text: #596570;      /* 4.77:1 on disabled-bg */

  /* Radii & Tactile Soft Depth (zero-blur neo-brutalist blocks avoided; flattens in Calm Mode) */
  --radius-card: 20px;
  --radius-button: 16px;
  --radius-input: 12px;
  --radius-pill: 9999px;
  --shadow-card: 0 2px 4px rgba(31, 41, 51, 0.06), 0 3px 0 0 rgba(126, 115, 98, 0.28);
  --shadow-tactile: 0 2px 6px rgba(31, 41, 51, 0.14), 0 3px 0 0 rgba(31, 41, 51, 0.24);

  /* Touch Targets, Spacing & Layout */
  --touch-floor: 48px;                 /* Absolute floor (A1 48x48dp; Utility/Teacher controls) */
  --touch-child: 64px;                 /* Primary Child buttons (Home, Hear It Again, Start, Next) */
  --touch-option: 88px;                /* Activity answer cards minimum height */
  --touch-gap: 16px;                   /* Minimum gap between adjacent Child targets */
  --topbar-height: 76px;
  --sidebar-width: 240px;
  --canvas-child-max: 960px;           /* Cap so smartboard buttons stay reachable */
  --canvas-dashboard-max: 1280px;

  /* Z-Index Layers */
  --z-topbar: 20;
  --z-drawer: 30;
  --z-modal: 40;
  --z-hud: 50;
  --z-skip-link: 60;

  /* Default Transition Duration (Standard Mode) */
  --default-transition-duration: 160ms;
}
```

### Base Browser Surface & Touch Defaults (`frontend/src/styles/theme.css`)
```css
@layer base {
  html {
    background-color: var(--color-canvas);
    color: var(--color-ink);
    font-family: var(--font-dashboard);
  }

  ::selection {
    background-color: var(--color-sky-soft);
    color: var(--color-ink);
  }

  input, textarea, select {
    caret-color: var(--color-primary);
  }

  input::placeholder, textarea::placeholder {
    color: var(--color-ink-muted);
    opacity: 1;
  }

  a {
    text-underline-offset: 3px;
  }

  /* Universal dual-ring focus indicator — high contrast on light AND dark/coloured surfaces */
  :where(button, a, input, select, textarea, [tabindex]):focus-visible {
    outline: 3px solid var(--color-focus-ring);
    outline-offset: 2px;
    box-shadow: 0 0 0 2px var(--color-surface);
  }

  /* Eliminate 300ms tablet tap delay & accidental selection on interactive controls */
  button, [role="button"], [role="switch"] {
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
}

.child-interactive {
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}
```

---

## 3. Calm Mode & Reduced-Motion Overrides

**Separation of Concerns (Critical Rule):**
- **OS `@media (prefers-reduced-motion: reduce)`** disables motion only (works immediately before JS hydrates and on `/login`) without silently altering colours or muting user audio.
- **`html[data-calm-mode="true"]`** is controlled explicitly by `LearningPreferences.calmMode` via `preferencesContext.tsx` (instant toggle with zero page reload) and applies the full sensory-safe mode: muted low-arousal palette + zero motion + flat surfaces + silent automatic celebration chimes.
- **No JS `transitionend` / `animationend` listeners:** Components must NEVER wait on CSS transition events to advance state, so `0ms` duration in Calm Mode cannot stall interactions.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0ms !important;
    scroll-behavior: auto !important;
  }
}

html[data-calm-mode="true"] {
  --color-canvas: #F3F4F2;             /* Low-arousal soft stone */
  --color-surface: #FAFBFA;
  --color-surface-muted: #E6EAE6;
  --color-border-decorative: #C9D0C9;
  --color-border-interactive: #6F7A72; /* 4.05:1 on canvas, 4.30:1 on surface (>= 3:1) */
  --color-border-strong: #515B54;      /* 6.26:1 on canvas */

  --color-primary: #4A6566;            /* Muted slate-teal (6.27:1 w/ white) */
  --color-primary-hover: #3B5253;
  --color-primary-soft: #E5ECEC;
  --color-primary-text: #2F4445;       /* 7.9:1 on primary-soft */

  --color-sage: #557365;               /* 5.21:1 w/ white */
  --color-sage-hover: #445E52;
  --color-sage-soft: #E8EEEB;
  --color-sage-text: #364F43;          /* 7.4:1 on sage-soft */

  --color-sky: #4D6A7D;                /* 5.72:1 w/ white */
  --color-sky-hover: #3D5666;
  --color-sky-soft: #E8EEF2;
  --color-sky-text: #344D5E;           /* 7.5:1 on sky-soft */

  --color-amber: #8E7756;              /* Border/icon only */
  --color-amber-soft: #F2EFE9;
  --color-amber-text: #5E4D34;         /* 7.0:1 on amber-soft */

  --color-terracotta: #876A60;         /* Border/icon only */
  --color-terracotta-soft: #F0ECEA;
  --color-terracotta-text: #5E463F;    /* 7.4:1 on terracotta-soft */

  --color-disabled-bg: #E2E6E2;
  --color-disabled-text: #525E58;      /* 5.27:1 on disabled-bg */

  --shadow-card: none;
  --shadow-tactile: none;
  --default-transition-duration: 0ms;
}

html[data-calm-mode="true"] *,
html[data-calm-mode="true"] *::before,
html[data-calm-mode="true"] *::after {
  animation-duration: 0ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0ms !important;
  scroll-behavior: auto !important;
}
```

### Calm Mode Behavioural & Visual State Replacements
| Element | Standard Mode | Calm Mode (`data-calm-mode="true"`) |
|---|---|---|
| **Celebration & Audio** | Gentle star appear + soft chime | Static calm confirmation card; `AudioEngine.playCelebrationChime()` is a no-op |
| **"Hear It Again" / TTS** | Active when tapped | **Remains active** when tapped (muted only if child turns off `audioInstructions` / `textToSpeech`) |
| **Audio Playing Cue** | Speaker icon + `"Playing..."` + soft sky fill | Static speaker icon + `"Playing..."` + `3px solid var(--color-sky)` border (no pulse) |
| **Button Press (`:active`)** | `translateY(2px)` + flattened shadow | `0px` movement + darkened fill / `3px` `--color-border-strong` border |
| **Retry Target Hint** | Soft `scale(1.03)` + `--color-sage` border + `"Hint"` pill | `scale(1)` (no jump) + `3px solid var(--color-sage)` border + `"Hint"` pill |
| **Loading Skeletons** | Subtle pulse | Static muted block (`--color-surface-muted`), zero shimmer |

---

## 4. Typography, Zoom & WCAG 2.1 AA Contrast Matrix

### 4.1 Type Scale (`rem` Units for 200% Zoom Resilience — SC 1.4.4)

| Context | Font Family | Size (`rem` / px) | Weight | Line Height | Notes |
|---|---|---|---|---|---|
| **Child Activity Prompt (`h1`)** | `--font-child` (`Lexend`) | `1.5rem–1.75rem` (24–28px) | `600` | `1.4` | Balanced wrap, max `60ch` |
| **Child Answer Card Label** | `--font-child` (`Lexend`) | `1.125rem–1.375rem` (18–22px) | `600` | `1.3` | Always use `min-height`, never fixed `height` |
| **Child Button / First-Then** | `--font-child` (`Lexend`) | `1.125rem` (18px) | `600` | `1.25` | Concise 1–3 word labels |
| **Teacher/Admin Page Title (`h1`)** | `--font-display` (`Nunito`) | `1.5rem–1.75rem` (24–28px) | `700` | `1.3` | Single `<h1>` per page |
| **Teacher/Admin Body & Tables** | `--font-dashboard` (`Inter`) | `0.875rem–1rem` (14–16px) | `400/500` | `1.5` | `tabular-nums` on all metrics/dates/MYR |
| **Latency HUD / Code IDs** | `--font-mono` | `0.8125rem` (13px) | `600` | `1.3` | `tabular-nums` |

### 4.2 Verified WCAG 2.1 AA Contrast Usage Matrix (Standard & Calm Mode)

| Use Case | Permitted Foreground | Permitted Background | Verified Status |
|---|---|---|---|
| **Primary body & headings** | `--color-ink` | `--color-canvas`, `--color-surface`, `--color-surface-muted`, any `*-soft` | `>= 11:1` AAA ✅ |
| **Secondary / helper / placeholders** | `--color-ink-muted` | `--color-canvas`, `--color-surface`, `--color-surface-muted` | `>= 5.3:1` AA ✅ |
| **White text on filled buttons** | `--color-on-accent` (`#FFFFFF`) | `--color-primary`, `--color-sage`, `--color-sky`, `--color-danger` *(Teacher/Admin only)* | `>= 5.0:1` AA ✅ |
| **Coloured text on light/soft surfaces** | `--color-primary-text`, `--color-sage-text`, `--color-sky-text`, `--color-amber-text`, `--color-terracotta-text`, `--color-danger-text` | Matching `*-soft`, `--color-canvas`, `--color-surface` | `>= 6.2:1` AA+ ✅ |
| **FORBIDDEN for normal text** | `--color-amber`, `--color-terracotta`, `--color-border-decorative` | Any light/soft surface or with `#FFFFFF` text | Fails `4.5:1` ❌ (borders/icons only!) |
| **Interactive control borders** | `--color-border-interactive` (`2px`), `--color-border-strong` (`2–3px`) | `--color-canvas`, `--color-surface`, `--color-surface-muted` | `>= 3.6:1` SC 1.4.11 ✅ |
| **Keyboard focus ring** | Dual-ring `--color-focus-ring` + `--color-surface` halo | All surfaces & buttons | `>= 7:1` SC 2.4.7 ✅ |

---

## 5. Responsive Breakpoints, Landmarks & Touch Standards

### 5.1 Breakpoints & Layout Behavior
| Breakpoint | Target Device | Child Workspace (`/child/*`) | Teacher / Admin (`/teacher/*`, `/admin/*`) |
|---|---|---|---|
| **`< 640px`** | Small tablet / mobile fallback | 1-col First-Then stack; 2-col compact answer grid (`>=64px` targets); zero horizontal scroll | Top bar + slide-over navigation drawer; horizontally scrollable table wrapper |
| **`640px–1023px`** | Tablet Portrait | Horizontal First-Then board; 2×2 answer grid (`>=88px` cards) | Collapsible drawer nav; 2-col KPI summary grid |
| **`1024px–1279px`** | **Primary Child Tablet Landscape** & Laptop | Full First-Then bar + `900px` centred canvas; `>=24px` outer padding | Persistent `240px` left sidebar + fluid content |
| **`>= 1280px`** | Desktop & Classroom Smartboard | Canvas capped at `960px` so buttons never spread out of reach | `1280px` max-width container; 4-col KPI row |

### 5.2 Harmonized Touch Target Tiers (Matches `AGENTS.md` #8)
- **Utility / Teacher Tier (`>= 48×48px`, `--touch-floor`):** `CalmModeToggle`, `SyncStatusBadge` retry button, Teacher/Admin buttons, form inputs, `Move Up`/`Move Down` buttons.
- **Child Primary Tier (`>= 64px` height, `--touch-child`):** Child Back/Home button, `HearItAgainButton`, First-Then Start CTA, Next/Continue buttons, Speech Rate pills.
- **Child Answer Card Tier (`min-height: 88px`, `min-width: 120px`, `--touch-option`):** Activity choice cards, routine step tiles, MYR coins/notes, sorting bins.
- **Spacing:** Minimum `16px` (`--touch-gap`) between all adjacent interactive Child controls so fine-motor slips never hit the wrong option.

### 5.3 Semantic Landmarks & ARIA Baseline
- Every page renders `<a href="#main-content" class="skip-link">Skip to main content</a>` (hidden until focused), `<header>`, `<nav aria-label="...">`, and `<main id="main-content">`.
- Every icon-only control carries an explicit `aria-label`; decorative `lucide-react` icons set `aria-hidden="true"`.

### 5.4 Interactive Component 7-State Matrix
| State | Standard Mode | Calm Mode |
|---|---|---|
| **Default** | `2px solid var(--color-border-interactive)`, `--shadow-card` / `--shadow-tactile` | `2px solid var(--color-border-interactive)`, `box-shadow: none` |
| **Hover** | Darkened hover token (`*-hover`) or `--color-surface-muted` tint | Same colour shift, `0ms` transition |
| **Focus-Visible** | Dual-ring `3px solid var(--color-focus-ring)` + `2px` surface halo | Identical dual-ring |
| **Active / Pressed** | `translateY(2px)`, reduced shadow | `0px` translate, `3px solid var(--color-border-strong)` |
| **Selected** | `3px solid var(--color-primary)` + `--color-primary-soft` fill + checkmark icon | Identical (no colour-only reliance) |
| **Disabled** | `--color-disabled-bg`, `--color-disabled-text`, `cursor: not-allowed` | Identical |
| **Loading** | Clear text label (`"Saving..."`, `"Exporting PDF..."`) + `aria-busy="true"` | Text label only (no spinning icon) |

---

## 6. Shared Component & Screen Specifications (`ARCHITECTURE.md` Alignment)

### 6.1 Child Tablet Workspace (`/child/*`)
- **Top Strip (`76px` fixed max-height):** Left: Child Home/Back button (`>=64px` when inside an activity). Right: `SyncStatusBadge`, `CalmModeToggle`, and Star total pill (`--color-amber-soft` fill + `--color-amber-text` + Star icon). Zero multi-level menus.
- **`FirstThenBoard.tsx` (`VisualSchedule`):**
  - Two distinct labelled slots connected by a directional arrow: **`FIRST`** (active assignment card: activity SVG + title + difficulty pill + `>=64px` `"Start Activity"` button) → **`THEN`** (next scheduled activity OR `"Earn Your Star!"` reward card when on the final task).
  - Completed items show a sage checkmark badge and smoothly advance to the next uncompleted assignment (instant swap in Calm Mode).
  - Empty / All-Completed state: warm sage confirmation card (`"You finished today's board!"`) with a `>=64px` button to view `RewardsPage`.
- **`GentleFeedbackBanner.tsx`:**
  - Always reserves a `min-height: 72px` slot above or below the prompt so appearing feedback causes **zero layout shift** (prevents accidental mis-taps).
  - Uses `role="status" aria-live="polite"`.
  - **Attempt 1 (Incorrect):** `--color-terracotta-soft` surface, `2px solid var(--color-terracotta)` border, `--color-terracotta-text` copy (`"Good try! Let's listen and try again."`).
  - **Attempt 2+ (Hint):** Adds `hintMessage` and highlights `highlightOptionId` (Standard: soft `scale(1.03)` + `3px solid var(--color-sage)` + `"Hint"` pill; Calm Mode: static `3px solid var(--color-sage)` + `"Hint"` pill).
  - **Correct:** `--color-sage-soft` surface, `2px solid var(--color-sage)` border, `--color-sage-text` copy (`"Well done!"`).
- **`HearItAgainButton.tsx`:**
  - `>=64px` height, `--color-sky` fill, white text + `Volume2` icon (`"Hear It Again"`).
  - While audio/TTS plays: switches to `--color-sky-soft` fill, `3px solid var(--color-sky)` border, `--color-sky-text` `"Playing..."` label so muted/hard-of-hearing learners see immediate visual confirmation.
- **`CalmModeToggle.tsx` & `PreferencesPage.tsx`:**
  - `CalmModeToggle` uses `role="switch" aria-checked={calmMode}`, `>=48px` height, `Leaf`/`Moon` icon, and visible label (`"Calm Mode: On"` / `"Off"` — never icon-only).
  - `PreferencesPage.tsx` presents large toggle rows (`>=64px` each) for **Calm Mode**, **Audio Instructions**, and **Text-to-Speech**, plus **Speech Rate** as 3 discrete `>=64px` segmented buttons (`Slow 0.7×`, `Normal 0.9×`, `Fast 1.1×`) rather than a fine-motor range slider.
- **`SyncStatusBadge.tsx`:**
  - Compact non-distracting pill in Top Strip with icon + text (never colour-only):
    1. *Online:* `--color-sage-soft` / `--color-sage-text` + `Wifi` icon (`"Online"`).
    2. *Offline:* `--color-amber-soft` / `--color-amber-text` + `WifiOff` icon (`"Offline · Saved on tablet"`).
    3. *Pending Sync (Online):* `--color-sky-soft` / `--color-sky-text` + `RefreshCw` icon + `>=48px` `"Sync Now (N)"` button.
    4. *Sync Error:* `--color-terracotta-soft` / `--color-terracotta-text` (`"Will retry sync"` in Child UI; detailed message in Teacher UI).
- **`RewardCelebration.tsx` & `RewardsPage.tsx`:**
  - End-of-activity celebration overlay/card displaying earned Star/Sticker SVG, points earned (`+10 Stars`), and `>=64px` `"Next Activity"` / `"Back to Board"` CTAs. Completely static and silent in Calm Mode.
  - `RewardsPage.tsx`: Total star banner + responsive 2–3 column sticker/badge shelf clearly distinguishing **Earned** (full colour + date earned) vs. **Locked** (muted outline + `"Complete activities to unlock"`).
- **`LatencyHud.tsx` (`?debugLatency=1`):**
  - Shown ONLY when `?debugLatency=1` is present. Fixed bottom-right compact pill (`z-index: var(--z-hud)`, `pointer-events: none`, `--font-mono`, `tabular-nums`) displaying `Last: 14.2ms | p95: 18.4ms` with `--color-sage-soft`/`--color-sage-text` when `< 100ms` and `--color-amber-soft`/`--color-amber-text` if `>= 100ms`. Must never overlap Child action buttons.

### 6.2 Authentication (`LoginPage.tsx`)
- Centred Warm Classroom Storybook card (`max-width: 440px`) on `--color-canvas` with Bijak PPDK title, labelled `Username` and `Password` inputs (`min-height: 48px`, `2px solid var(--color-border-interactive)`), password visibility toggle (`>=48px`), full-width `--color-primary` Sign In button (`>=56px`), and accessible `role="alert"` auth error box (`--color-danger-soft` / `--color-danger-text`).

### 6.3 Teacher & Admin Workspace (`/teacher/*`, `/admin/*`)
- **KPI Summary Cards (`TeacherDashboardPage`):** Clean bordered cards (`--color-surface`, `2px solid var(--color-border-decorative)`) showing label, large `tabular-nums` metric (`Avg Accuracy %`, `Avg Completion Time`, `Total Completed`, `Avg Feedback p95 ms`), and calm supporting text.
- **Filter Toolbar & Report Exports (`TeacherDashboardPage`, `ReportsPage`):** Horizontal wrapping toolbar with labelled Student & Activity `<select>` dropdowns (`min-height: 48px`) and paired **`Export PDF`** (`--color-primary`) + **`Export CSV`** (secondary bordered) buttons showing `"Exporting..."` while streaming.
- **Tables (`StudentDetailPage`, `AdminUsersPage`, `AdminAuditLogsPage`):** Full-width semantic `<table>` with `scope="col"` sticky header (`--color-surface-muted`), `--color-border-decorative` row dividers, `overflow-x: auto` wrapper on narrow screens, and `>=48px` action controls.
- **Visual Schedule Reordering (`AssignmentsPage`):** Each assigned row renders accessible **`Move Up`** / **`Move Down`** (`>=48×48px`) and **`Remove`** buttons so ordering works reliably on keyboards, laptops, and touch smartboards without fragile drag-and-drop.
- **Role & `AuditLog` Badges (Icon + Text + Verified AA Pairs):**

| Category / Value | Fill (`*-soft`) | Text (`*-text`) | Icon (`lucide-react`) |
|---|---|---|---|
| `CHILD` role | `--color-sky-soft` | `--color-sky-text` | `Smile` |
| `TEACHER` role | `--color-primary-soft` | `--color-primary-text` | `GraduationCap` |
| `ADMIN` role | `--color-amber-soft` | `--color-amber-text` | `Shield` |
| `LOGIN_SUCCESS`, `OFFLINE_SYNC_COMPLETED` | `--color-sage-soft` | `--color-sage-text` | `CheckCircle2` |
| `ACTIVITY_ASSIGNED`, `SCHEDULE_REORDERED`, `NOTE_CREATED`, `REWARD_MANAGED`, `REPORT_EXPORTED` | `--color-sky-soft` | `--color-sky-text` | `FileText` |
| `ROLE_UPDATED`, `USER_CREATED` | `--color-amber-soft` | `--color-amber-text` | `UserCog` |
| `ACCESS_DENIED`, `LOGIN_FAILED` *(Admin UI only)* | `--color-danger-soft` | `--color-danger-text` | `ShieldAlert` |

- **Mandatory List States (`AGENTS.md` #18):** Every Teacher/Admin list or table renders:
  1. **Loading:** Matching-shape skeleton blocks (`--color-surface-muted`; static in Calm Mode).
  2. **Empty:** Centred icon + plain explanation + primary recovery CTA (e.g., `"No notes yet — Add first note"`).
  3. **Error:** `--color-danger-soft` / `--color-danger-text` alert with `Retry` button (`>=48px`).

---

## 7. The 5 `ActivityPlugin` UI & Accessibility Contracts

Every plugin mounts inside `ActivityRunnerPage.tsx` (`max-width: 900px`, `>=24px` padding, `>=16px` grid gaps) and reuses `HearItAgainButton`, `GentleFeedbackBanner`, and `Button`/`Card`:

| Plugin Slug | Primary Layout & Interaction (Tap-First, Zero Fragile Drag) | Key Accessibility & Domain Guard |
|---|---|---|
| `sound-matching` | Large audio prompt card + `HearItAgainButton` (`>=64px`) above a 2×2 or 1×3 grid of illustrated animal/instrument cards (`>=88px`) | Preloaded Web Audio buffers (`<100ms`); visible `"Playing..."` state on button |
| `daily-living` | Top numbered step sequence bar (`Step 1 → Step 2 → Step 3`) + bottom bank of tappable routine step cards (`>=88px`) | Tap-to-place into next open slot (no drag required); completed slots lock with sage checkmark |
| `money-shopping` | Item card + Basket Target (`RM X.XX`, `tabular-nums`) + Current Paid total + proportional MYR coin/note tray (`RM0.10`, `RM0.20`, `RM0.50`, `RM1`, `RM5`, `RM10`, `>=64px` each) + `"Take One Back"` undo button | Over-amount triggers gentle terracotta guidance (`"A little too much — tap 'Take One Back'"`), never red error |
| `emotion-matching` | Large centred expressive face SVG (`180–220px`) + 3–4 emotion word cards (`>=88px`) with TTS read-aloud | High-clarity cartoon facial features (eyebrows, mouth, posture) + crisp `Lexend` label |
| `colour-shape-sorting` *(5th Proof Plugin)* | Active item card at top + 2–3 large labelled sorting bins (`>=100px`) below; tap bin to sort | **WCAG SC 1.4.1:** Every bin MUST show **colour + shape silhouette + text label** (never colour alone) |

---

## 8. Illustrations, Icons & Audio Assets

- **Child Activity Illustrations (`frontend/public/illustrations/`):** Friendly, flat custom SVGs with consistent stroke weight (`2px`–`2.5px`) and accessible contrast. **Never use raw system emoji** in UI chrome or activity cards.
- **Red-Object Storybook Guard (`AGENTS.md` #9):** `--color-danger` (`#B42318`) is strictly banned from Child UI chrome and feedback. Red objects *inside* activity illustrations (e.g., an RM10 note or a red circle in *Colour & Shape Sorting*) must use muted storybook crimson/terracotta fills (`#C44D4D` / `#B85D43`) and never resemble an error alert.
- **UI Chrome Icons:** `lucide-react` (`strokeWidth={2.25}`, `20–24px`) with `aria-hidden="true"` when paired with visible text.
- **Audio Clips (`frontend/public/audio/`):** Lightweight preloaded `.wav`/`.mp3` files (`<100KB` each) or Web Audio synthesis fallback, precached by Workbox and decoded into memory `AudioBuffer`s on activity mount for `<100ms` playback.
