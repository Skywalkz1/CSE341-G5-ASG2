import { BookOpen, LogOut, Menu, ScrollText, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../lib/authContext";
import { usePreferences } from "../../lib/preferencesContext";
import { CalmModeToggle } from "../../ui_components/CalmModeToggle";
import { RoleBadge } from "../WorkspaceStates";

const ADMIN_NAV = [
  { to: "/admin/users", label: "User Directory", icon: Users },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
] as const;

export function AdminLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { preferences, toggleCalmMode } = usePreferences();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const handleSignOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const renderNavItems = () => (
    <ul className="space-y-1.5">
      {ADMIN_NAV.map((item) => {
        const isActive = pathname.startsWith(item.to);
        const Icon = item.icon;
        return (
          <li key={item.to}>
            <Link
              to={item.to}
              aria-current={isActive ? "page" : undefined}
              className={[
                "flex min-h-[48px] items-center gap-3 rounded-[var(--radius-input)] border-2 px-3.5 py-2.5 text-sm font-semibold no-underline transition-colors",
                isActive
                  ? "border-[var(--color-surface)] bg-[var(--color-surface)] text-[var(--color-primary-text)] shadow-[var(--shadow-card)]"
                  : "border-transparent text-[var(--color-rail-ink)] hover:bg-[var(--color-rail-surface)]",
              ].join(" ")}
            >
              <Icon size={20} strokeWidth={2.25} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)] lg:grid lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <aside className="hidden bg-[var(--color-rail)] text-[var(--color-rail-ink)] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-between lg:overflow-y-auto">
        <div className="p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] text-[var(--color-amber-text)]">
              <BookOpen size={21} strokeWidth={2.25} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-extrabold leading-tight text-[var(--color-rail-ink)]">
                Bijak PPDK
              </p>
              <p className="text-xs font-medium text-[var(--color-rail-ink-muted)]">
                Admin Console
              </p>
            </div>
          </div>

          <nav aria-label="Admin navigation" className="mt-7">
            {renderNavItems()}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[var(--color-rail-surface)] p-5">
          {user ? (
            <div className="rounded-[var(--radius-input)] bg-[var(--color-rail-surface)] p-3.5">
              <p className="truncate text-sm font-bold text-[var(--color-rail-ink)]">
                {user.fullName}
              </p>
              <p className="mt-0.5 truncate font-mono text-xs text-[var(--color-rail-ink-muted)]">
                @{user.username}
              </p>
              <div className="mt-2.5">
                <RoleBadge role={user.role} />
              </div>
            </div>
          ) : null}

          <CalmModeToggle
            calmMode={preferences.calmMode}
            onToggle={() => void toggleCalmMode()}
            className="w-full justify-start"
          />

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="child-interactive inline-flex min-h-[48px] w-full items-center gap-2.5 rounded-[var(--radius-button)] border-2 border-[var(--color-rail-surface)] bg-[var(--color-rail-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-rail-ink)] transition-colors hover:border-[var(--color-rail-ink)]"
          >
            <LogOut size={18} strokeWidth={2.25} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-[var(--z-topbar)] bg-[var(--color-rail)] text-[var(--color-rail-ink)] lg:hidden">
          <div className="flex min-h-[var(--topbar-height)] items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open admin menu"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--radius-input)] border-2 border-[var(--color-rail-surface)] bg-[var(--color-rail-surface)] text-[var(--color-rail-ink)]"
              >
                <Menu size={22} strokeWidth={2.25} aria-hidden="true" />
              </button>
              <span className="font-display text-lg font-extrabold text-[var(--color-rail-ink)]">
                Admin Console
              </span>
            </div>
            <CalmModeToggle
              calmMode={preferences.calmMode}
              onToggle={() => void toggleCalmMode()}
            />
          </div>
        </header>

        {drawerOpen ? (
          <div className="fixed inset-0 z-[var(--z-drawer)] flex lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[var(--color-ink)]/45"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Admin menu"
              className="relative z-10 flex w-[280px] max-w-[85vw] flex-col justify-between bg-[var(--color-rail)] p-5 text-[var(--color-rail-ink)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-extrabold text-[var(--color-rail-ink)]">
                    Admin Menu
                  </span>
                  <button
                    type="button"
                    aria-label="Close admin menu"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--radius-input)] border-2 border-[var(--color-rail-surface)] bg-[var(--color-rail-surface)] text-[var(--color-rail-ink)]"
                  >
                    <X size={20} strokeWidth={2.25} aria-hidden="true" />
                  </button>
                </div>
                <nav aria-label="Admin drawer navigation" className="mt-5">
                  {renderNavItems()}
                </nav>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="child-interactive inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[var(--radius-button)] border-2 border-[var(--color-rail-surface)] bg-[var(--color-rail-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-rail-ink)]"
              >
                <LogOut size={18} strokeWidth={2.25} aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>
        ) : null}

        <main
          id="main-content"
          className="mx-auto w-full max-w-[var(--canvas-dashboard-max)] flex-1 px-5 py-7 sm:px-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
