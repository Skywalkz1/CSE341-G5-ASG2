# Visual Rules & Design System — Bijak PPDK ("Warm Classroom Storybook")

> **Purpose:** Single source of truth for UI tokens, warm surface layering, WCAG 2.1 AA contrast rules, Calm Mode overrides, offline typography, above-the-fold composition rules, shared component anatomy, and the 5 `ActivityPlugin` UI contracts. Every file in `frontend/src/pages/`, `frontend/src/activities/`, and `frontend/src/ui_components/` MUST follow this spec—never invent hex codes, revert to stark `#FFFFFF` wireframes, import heavy UI libraries (MUI/Ant/Chakra/shadcn), or use raw emoji.

---

## 1. Design Philosophy: Warm Classroom Storybook (v2 — Grounded & Illustrated)

Bijak PPDK serves **children with special needs (including autistic learners)** on tablets and classroom smartboards alongside **teachers and administrators** on laptops. A bare, near-white wireframe feels sterile and clinical; Bijak PPDK should feel like opening a beloved, sunlit wooden-table Montessori storybook the instant it loads:

1. **Zero White Glare — Dimmed 4-Step Warm Parchment Surface Ladder:**
   - **Dimmed Parchment Canvas (`--color-canvas: #D6C9B2`):** Low-glare, shaded warm kraft-parchment backdrop (`L = 0.59`, `-28%` screen luminance vs bright cream) that feels restful immediately on first paint.
   - **Dimmed Warm Linen Cards (`--color-surface: #E5DBC7`):** Soft antique-linen card tiles (never stark `#FFFFFF` or glaring cream) that lift clearly off the parchment canvas with warm sepia bottom depth (`--shadow-card`).
   - **Shaded Oat-Kraft Trays & Table Headers (`--color-surface-muted: #C8B99F`):** Tactile secondary framing for the First-Then board tray, sticky table headers, and top strips.
   - **Deep Shaded Botanical Teal Anchors (`--color-rail: #183D3B`):** Confident classroom-chalkboard botanical teal anchoring the `LoginPage` storybook showcase, `ChildHomePage` welcome band, and the persistent `Teacher`/`Admin` left navigation rail, paired with dimmed parchment ink (`#EAE1D0`) to prevent white-text halation.
2. **Illustrated & Color-Coded Joy (Child Tablet Workspace — `/child/*`):**
   - Custom flat storybook SVGs (`frontend/public/illustrations/`) matched to our dimmed pastel-ochre tones give every activity card, reward banner, and entry screen an inviting illustrated focal point (never raw system emoji or bare wireframe icons).
   - Confident nature accents (botanical teal, dimmed honey-butter `#E0CB9E`, shaded sage, storybook sky, warm clay) distinguish `FIRST` vs `THEN` vs `Audio` vs `Earned Stars` at a glance without eye fatigue.
   - **Non-Punitive Gentle Feedback:** Never show harsh red `X` icons, `--color-danger`, buzzing sounds, or the word `"Wrong"` in Child UI. Always encourage (`"Good try! Let's listen and try again."`) with optional hints and calm visual cues.
3. **Editorial Botanical Notebook Clarity (Teacher & Admin Workspace — `/teacher/*`, `/admin/*`):**
   - Grounded deep botanical-teal left navigation rail (`248px` desktop / collapsible drawer on tablet & mobile) framing dimmed parchment content, color-coded KPI icon medallions, clean `tabular-nums` tables, and explicit loading/empty/error states.
4. **Instant Sensory Dial-Down (Calm Mode):**
   - **1-tap Calm Mode** (`html[data-calm-mode="true"]`) immediately dials every surface—including `--color-rail` and illustrations—into an equally dimmed, cool low-arousal soft-stone palette (`#C4CCC6` canvas, `#D4DCD6` cards, `#2B3D3E` muted slate rail — never brighter than Standard Mode), `0ms` motion, flat zero-shadow surfaces, and silent automatic celebration chimes.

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

  /* Standard Mode — Dimmed 4-Step Warm Parchment Surface Ladder & Botanical Rail (Low-Glare) */
  --color-canvas: #D6C9B2;             /* Dimmed warm kraft-parchment canvas (-28% luminance, zero glare) */
  --color-surface: #E5DBC7;            /* Dimmed warm linen Montessori card (never pure white or bright cream) */
  --color-surface-muted: #C8B99F;      /* Shaded oat-kraft tray / First-Then board / sticky table headers */
  --color-surface-warm: #DDD0B9;       /* Warm biscuit highlight strip */
  --color-rail: #183D3B;               /* Deep shaded botanical teal — hero panel, welcome band & staff rail */
  --color-rail-surface: #224D4B;       /* Elevated card / pill inside botanical rail */
  --color-rail-ink: #EAE1D0;           /* Dimmed warm parchment text on rail (9.14:1 AAA, zero halation) */
  --color-rail-ink-muted: #B7CCC9;     /* Soft eucalyptus secondary text on rail (7.06:1 AA+) */
  --color-rail-accent: #D8A84E;        /* Brushed honey-gold decorative icon/border on rail ONLY */

  /* Standard Mode — Ink & On-Accent */
  --color-ink: #182224;                /* Deep warm pine-charcoal ink (9.94:1 canvas, 11.82:1 surface) */
  --color-ink-muted: #3A4647;          /* Shaded slate-olive secondary text (5.99:1 canvas, 5.08:1 muted) */
  --color-on-accent: #EAE1D0;          /* Dimmed warm parchment text on filled accents ONLY (see §4.2 Matrix) */

  /* Standard Mode — Borders (Decorative vs. Interactive split per WCAG 1.4.11) */
  --color-border-decorative: #B3A388;  /* Shaded kraft non-interactive dividers & hairlines */
  --color-border-interactive: #594E3E; /* Interactive cards, inputs, switches (4.98:1 canvas >= 3:1) */
  --color-border-strong: #3F372B;      /* Selected / active emphasis */
  --color-focus-ring: #182224;         /* Universal dark outer focus ring paired with parchment halo */

  /* Standard Mode — Dimmed Nature Palette (Fills, Hovers, Soft Tints & AA Text Tokens) */
  --color-primary: #194C49;            /* Deep Botanical Teal CTA (7.45:1 w/ parchment) */
  --color-primary-hover: #133B39;
  --color-primary-soft: #BDD3D0;
  --color-primary-text: #103533;       /* AA+ text on primary-soft / canvas (8.48:1) */

  --color-sage: #24573F;               /* Shaded Meadow Sage success fill/border (6.45:1 w/ parchment) */
  --color-sage-hover: #1B4431;
  --color-sage-soft: #BCD4C6;
  --color-sage-text: #153B29;          /* AA+ text on sage-soft / canvas (7.91:1) */

  --color-sky: #1B4E6D;                /* Shaded Storybook Sky audio / "Hear It Again" CTA (6.86:1 w/ parchment) */
  --color-sky-hover: #143B53;
  --color-sky-soft: #BCD1DF;
  --color-sky-text: #11364E;           /* AA+ text on sky-soft / canvas (8.02:1) */

  --color-amber: #9D5D12;              /* Burnished Ochre borders/icons/stars (NO white/parchment text!) */
  --color-amber-soft: #E0CB9E;         /* Dimmed toasted honey-butter card tint (zero yellow glare) */
  --color-amber-text: #572F04;         /* AA+ text on amber-soft / canvas (7.28:1) */

  --color-terracotta: #94442F;         /* Shaded Clay gentle-retry border/icon (NO white text!) */
  --color-terracotta-soft: #DEC0B4;
  --color-terracotta-text: #632617;    /* AA+ text on terracotta-soft / canvas (6.76:1) */

  --color-danger: #941F17;             /* Teacher/Admin auth & destructive errors ONLY — BANNED in Child UI */
  --color-danger-hover: #751710;
  --color-danger-soft: #E2BCB9;
  --color-danger-text: #6B140E;        /* AA+ text on danger-soft (7.00:1) */

  --color-disabled-bg: #C3B59D;
  --color-disabled-text: #394445;      /* 4.99:1 AA on disabled-bg */

  /* Radii & Warm Sepia Montessori Depth (flattens completely in Calm Mode) */
  --radius-card: 20px;
  --radius-button: 16px;
  --radius-input: 12px;
  --radius-pill: 9999px;
  --shadow-card: 0 3px 8px rgba(42, 34, 22, 0.08), 0 4px 0 0 rgba(118, 104, 84, 0.28);
  --shadow-tactile: 0 3px 8px rgba(29, 41, 43, 0.16), 0 4px 0 0 rgba(23, 73, 71, 0.34);

  /* Touch Targets, Spacing & Layout */
  --touch-floor: 48px;                 /* Absolute floor (A1 48x48dp; Utility/Teacher controls) */
  --touch-child: 64px;                 /* Primary Child buttons (Home, Hear It Again, Start, Next) */
  --touch-option: 88px;                /* Activity answer cards minimum height */
  --touch-gap: 16px;                   /* Minimum gap between adjacent Child targets */
  --topbar-height: 76px;
  --sidebar-width: 248px;
  --canvas-child-max: 980px;           /* Cap so smartboard buttons stay comfortably reachable */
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
    background-color: var(--color-amber-soft);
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
- **`html[data-calm-mode="true"]`** is controlled explicitly by `LearningPreferences.calmMode` via `preferencesContext.tsx` (instant toggle with zero page reload) and applies the full sensory-safe mode: low-arousal soft-stone palette (including muted slate-stone `--color-rail`) + `0ms` motion + flat zero-shadow surfaces + silent automatic celebration chimes.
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
  --color-canvas: #C4CCC6;             /* Dimmed low-arousal soft stone (never brighter than Standard Mode) */
  --color-surface: #D4DCD6;
  --color-surface-muted: #B6BFB9;
  --color-surface-warm: #CCD4CE;
  --color-rail: #2B3D3E;               /* Muted deep slate-stone rail (8.74:1 w/ rail-ink) */
  --color-rail-surface: #364C4D;
  --color-rail-ink: #DCE3DE;
  --color-rail-ink-muted: #B4C4C4;     /* 6.32:1 on calm rail */
  --color-rail-accent: #B3A58A;        /* Desaturated warm stone accent */
  --color-ink: #162022;
  --color-ink-muted: #344041;          /* 6.54:1 canvas, 5.70:1 muted */
  --color-on-accent: #DCE3DE;

  --color-border-decorative: #9EA8A1;
  --color-border-interactive: #4C5750; /* 4.59:1 canvas, 5.39:1 surface (>= 3:1) */
  --color-border-strong: #353E38;

  --color-primary: #314748;            /* Muted slate-teal (7.57:1 w/ on-accent) */
  --color-primary-hover: #263839;
  --color-primary-soft: #BAC8C8;
  --color-primary-text: #192B2C;       /* 8.56:1 on primary-soft */

  --color-sage: #385246;               /* 6.53:1 w/ on-accent */
  --color-sage-hover: #2C4238;
  --color-sage-soft: #BBCAC3;
  --color-sage-text: #1C3228;          /* 8.04:1 on sage-soft */

  --color-sky: #314A5B;                /* 7.11:1 w/ on-accent */
  --color-sky-hover: #263B49;
  --color-sky-soft: #BAC6CE;
  --color-sky-text: #192F3D;           /* 7.96:1 on sky-soft */

  --color-amber: #6E5A3D;              /* Border/icon only */
  --color-amber-soft: #CBC6B9;
  --color-amber-text: #40311C;         /* 7.36:1 on amber-soft */

  --color-terracotta: #6A4F47;         /* Border/icon only */
  --color-terracotta-soft: #CAC2BE;
  --color-terracotta-text: #422D27;    /* 7.32:1 on terracotta-soft */

  --color-disabled-bg: #B2BBB5;
  --color-disabled-text: #313D38;      /* 5.75:1 on disabled-bg */

  --shadow-card: none;
  --shadow-tactile: none;
  --default-transition-duration: 0ms;
}

html[data-calm-mode="true"] img[src*="/illustrations/"] {
  filter: saturate(0.62) brightness(0.95);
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
| **Celebration & Audio** | Warm star illustration + soft chime | Static calm confirmation card; `AudioEngine.playCelebrationChime()` is a no-op |
| **"Hear It Again" / TTS** | Active when tapped | **Remains active** when tapped (muted only if child turns off `audioInstructions` / `textToSpeech`) |
| **Audio Playing Cue** | Speaker icon + `"Playing..."` + soft sky fill | Static speaker icon + `"Playing..."` + `3px solid var(--color-sky)` border (no pulse) |
| **Button Press (`:active`)** | `translateY(2px)` + flattened warm depth | `0px` movement + darkened fill / `3px` `--color-border-strong` border |
| **Retry Target Hint** | Soft `scale(1.03)` + `--color-sage` border + `"Hint"` pill | `scale(1)` (no jump) + `3px solid var(--color-sage)` border + `"Hint"` pill |
| **Loading Skeletons** | Subtle pulse | Static muted block (`--color-surface-muted`), zero shimmer |

---

## 4. Typography, Zoom & Verified WCAG 2.1 AA Contrast Matrix

### 4.1 Type Scale (`rem` Units for 200% Zoom Resilience — SC 1.4.4)

| Context | Font Family | Size (`rem` / px) | Weight | Line Height | Notes |
|---|---|---|---|---|---|
| **Entry Hero / Welcome Headline (`h1`)** | `--font-display` (`Nunito`) | `1.75rem–2.125rem` (28–34px) | `800` | `1.2` | Warm storybook character on Login & Child Welcome band |
| **Child Activity Prompt (`h1`)** | `--font-child` (`Lexend`) | `1.5rem–1.75rem` (24–28px) | `600` | `1.35` | Balanced wrap, max `60ch` |
| **Child Answer Card Label** | `--font-child` (`Lexend`) | `1.125rem–1.375rem` (18–22px) | `600` | `1.3` | Always use `min-height`, never fixed `height` |
| **Child Button / First-Then** | `--font-child` (`Lexend`) | `1.125rem` (18px) | `600` | `1.25` | Concise 1–3 word labels |
| **Teacher/Admin Page Title (`h1`)** | `--font-display` (`Nunito`) | `1.625rem–1.75rem` (26–28px) | `700` | `1.25` | Single `<h1>` per page |
| **Teacher/Admin Body & Tables** | `--font-dashboard` (`Inter`) | `0.875rem–1rem` (14–16px) | `400/500` | `1.5` | `tabular-nums` on all metrics/dates/MYR |
| **Latency HUD / Code IDs** | `--font-mono` | `0.8125rem` (13px) | `600` | `1.3` | `tabular-nums` |

### 4.2 Mathematically Verified WCAG 2.1 AA Contrast Matrix (Standard & Calm Mode)

| Use Case | Permitted Foreground | Permitted Background | Verified Ratio (Std / Calm) |
|---|---|---|---|
| **Primary body & headings** | `--color-ink` | `--color-canvas`, `--color-surface`, `--color-surface-muted` | `8.43–11.82:1` / `8.82–11.87:1` AAA ✅ |
| **Secondary / helper / placeholders** | `--color-ink-muted` | `--color-canvas`, `--color-surface`, `--color-surface-muted` | `5.08–7.12:1` / `5.70–7.67:1` AA ✅ |
| **Botanical rail primary text** | `--color-rail-ink` | `--color-rail`, `--color-rail-surface` | `9.14:1` & `7.25:1` / `8.74:1` & `7.00:1` AAA ✅ |
| **Botanical rail secondary text** | `--color-rail-ink-muted` | `--color-rail` | `7.06:1` / `6.32:1` AA+ ✅ |
| **Parchment text on filled buttons** | `--color-on-accent` (`#EAE1D0`) | `--color-primary`, `--color-sage`, `--color-sky`, `--color-danger` *(Staff only)* | `6.45–7.45:1` / `6.53–7.57:1` AA+ ✅ |
| **Coloured text on dimmed soft surfaces** | `--color-primary-text`, `--color-sage-text`, `--color-sky-text`, `--color-amber-text`, `--color-terracotta-text`, `--color-danger-text` | Matching `*-soft`, `--color-canvas`, `--color-surface` | `6.76–8.48:1` / `7.32–8.56:1` AAA ✅ |
| **Disabled controls** | `--color-disabled-text` | `--color-disabled-bg` | `4.99:1` / `5.75:1` AA ✅ |
| **FORBIDDEN for normal text** | `--color-amber`, `--color-terracotta`, `--color-rail-accent`, `--color-border-decorative` | Any light/soft surface or with `#EAE1D0`/`#FFFFFF` text | Fails `4.5:1` ❌ (borders/icons/illustrations only!) |
| **Interactive control borders** | `--color-border-interactive` (`2px`), `--color-border-strong` (`2–3px`) | `--color-canvas`, `--color-surface`, `--color-surface-muted` | `4.22–5.92:1` / `4.00–5.39:1` SC 1.4.11 ✅ |
| **Keyboard focus ring** | Dual-ring `--color-focus-ring` + `--color-surface` halo | All surfaces & buttons | `>= 7:1` SC 2.4.7 ✅ |

---

## 5. Responsive Breakpoints, Landmarks, States & Above-the-Fold Composition

### 5.1 Breakpoints & Layout Behavior
| Breakpoint | Target Device | Child Workspace (`/child/*`) | Teacher / Admin (`/teacher/*`, `/admin/*`) |
|---|---|---|---|
| **`< 640px`** | Small tablet / mobile fallback | 1-col First-Then stack; 2-col compact answer grid (`>=64px` targets); zero horizontal scroll | Top bar (`--color-rail`) + slide-over navigation drawer; horizontally scrollable table wrapper |
| **`640px–1023px`** | Tablet Portrait | Horizontal First-Then board; 2×2 answer grid (`>=88px` cards) | Collapsible botanical-teal header + drawer nav; 2-col KPI summary grid |
| **`1024px–1279px`** | **Primary Child Tablet Landscape** & Laptop | Full Botanical Welcome Band + First-Then tray (`980px` centred canvas); `>=24px` outer padding | Persistent `248px` deep botanical-teal left rail + warm parchment content |
| **`>= 1280px`** | Desktop & Classroom Smartboard | Canvas capped at `980px` so buttons never spread out of reach | `1280px` max-width container; 4-col color-coded KPI strip |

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
| **Default** | `2px solid var(--color-border-interactive)`, warm `--shadow-card` / `--shadow-tactile` | `2px solid var(--color-border-interactive)`, `box-shadow: none` |
| **Hover** | Darkened hover token (`*-hover`) or `--color-surface-warm` tint | Same colour shift, `0ms` transition |
| **Focus-Visible** | Dual-ring `3px solid var(--color-focus-ring)` + `2px` ivory halo | Identical dual-ring |
| **Active / Pressed** | `translateY(2px)`, reduced shadow | `0px` translate, `3px solid var(--color-border-strong)` |
| **Selected** | `3px solid var(--color-primary)` + `--color-primary-soft` fill + checkmark icon | Identical (no colour-only reliance) |
| **Disabled** | `--color-disabled-bg`, `--color-disabled-text`, `cursor: not-allowed` | Identical |
| **Loading** | Clear text label (`"Saving..."`, `"Exporting PDF..."`) + `aria-busy="true"` | Text label only (no spinning icon) |

### 5.5 Above-the-Fold First-Viewport Composition Rules (Anti-Wireframe Mandate)
Every entry screen MUST open with an immediate, grounded visual anchor—never floating sparse inputs or monochrome icons in pale whitespace:

1. **`LoginPage` (`/login`) — Split Storybook Classroom Entrance:**
   - Desktop/tablet landscape (`>=1024px`): balanced 2-column showcase (`max-w-[980px]`) pairing a **Deep Botanical Teal (`--color-rail`) Storybook Panel** on the left (`Nunito` display headline, bespoke `classroom-hero.svg` illustration framed on warm parchment ivory, and 3 elevated `--color-rail-surface` capability badges) with a grounded **Warm Ivory (`--color-surface`) Sign-In Card** on the right featuring tactile inputs, primary CTA, and color-tinted Quick Demo Role Access tiles (`sky` Child, `primary` Teacher, `amber` Admin).
   - Tablet portrait / mobile (`<1024px`): compact botanical-teal header strip with `classroom-hero.svg` emblem above the Sign-In card so the entire form + demo access stay immediately reachable.
2. **`ChildHomePage` (`/child`) — Welcome Band + Illustrated First-Then Stage:**
   - Top of `<main>`: **Deep Botanical Teal (`--color-rail`) Welcome Band** carrying learner greeting in expressive `Nunito` (`"Today's Learning Board"`), concise 1-line guidance, a honey-bordered progress pill (`0 of 3 steps complete`), and the prominent `>=64px` Storybook Sky `"Read My Board"` button.
   - Immediately below: **Warm Oat (`--color-surface-muted`) First-Then Stage** framing two visually distinct Montessori cards:
     - **`FIRST` Card (`--color-surface`):** Botanical teal top tag (`FIRST`) + difficulty & star pills + **96×96px custom flat storybook SVG illustration** (`activity-*.svg`) + `Lexend` title & description + full-width `>=64px` deep-teal `"Start Activity"` tactile button.
     - **Directional Sunlit Amber Connector:** Warm amber-soft medallion arrow linking `FIRST → THEN`.
     - **`THEN` Card (`--color-amber-soft`, `#FCEBC8`):** Warm honey-amber framing + **72×72px custom SVG illustration** (or `reward-star.svg` on final step) + `"Next up"` preview + warm ivory star reward pill.
   - Bottom strip inside tray: Connected **Classroom Progress Trail** pills with sage checkmarks.
3. **`Teacher` & `Admin` Shells (`/teacher/*`, `/admin/*`) — Editorial Botanical Notebook:**
   - Grounded **`248px` Deep Botanical Teal (`--color-rail`) Navigation Rail** with warm ivory brand lockup, crisp warm-ivory active route pill (`bg-[var(--color-surface)] text-[var(--color-primary-text)]`), elevated account summary box, Calm Mode switch, and Sign Out button.
   - Content pane sits on warm parchment (`--color-canvas`) with crisp warm-ivory (`--color-surface`) filter bars, **color-coded KPI stat cards** (each carrying a matching tinted icon medallion: teal Accuracy, amber Completion Time, sage Completed, sky Feedback p95 — full borders, never one-sided border stripes), and warm-oat (`--color-surface-muted`) sticky table headers.

---

## 6. Shared Component & Screen Specifications (`ARCHITECTURE.md` Alignment)

### 6.1 Child Tablet Workspace (`/child/*`)
- **Top Strip (`76px` min-height):** Warm oat (`--color-surface-muted`) with Kraft bottom divider. Left: Botanical teal book emblem + `"Bijak PPDK"` + learner pill on home, OR `>=64px` `"Home"` button on sub-pages. Right: `SyncStatusBadge`, `CalmModeToggle`, sunlit-amber Star total pill, and Settings pill. Zero multi-level menus.
- **`FirstThenBoard.tsx` (`VisualSchedule`):** Uses custom storybook SVGs (`activity-sound.svg`, `activity-daily.svg`, `activity-money.svg`, `activity-emotion.svg`, `activity-sorting.svg`, `reward-star.svg`) and auto-advances on completion; warm sage all-done card with `reward-star.svg` when finished.
- **`GentleFeedbackBanner.tsx`:** Fixed `min-height: 72px` zero-CLS slot (`role="status" aria-live="polite"`). Terracotta-soft on retry/hint, sage-soft on correct. Strictly bans `"Wrong"` and `--color-danger`.
- **`HearItAgainButton.tsx`:** `>=64px`, `--color-sky` fill with warm ivory text (`"Hear It Again"`); switches to `--color-sky-soft` + `3px solid var(--color-sky)` + `"Playing..."` while active.
- **`CalmModeToggle.tsx` & `PreferencesPage.tsx`:** `CalmModeToggle` uses `role="switch" aria-checked`, `>=48px` height, visible label. `PreferencesPage` opens with a botanical-teal header band above unified warm-ivory switch panel (`>=64px` switches) and 3 discrete `>=64px` Voice Speed buttons (`Slow 0.7×`, `Normal 0.9×`, `Fast 1.1×`).
- **`SyncStatusBadge.tsx`:** 4 icon+text pill states (`Online`, `Offline · Saved on tablet`, `Sync Now (N)` button, `Will retry sync`).
- **`RewardCelebration.tsx` & `RewardsPage.tsx`:** Celebration card with `reward-star.svg` (static & silent in Calm Mode). `RewardsPage` opens with a rich sunlit-amber & botanical-teal Star Banner featuring `reward-star.svg` above a 2–3 column shelf distinguishing **Earned** (warm ivory + category-tinted emblem + date) vs **Locked** (warm oat dashed outline + `"Complete activities to unlock"`).
- **`LatencyHud.tsx` (`?debugLatency=1`):** Fixed bottom-right compact mono pill (`pointer-events: none`, `tabular-nums`), shown ONLY when `?debugLatency=1` is present.

### 6.2 Authentication (`LoginPage.tsx`)
- Split Storybook Classroom entrance (`max-w-[980px]`, §5.5.1) with labelled `Username` & `Password` inputs (`>=48px`), `>=48px` password visibility toggle, `>=56px` Sign In CTA, accessible `role="alert"` auth error box (`--color-danger-soft` / `--color-danger-text`), and color-coded Quick Demo Role Access tiles in mock mode.

### 6.3 Teacher & Admin Workspace (`/teacher/*`, `/admin/*`)
- **KPI Summary Cards (`TeacherDashboardPage`):** Warm ivory cards with matching semantic icon medallions (`primary-soft`, `amber-soft`, `sage-soft`, `sky-soft`), large `tabular-nums` metrics, and concise labels.
- **Filter Toolbar & Report Exports (`TeacherDashboardPage`, `ReportsPage`):** Horizontal wrapping toolbar on warm ivory surface with `>=48px` `<select>` controls and paired `Export PDF` (`--color-primary`) + `Export CSV` (secondary) buttons.
- **Tables (`StudentDetailPage`, `AdminUsersPage`, `AdminAuditLogsPage`):** Semantic `<table>` with `scope="col"` sticky warm-oat header (`--color-surface-muted`), `--color-border-decorative` dividers, `overflow-x: auto`, and `>=48px` action controls.
- **Visual Schedule Reordering (`AssignmentsPage`):** Accessible `Move Up` / `Move Down` (`>=48×48px`) and soft-danger `Remove` buttons (zero fragile drag-and-drop).
- **Role & `AuditLog` Badges (Icon + Text + Verified AAA Pairs):**

| Category / Value | Fill (`*-soft`) | Text (`*-text`) | Icon (`lucide-react`) |
|---|---|---|---|
| `CHILD` role | `--color-sky-soft` | `--color-sky-text` | `Smile` |
| `TEACHER` role | `--color-primary-soft` | `--color-primary-text` | `GraduationCap` |
| `ADMIN` role | `--color-amber-soft` | `--color-amber-text` | `Shield` |
| `LOGIN_SUCCESS`, `OFFLINE_SYNC_COMPLETED` | `--color-sage-soft` | `--color-sage-text` | `CheckCircle2` |
| `ACTIVITY_ASSIGNED`, `SCHEDULE_REORDERED`, `NOTE_CREATED`, `REWARD_MANAGED`, `REPORT_EXPORTED` | `--color-sky-soft` | `--color-sky-text` | `FileText` |
| `ROLE_UPDATED`, `USER_CREATED` | `--color-amber-soft` | `--color-amber-text` | `UserCog` |
| `ACCESS_DENIED`, `LOGIN_FAILED` *(Admin UI only)* | `--color-danger-soft` | `--color-danger-text` | `ShieldAlert` |

- **Mandatory List States (`AGENTS.md` #18):** Every Teacher/Admin list or table renders explicit **Loading** (static warm-oat skeleton blocks), **Empty** (centred icon + plain explanation + recovery CTA), and **Error** (`--color-danger-soft` / `--color-danger-text` alert with `>=48px` `Retry` button).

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

- **Child Activity & Entry Illustrations (`frontend/public/illustrations/`):** Friendly, flat custom storybook SVGs with consistent warm ink strokes (`#1D292B`, `2px–2.5px`) and nature fills. **Never use raw system emoji** in UI chrome or activity cards. Shipped baseline motifs:
  - `classroom-hero.svg` (Login storybook classroom tabletop scene)
  - `activity-sound.svg` (Singing bluebird & wooden music bars — `SOUND_MATCHING`)
  - `activity-daily.svg` (Morning mug, toothbrush & clean bubbles — `DAILY_LIVING`)
  - `activity-money.svg` (Woven basket & Malaysian Ringgit coins/note — `MONEY_SHOPPING`)
  - `activity-emotion.svg` (Friendly smiling sun-face tile — `EMOTION_MATCHING`)
  - `activity-sorting.svg` (Wooden Montessori shape-sorter blocks — `COLOUR_SHAPE_SORTING`)
  - `reward-star.svg` (Sunlit gold star medallion with botanical leaves — Rewards & `THEN` card)
- **Red-Object Storybook Guard (`AGENTS.md` #9):** `--color-danger` (`#B42318`) is strictly banned from Child UI chrome and feedback. Red objects *inside* activity illustrations (e.g., an RM10 note or red circle in *Colour & Shape Sorting*) must use muted storybook crimson/terracotta fills (`#C44D4D` / `#B6543A`) and never resemble an error alert.
- **UI Chrome Icons:** `lucide-react` (`strokeWidth={2.25}`, `18–24px`) with `aria-hidden="true"` when paired with visible text.
- **Audio Clips (`frontend/public/audio/`):** Lightweight preloaded `.wav`/`.mp3` files (`<100KB` each) or Web Audio synthesis fallback, precached by Workbox and decoded into memory `AudioBuffer`s on activity mount for `<100ms` playback.
