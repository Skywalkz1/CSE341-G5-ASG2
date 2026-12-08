import { Route, Routes } from "react-router";

function WelcomeCanvas() {
  return (
    <section
      aria-labelledby="app-title"
      className="mx-auto max-w-[var(--canvas-child-max)] rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-8 shadow-[var(--shadow-card)] transition-colors"
    >
      <h1
        id="app-title"
        className="font-display text-[1.75rem] font-bold leading-[1.3] text-[var(--color-ink)]"
      >
        Bijak PPDK
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[var(--color-ink-muted)]">
        Warm Classroom Storybook learning workspace for PPDK USM.
      </p>
    </section>
  );
}

export function App() {
  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="border-b border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)]">
        <div className="mx-auto flex min-h-[var(--topbar-height)] max-w-[var(--canvas-dashboard-max)] items-center justify-between px-6">
          <span className="font-display text-lg font-bold text-[var(--color-primary-text)]">
            Bijak PPDK
          </span>
          <nav aria-label="Primary" />
        </div>
      </header>

      <main id="main-content" className="px-6 py-10">
        <Routes>
          <Route path="*" element={<WelcomeCanvas />} />
        </Routes>
      </main>
    </div>
  );
}
