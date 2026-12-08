import { Navigate, Route, Routes, useNavigate, useParams } from "react-router";
import { AuthProvider } from "./lib/authContext";
import { PreferencesProvider } from "./lib/preferencesContext";
import { ChildHomePage } from "./pages/child/ChildHomePage";
import { ChildLayout } from "./pages/child/ChildLayout";
import { PreferencesPage } from "./pages/child/PreferencesPage";
import { RewardsPage } from "./pages/child/RewardsPage";
import { Button } from "./ui_components/Button";

// shortcut: calm placeholder until Wave 3 ActivityRunnerPage + 4 plugins replace this route
function ActivityComingSoonPlaceholder() {
  const { slug } = useParams();
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="activity-placeholder-title"
      className="mx-auto max-w-[640px] rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)]"
    >
      <h1
        id="activity-placeholder-title"
        className="font-child text-[1.5rem] font-semibold text-[var(--color-ink)]"
      >
        Activity Ready Soon
      </h1>
      <p className="mt-2 font-child text-base text-[var(--color-ink-muted)]">
        Selected activity:{" "}
        <span className="font-semibold text-[var(--color-ink)]">{slug ?? "activity"}</span>.
        Interactive activity plugins arrive in Wave 3.
      </p>
      <div className="mt-6 flex justify-center">
        <Button size="child" variant="primary" onClick={() => navigate("/child")}>
          Back to Board
        </Button>
      </div>
    </section>
  );
}

export function App() {
  return (
    <AuthProvider>
      <PreferencesProvider>
        <Routes>
          <Route path="/child" element={<ChildLayout />}>
            <Route index element={<ChildHomePage />} />
            <Route path="preferences" element={<PreferencesPage />} />
            <Route path="rewards" element={<RewardsPage />} />
            <Route path="activity/:slug" element={<ActivityComingSoonPlaceholder />} />
          </Route>
          <Route path="*" element={<Navigate to="/child" replace />} />
        </Routes>
      </PreferencesProvider>
    </AuthProvider>
  );
}
