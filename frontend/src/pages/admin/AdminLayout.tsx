import { BookOpen, LogOut, Menu, ScrollText, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../lib/authContext";
import { usePreferences } from "../../lib/preferencesContext";
import { Button } from "../../ui_components/Button";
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
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-accent)]"
                  : "border-transparent text-[var(--color-ink)] hover:border-[var(--color-border-decorative)] hover:bg-[var(--color-surface)]",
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

      <aside className="hidden border-r-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] lg:flex lg:flex-col lg:justify-between">
        <div className="p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-input)] bg-[var(--color-primary)] text-[var(--color-on-accent)]">
              <BookOpen size={20} strokeWidth={2.25} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-bold leading-tight text-[var(--color-primary-text)]">
                Bijak PPDK
              </p>
              <p className="text-xs font-medium text-[var(--color-ink-muted)]">Admin Console</p>
            </div>
          </div>

          <nav aria-label="Admin navigation" className="mt-7">
            {renderNavItems()}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[var(--color-border-decorative)] p-5">
          {user ? (
            <div className="rounded-[var(--radius-input)] border border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-3">
              <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
                {user.fullName}
              </p>
              <p className="mt-0.5 truncate font-mono text-xs text-[var(--color-ink-muted)]">
                @{user.username}
              </p>
              <div className="mt-2">
                <RoleBadge role={user.role} />
              </div>
            </div>
          ) : null}

          <CalmModeToggle
            calmMode={preferences.calmMode}
            onToggle={() => void toggleCalmMode()}
            className="w-full justify-start"
          />

          <Button
            variant="secondary"
            size="floor"
            className="w-full justify-start"
            onClick={() => void handleSignOut()}
          >
            <LogOut size={18} strokeWidth={2.25} aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-[var(--z-topbar)] border-b-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] lg:hidden">
          <div className="flex min-h-[var(--topbar-height)] items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open admin menu"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)]"
              >
                <Menu size={22} strokeWidth={2.25} aria-hidden="true" />
              </button>
              <span className="font-display text-lg font-bold text-[var(--color-primary-text)]">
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
              className="fixed inset-0 bg-[var(--color-ink)]/35"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Admin menu"
              className="relative z-10 flex w-[280px] max-w-[85vw] flex-col justify-between border-r-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold text-[var(--color-primary-text)]">
                    Admin Menu
                  </span>
                  <button
                    type="button"
                    aria-label="Close admin menu"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)]"
                  >
                    <X size={20} strokeWidth={2.25} aria-hidden="true" />
                  </button>
                </div>
                <nav aria-label="Admin drawer navigation" className="mt-5">
                  {renderNavItems()}
                </nav>
              </div>
              <Button
                variant="secondary"
                size="floor"
                className="w-full"
                onClick={() => void handleSignOut()}
              >
                <LogOut size={18} strokeWidth={2.25} aria-hidden="true" />
                Sign Out
              </Button>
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
