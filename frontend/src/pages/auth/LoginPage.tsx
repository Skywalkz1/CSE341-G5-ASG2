import {
  AlertCircle,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Leaf,
  ListChecks,
  Shield,
  Smile,
  UserPlus,
  Volume2,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { ApiError, isMockApiEnabled } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { gsap, useGSAP } from "../../lib/gsap";
import { usePreferences } from "../../lib/preferencesContext";
import { useMotionAllowed } from "../../lib/useMotionAllowed";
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
    tileClass:
      "bg-[var(--color-sky-soft)] border-[var(--color-sky)] hover:bg-[var(--color-surface)]",
    badgeClass: "bg-[var(--color-surface)] text-[var(--color-sky-text)] border-[var(--color-sky)]",
  },
  {
    username: "sara_student",
    password: "Child@PPDK2026",
    label: "Sara",
    detail: "Child · Calm",
    icon: Smile,
    tileClass:
      "bg-[var(--color-sage-soft)] border-[var(--color-sage)] hover:bg-[var(--color-surface)]",
    badgeClass:
      "bg-[var(--color-surface)] text-[var(--color-sage-text)] border-[var(--color-sage)]",
  },
  {
    username: "cikgu_amina",
    password: "Teacher@PPDK2026",
    label: "Cikgu Amina",
    detail: "Teacher",
    icon: GraduationCap,
    tileClass:
      "bg-[var(--color-primary-soft)] border-[var(--color-primary)] hover:bg-[var(--color-surface)]",
    badgeClass:
      "bg-[var(--color-surface)] text-[var(--color-primary-text)] border-[var(--color-primary)]",
  },
  {
    username: "admin_ppdk",
    password: "Admin@PPDK2026",
    label: "Admin PPDK",
    detail: "Admin",
    icon: Shield,
    tileClass:
      "bg-[var(--color-amber-soft)] border-[var(--color-amber)] hover:bg-[var(--color-surface)]",
    badgeClass:
      "bg-[var(--color-surface)] text-[var(--color-amber-text)] border-[var(--color-amber)]",
  },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const { user, login, register } = useAuth();
  const { preferences, toggleCalmMode } = usePreferences();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const motionAllowed = useMotionAllowed();
  const isSignedIn = Boolean(user);

  useGSAP(
    () => {
      if (!motionAllowed || isSignedIn) return;

      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
      tl.addLabel("intro")
        .from(
          "[data-gsap='login-showcase']",
          {
            y: 14,
            autoAlpha: 0.01,
            duration: 0.45,
            clearProps: "transform,opacity,visibility",
          },
          "intro",
        )
        .from(
          "[data-gsap='login-hero-art']",
          {
            y: 10,
            scale: 0.96,
            autoAlpha: 0.01,
            duration: 0.45,
            clearProps: "opacity,visibility",
          },
          "intro+=0.12",
        )
        .from(
          "[data-gsap='login-badge']",
          {
            y: 10,
            autoAlpha: 0.01,
            duration: 0.35,
            stagger: 0.07,
            clearProps: "transform,opacity,visibility",
          },
          "intro+=0.22",
        )
        .from(
          "[data-gsap='login-card']",
          {
            y: 14,
            autoAlpha: 0.01,
            duration: 0.45,
            clearProps: "transform,opacity,visibility",
          },
          "intro+=0.1",
        );

      if (isMockApiEnabled()) {
        tl.from(
          "[data-gsap='login-demo-tile']",
          {
            y: 10,
            scale: 0.97,
            autoAlpha: 0.01,
            duration: 0.32,
            stagger: 0.05,
            clearProps: "transform,opacity,visibility",
          },
          "intro+=0.26",
        );
      }

      // Subtle ambient float on hero illustration in Standard Mode only
      tl.to(
        "[data-gsap='login-hero-art']",
        {
          y: -4,
          duration: 3,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        },
        ">",
      );
    },
    { scope: containerRef, dependencies: [motionAllowed, isSignedIn], revertOnUpdate: true },
  );

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const switchMode = (next: "login" | "register") => {
    setMode(next);
    setErrorMessage(null);
    setConfirmPassword("");
  };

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

  const performRegister = async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const created = await register({
        fullName: fullName.trim(),
        username: username.trim(),
        password,
      });
      navigate(getRoleHomePath(created.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Could not create your account right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === "register") {
      if (!fullName.trim() || username.trim().length < 3 || password.length < 8) {
        setErrorMessage(
          "Enter your full name, a username (at least 3 characters), and a password (at least 8 characters).",
        );
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match. Please enter the same password twice.");
        return;
      }
      void performRegister();
      return;
    }

    if (!username.trim() || !password) {
      setErrorMessage("Please enter both your username and password.");
      return;
    }
    void performLogin(username, password);
  };

  return (
    <div
      ref={containerRef}
      className="flex min-h-screen flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]"
    >
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="border-b-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)]">
        <div className="mx-auto flex min-h-[var(--topbar-height)] max-w-[var(--canvas-child-max)] items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-input)] bg-[var(--color-rail)] text-[var(--color-rail-ink)]">
              <BookOpen size={20} strokeWidth={2.25} aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-extrabold text-[var(--color-primary-text)]">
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

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[var(--canvas-child-max)] flex-1 items-center px-5 py-8 sm:px-6 lg:py-10"
      >
        <div className="grid w-full grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
          {/* Left Botanical Storybook Showcase Panel */}
          <aside
            data-gsap="login-showcase"
            aria-label="About Bijak PPDK classroom"
            className="flex flex-col justify-between rounded-[var(--radius-card)] bg-[var(--color-rail)] p-7 text-[var(--color-rail-ink)] shadow-[var(--shadow-card)] sm:p-8"
          >
            <div>
              <h2 className="font-display text-[1.75rem] font-extrabold leading-[1.2] text-[var(--color-rail-ink)] sm:text-[2rem]">
                A warm, calm classroom built for every learner.
              </h2>
              <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-[var(--color-rail-ink-muted)]">
                Sensory-safe interactive activities, First-Then visual boards, and educator progress
                insights crafted for PPDK USM.
              </p>

              <div className="mt-6 flex justify-center">
                <img
                  data-gsap="login-hero-art"
                  src="/illustrations/classroom-hero.svg"
                  alt="Warm classroom tabletop with open storybook, botanical plant, wooden shape blocks, and a gold star"
                  width={360}
                  height={220}
                  className="h-auto w-full max-w-[360px] rounded-[var(--radius-card)]"
                />
              </div>
            </div>

            <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <li
                data-gsap="login-badge"
                className="flex items-center gap-2 rounded-[var(--radius-input)] bg-[var(--color-rail-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--color-rail-ink)]"
              >
                <ListChecks
                  size={16}
                  strokeWidth={2.25}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--color-rail-accent)]"
                />
                <span>First-Then Boards</span>
              </li>
              <li
                data-gsap="login-badge"
                className="flex items-center gap-2 rounded-[var(--radius-input)] bg-[var(--color-rail-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--color-rail-ink)]"
              >
                <Leaf
                  size={16}
                  strokeWidth={2.25}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--color-rail-accent)]"
                />
                <span>1-Tap Calm Mode</span>
              </li>
              <li
                data-gsap="login-badge"
                className="flex items-center gap-2 rounded-[var(--radius-input)] bg-[var(--color-rail-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--color-rail-ink)]"
              >
                <Volume2
                  size={16}
                  strokeWidth={2.25}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--color-rail-accent)]"
                />
                <span>Gentle Audio</span>
              </li>
            </ul>
          </aside>

          {/* Right Warm Ivory Sign-In Card */}
          <section
            data-gsap="login-card"
            aria-labelledby="login-heading"
            className="flex flex-col justify-center rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-card)] transition-colors sm:p-8"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-button)] border-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]">
                <BookOpen size={24} strokeWidth={2.25} aria-hidden="true" />
              </div>
              <div>
                <h1
                  id="login-heading"
                  className="font-display text-[1.75rem] font-extrabold leading-[1.2] text-[var(--color-ink)]"
                >
                  Bijak PPDK
                </h1>
                <p className="mt-0.5 text-sm text-[var(--color-ink-muted)]">
                  {mode === "register"
                    ? "Create a learner account to open your classroom board"
                    : "Sign in to open your classroom board"}
                </p>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Account access mode"
              className="mt-5 grid grid-cols-2 gap-4 rounded-[var(--radius-input)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-canvas)] p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => switchMode("login")}
                className={[
                  "min-h-[48px] rounded-[var(--radius-input)] px-3 text-sm font-bold transition-colors",
                  mode === "login"
                    ? "bg-[var(--color-primary)] text-[var(--color-on-accent)]"
                    : "text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-warm)] hover:text-[var(--color-ink)]",
                ].join(" ")}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => switchMode("register")}
                className={[
                  "inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[var(--radius-input)] px-3 text-sm font-bold transition-colors",
                  mode === "register"
                    ? "bg-[var(--color-primary)] text-[var(--color-on-accent)]"
                    : "text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-warm)] hover:text-[var(--color-ink)]",
                ].join(" ")}
              >
                <UserPlus size={16} strokeWidth={2.25} aria-hidden="true" />
                Sign Up
              </button>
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
              {mode === "register" ? (
                <div>
                  <label
                    htmlFor="register-fullname"
                    className="block text-sm font-semibold text-[var(--color-ink)]"
                  >
                    Full Name
                  </label>
                  <input
                    id="register-fullname"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aisyah"
                    className="mt-1.5 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-base text-[var(--color-ink)]"
                  />
                </div>
              ) : null}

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
                  placeholder={
                    mode === "register"
                      ? "e.g. aisyah_student (min. 3 characters)"
                      : "e.g. adam_student or cikgu_amina"
                  }
                  className="mt-1.5 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-base text-[var(--color-ink)]"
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
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "register" ? "At least 8 characters" : "Enter your password"
                    }
                    className="min-h-[48px] flex-1 rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-base text-[var(--color-ink)]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="child-interactive inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface-warm)] text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]"
                  >
                    {showPassword ? (
                      <EyeOff size={20} strokeWidth={2.25} aria-hidden="true" />
                    ) : (
                      <Eye size={20} strokeWidth={2.25} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {mode === "register" ? (
                <>
                  <div>
                    <label
                      htmlFor="register-confirm-password"
                      className="block text-sm font-semibold text-[var(--color-ink)]"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="register-confirm-password"
                      name="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="mt-1.5 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-base text-[var(--color-ink)]"
                    />
                  </div>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Self-registration creates a Child learner profile. Teacher and Admin accounts
                    are managed by PPDK Admin.
                  </p>
                </>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                className="mt-2 min-h-[56px] w-full text-base"
                loading={submitting}
                loadingLabel={mode === "register" ? "Creating account..." : "Signing in..."}
              >
                {mode === "register" ? "Create Account" : "Sign In"}
              </Button>
            </form>

            {isMockApiEnabled() ? (
              <div className="mt-7 border-t-2 border-[var(--color-border-decorative)] pt-5">
                <p className="text-sm font-bold text-[var(--color-ink)]">Quick Demo Role Access</p>
                <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                  Jump directly into any role using realistic classroom mock data.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {DEMO_ACCOUNTS.map((acct) => {
                    const Icon = acct.icon;
                    return (
                      <button
                        key={acct.username}
                        data-gsap="login-demo-tile"
                        type="button"
                        disabled={submitting}
                        onClick={() => void performLogin(acct.username, acct.password)}
                        className={`child-interactive flex min-h-[56px] items-center gap-2.5 rounded-[var(--radius-input)] border-2 px-2.5 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${acct.tileClass}`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-input)] border ${acct.badgeClass}`}
                        >
                          <Icon size={18} strokeWidth={2.25} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-[var(--color-ink)]">
                            {acct.label}
                          </span>
                          <span className="block truncate text-xs font-medium text-[var(--color-ink-muted)]">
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
        </div>
      </main>
    </div>
  );
}
