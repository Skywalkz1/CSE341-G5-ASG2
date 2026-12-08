import { AlertCircle, BookOpen, Eye, EyeOff, GraduationCap, Shield, Smile } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { ApiError, isMockApiEnabled } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { usePreferences } from "../../lib/preferencesContext";
import { Button } from "../../ui_components/Button";
import { CalmModeToggle } from "../../ui_components/CalmModeToggle";
import { getRoleHomePath } from "../RoleGuard";

const DEMO_ACCOUNTS = [
  {
    username: "adam_student",
    password: "Child@PPDK2026",
    label: "Adam",
    detail: "Child · Standard",
    icon: Smile,
    badgeClass: "bg-[var(--color-sky-soft)] text-[var(--color-sky-text)] border-[var(--color-sky)]",
  },
  {
    username: "sara_student",
    password: "Child@PPDK2026",
    label: "Sara",
    detail: "Child · Calm Mode",
    icon: Smile,
    badgeClass: "bg-[var(--color-sky-soft)] text-[var(--color-sky-text)] border-[var(--color-sky)]",
  },
  {
    username: "cikgu_amina",
    password: "Teacher@PPDK2026",
    label: "Cikgu Amina",
    detail: "Teacher",
    icon: GraduationCap,
    badgeClass:
      "bg-[var(--color-primary-soft)] text-[var(--color-primary-text)] border-[var(--color-primary)]",
  },
  {
    username: "admin_ppdk",
    password: "Admin@PPDK2026",
    label: "Admin PPDK",
    detail: "Admin",
    icon: Shield,
    badgeClass:
      "bg-[var(--color-amber-soft)] text-[var(--color-amber-text)] border-[var(--color-amber)]",
  },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const { preferences, toggleCalmMode } = usePreferences();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const performLogin = async (u: string, p: string) => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const signedIn = await login(u.trim(), p);
      navigate(getRoleHomePath(signedIn.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Could not sign in right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setErrorMessage("Please enter both your username and password.");
      return;
    }
    void performLogin(username, password);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="border-b-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)]">
        <div className="mx-auto flex min-h-[var(--topbar-height)] max-w-[var(--canvas-dashboard-max)] items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-input)] bg-[var(--color-primary)] text-[var(--color-on-accent)]">
              <BookOpen size={20} strokeWidth={2.25} aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-[var(--color-primary-text)]">
              Bijak PPDK · USM
            </span>
          </div>
          <nav aria-label="Display preferences">
            <CalmModeToggle
              calmMode={preferences.calmMode}
              onToggle={() => void toggleCalmMode()}
            />
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex flex-1 items-center justify-center px-5 py-10">
        <section
          aria-labelledby="login-heading"
          className="w-full max-w-[468px] rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-card)] transition-colors sm:p-8"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-button)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]">
              <BookOpen size={24} strokeWidth={2.25} aria-hidden="true" />
            </div>
            <div>
              <h1
                id="login-heading"
                className="font-display text-[1.75rem] font-bold leading-[1.2] text-[var(--color-ink)]"
              >
                Bijak PPDK
              </h1>
              <p className="mt-0.5 text-sm text-[var(--color-ink-muted)]">
                PPDK USM Digital Learning Platform
              </p>
            </div>
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-[var(--radius-input)] border-2 border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-4 py-3 text-sm font-semibold text-[var(--color-danger-text)]"
            >
              <AlertCircle
                size={18}
                strokeWidth={2.25}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-semibold text-[var(--color-ink)]"
              >
                Username
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. adam_student or cikgu_amina"
                className="mt-1.5 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3.5 py-2.5 text-base text-[var(--color-ink)]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[var(--color-ink)]"
              >
                Password
              </label>
              <div className="mt-1.5 flex items-stretch gap-2">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="min-h-[48px] flex-1 rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3.5 py-2.5 text-base text-[var(--color-ink)]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="child-interactive inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]"
                >
                  {showPassword ? (
                    <EyeOff size={20} strokeWidth={2.25} aria-hidden="true" />
                  ) : (
                    <Eye size={20} strokeWidth={2.25} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="mt-2 min-h-[56px] w-full text-base"
              loading={submitting}
              loadingLabel="Signing in..."
            >
              Sign In
            </Button>
          </form>

          {isMockApiEnabled() ? (
            <div className="mt-7 border-t border-[var(--color-border-decorative)] pt-5">
              <p className="text-sm font-semibold text-[var(--color-ink)]">
                Quick Demo Role Access
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                Inspect every role immediately using seeded local mock data.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((acct) => {
                  const Icon = acct.icon;
                  return (
                    <button
                      key={acct.username}
                      type="button"
                      disabled={submitting}
                      onClick={() => void performLogin(acct.username, acct.password)}
                      className="child-interactive flex min-h-[56px] items-center gap-3 rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-input)] border ${acct.badgeClass}`}
                      >
                        <Icon size={18} strokeWidth={2.25} aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[var(--color-ink)]">
                          {acct.label}
                        </span>
                        <span className="block truncate text-xs text-[var(--color-ink-muted)]">
                          {acct.detail}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
