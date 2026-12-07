# Visual Rules & Design System — Bijak PPDK ("Warm Classroom Storybook")

> **Purpose:** Single source of truth for UI tokens, typography, sensory-friendly accessibility rules, Calm Mode overrides, and workspace layouts. Every screen in `frontend/pages/`, `frontend/activities/`, and `frontend/ui_components/` MUST use these tokens—never arbitrary hex codes or unverified animations.

---

## 1. Design Philosophy: Warm Classroom Storybook

Bijak PPDK serves **children with special needs (including autistic learners)** on tablets/smartboards alongside **teachers and administrators** on laptops. The design system balances two goals under one calm visual language:

1. **Low Sensory Glare & Predictable Affordances (Child Tablet Workspace):**
   - Warm cream paper backgrounds (`#FAF7F0`) instead of harsh pure-white (`#FFFFFF`) screens that trigger visual fatigue.
   - Tactile Montessori-style rounded cards with clear borders and soft press depth so children immediately recognize what is tappable.
   - Muted nature-inspired accents with **WCAG AA+ contrast** (zero neon colours, zero flashing gradients, zero cluttering sidebars).
   - **Non-Punitive Gentle Feedback:** Never show harsh red `X` marks, buzzing sounds, or the word `"Wrong"`. Use warm terracotta/amber encouragement (`"Almost! Let's try again"`), optional hints, and subtle target enlargement on retry.
2. **Clinical Notebook Clarity (Teacher & Admin Workspace):**
   - Shares the warm-neutral canvas paired with calm deep-teal accents, clean tabular metrics, clear filter controls, and visually distinct navigation so children cannot accidentally open teacher controls.

---

## 2. Design Tokens (`frontend/src/styles/theme.css`)

```css
@import "tailwindcss";

@theme {
  /* Typography */
  --font-child: "Lexend", "Nunito", system-ui, sans-serif;
  --font-display: "Nunito", "Lexend", system-ui, sans-serif;
  --font-dashboard: "Inter", system-ui, sans-serif;

  /* Standard Mode — Surfaces & Text */
  --color-canvas: #FAF7F0;           /* Warm cream paper background */
  --color-surface: #FFFFFF;          /* Primary card surface */
  --color-surface-muted: #F2ECE1;    /* Soft linen tray / First-Then bar */
  --color-ink: #1F2933;              /* Primary text (AAA contrast on cream/white) */
  --color-ink-muted: #52606D;        /* Secondary labels (AA+ contrast) */
  --color-border: #DDD4C4;           /* Standard card border */
  --color-border-strong: #B8AA93;    /* Emphasized / active card border */

  /* Standard Mode — Semantic Nature Accents (WCAG AA on surface / with dark or white text per rule below) */
  --color-primary: #2F6F6D;          /* Calm Deep Teal — primary CTA & Teacher nav */
  --color-primary-hover: #245755;
  --color-sage: #3D7A5E;             /* Gentle Success / Completed step */
  --color-sage-soft: #E6F2EC;        /* Success banner fill */
  --color-sky: #2E6F95;              /* Audio / "Hear It Again" / TTS trigger */
  --color-sky-soft: #E5F1F8;         /* Audio active highlight */
  --color-amber: #C47A1E;            /* Stars, Stickers & "Then" reward highlight */
  --color-amber-soft: #FDF3E1;       /* Reward surface fill */
  --color-terracotta: #B85D43;       /* Gentle retry / hint border (warm, never harsh red) */
  --color-terracotta-soft: #FAECE7;  /* Gentle retry banner fill */
  --color-danger: #B42318;           /* Teacher/Admin auth or destructive errors ONLY — NEVER in Child UI */

  /* Radii & Tactile Depth */
  --radius-card: 20px;
  --radius-button: 16px;
  --radius-pill: 9999px;
  --shadow-card: 0 3px 0 0 #DDD4C4;
  --shadow-tactile: 0 4px 0 0 #245755;

  /* Touch Targets & Motion */
  --touch-floor: 48px;               /* Absolute minimum (A1 Table 2.2: 48x48dp) */
  --touch-child: 64px;               /* Standard child button height/width */
  --touch-option: 88px;              /* Activity answer card minimum height */
  --motion-duration: 180ms;
}
```

---

## 3. Calm Mode Overrides (`[data-calm-mode="true"]`)

When `LearningPreferences.calmMode === true` (or OS `prefers-reduced-motion: reduce`), `preferencesContext.tsx` sets `data-calm-mode="true"` on `<html>`. This MUST immediately take effect with zero reload:

```css
html[data-calm-mode="true"] {
  --color-canvas: #F3F4F2;           /* Low-arousal soft stone */
  --color-surface: #FAFBFA;
  --color-surface-muted: #E6EAE6;
  --color-border: #C9D0C9;
  --color-border-strong: #9BA69D;

  --color-primary: #4A6566;          /* Muted slate-teal */
  --color-primary-hover: #3B5253;
  --color-sage: #557365;
  --color-sage-soft: #E8EEEB;
  --color-sky: #4D6A7D;
  --color-sky-soft: #E8EEF2;
  --color-amber: #8E7756;
  --color-amber-soft: #F2EFE9;
  --color-terracotta: #876A60;
  --color-terracotta-soft: #F0ECEA;

  --shadow-card: none;
  --shadow-tactile: none;
  --motion-duration: 0ms;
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

**Calm Mode Behavioural Rules:**
- Celebration animations (star pulse, sticker pop) become **static, calm confirmation cards**.
- Automatic celebration chimes are **muted** (`AudioEngine.playCelebrationChime()` becomes a no-op).
- Deliberate child-initiated **"Hear It Again"** and TTS playback **remain active** unless the child also toggles `audioInstructions` / `textToSpeech` off.

---

## 4. Typography & Readability Rules

| Context | Font Family | Size & Weight | Line Height |
|---|---|---|---|
| **Child Activity Prompt** | `--font-child` (`Lexend`) | `24px–28px`, `600` | `1.4` |
| **Child Answer Card Label** | `--font-child` (`Lexend`) | `18px–22px`, `600` | `1.3` |
| **Child Button / First-Then** | `--font-child` (`Lexend`) | `18px`, `600` | `1.2` |
| **Teacher/Admin Page Title** | `--font-display` (`Nunito`) | `24px–28px`, `700` | `1.3` |
| **Teacher/Admin Body & Tables** | `--font-dashboard` (`Inter`) | `14px–16px`, `400/500` | `1.5` |

- **Contrast Floor:** Every text/background pair must meet **WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3:1` large text & interactive borders)**. White text `#FFFFFF` is allowed ONLY on dark accents (`--color-primary`, `--color-sage`, `--color-sky`, `--color-danger`); use `--color-ink` (`#1F2933`) on `--color-amber-soft`, `--color-sage-soft`, `--color-sky-soft`, `--color-terracotta-soft`, `--color-canvas`, and `--color-surface`.
- **Focus Visibility:** Every interactive control must show a `3px solid var(--color-sky)` focus ring with `2px` offset (`:focus-visible`).

---

## 5. Workspace Layout Patterns

### 5.1 Child Tablet Workspace (`/child/*`)
- **Top Strip (Compact, Fixed Height):** Back/Home button (`>=56px`), **SyncStatusBadge**, **CalmModeToggle** (`>=48px`), and current Star count pill. No multi-level menus or dense navigation bars.
- **First-Then Task Board (`FirstThenBoard.tsx`):** Prominent horizontal two-slot board (`FIRST: [Current Activity Card]` → `THEN: [Next Activity or Star Reward]`). Automatically shifts forward when an activity finishes.
- **Activity Canvas (`ActivityRunnerPage.tsx`):**
  - Max width `900px`, centred, generous whitespace (`>=24px` padding, `>=16px` grid gaps so children with developing fine motor skills never mis-tap neighbours).
  - Prompt header + large **"Hear It Again"** button (`--color-sky`, `>=64px` height).
  - Answer grid: 2×2 or 1×3 large tactile cards (`min-height: 88px`, `min-width: 120px`).
  - **Gentle Retry Behavior:** On an incorrect tap, display `GentleFeedbackBanner` (`--color-terracotta-soft` surface, `--color-terracotta` border, friendly copy like `"Good try! Listen closely and try once more."`). After 1–2 retries, softly highlight/enlarge the target hint (`scale(1.04)` in Standard Mode or crisp `3px` `--color-sage` border in Calm Mode) without ever locking out the child.

### 5.2 Teacher & Admin Workspace (`/teacher/*`, `/admin/*`)
- Responsive desktop-first shell (`max-width: 1280px`) with a calm left sidebar (`240px`, collapsible on tablet) and warm paper content area.
- **Every list/table view** (Students, Analytics, Notes, Users, Audit Logs) must render explicit **loading**, **empty**, and **error** states.
- Export buttons (`Export PDF`, `Export CSV`) sit prominently on the Analytics/Reports view with clear loading feedback while downloading.

---

## 6. Illustrations, Icons & Audio Assets

- **Child Activity Illustrations:** Use clean, friendly **flat custom SVGs** stored in `frontend/public/illustrations/` (animals, musical instruments, brushing-teeth/daily steps, Malaysian Ringgit coins `RM0.10 / RM0.20 / RM0.50` & notes `RM1 / RM5 / RM10`, clear expressive faces, coloured geometric shapes). **Never use raw system emoji** in UI chrome or activity answer cards—emoji render inconsistently across tablets and look cluttered.
- **UI Chrome Icons:** Use `lucide-react` (`strokeWidth={2.25}`, `20–24px`) for buttons, audio speaker, calm moon/leaf toggle, checkmarks, stars, and dashboard navigation.
- **Audio Clips:** Keep preloaded `.wav`/`.mp3` files under `frontend/public/audio/` lightweight (`<100KB` each) or generated cleanly via Web Audio synthesis fallback so preloading is instant and works offline via Workbox precache.
