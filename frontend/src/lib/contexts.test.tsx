import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { AuthProvider, useAuth } from "./authContext";
import { createLatencyProbe } from "./latencyProbe";
import { resetMockApiState } from "./mockApi";
import { PreferencesProvider, usePreferences } from "./preferencesContext";

function Harness() {
  const { user, login } = useAuth();
  const { preferences, toggleCalmMode } = usePreferences();

  return (
    <div>
      <span data-testid="user">{user?.username ?? "none"}</span>
      <span data-testid="calm">{String(preferences.calmMode)}</span>
      <button type="button" onClick={() => void toggleCalmMode()}>
        Toggle Calm
      </button>
      <button type="button" onClick={() => void login("sara_student", "Child@PPDK2026")}>
        Login Sara
      </button>
    </div>
  );
}

describe("authContext, preferencesContext, and latencyProbe", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    resetMockApiState();
    sessionStorage.clear();
    delete document.documentElement.dataset.calmMode;
    vi.restoreAllMocks();
  });

  it("flips html[data-calm-mode] synchronously before patchChildPreferences resolves", async () => {
    let resolvePatch: (() => void) | undefined;
    vi.spyOn(apiClient, "patchChildPreferences").mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePatch = () =>
            resolve({
              preferences: {
                audioInstructions: true,
                textToSpeech: true,
                calmMode: true,
                speechRate: 0.9,
              },
            });
        }),
    );

    render(
      <AuthProvider autoLoginMockChild={false}>
        <PreferencesProvider>
          <Harness />
        </PreferencesProvider>
      </AuthProvider>,
    );

    expect(document.documentElement.dataset.calmMode).toBe("false");

    act(() => {
      screen.getByRole("button", { name: "Toggle Calm" }).click();
    });

    // Must already be "true" before network persistence finishes (AGENTS.md #7)
    expect(document.documentElement.dataset.calmMode).toBe("true");
    expect(screen.getByTestId("calm")).toHaveTextContent("true");

    resolvePatch?.();
  });

  it("applies sara_student pre-enabled calmMode=true immediately on login", async () => {
    render(
      <AuthProvider autoLoginMockChild={false}>
        <PreferencesProvider>
          <Harness />
        </PreferencesProvider>
      </AuthProvider>,
    );

    act(() => {
      screen.getByRole("button", { name: "Login Sara" }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("sara_student");
      expect(document.documentElement.dataset.calmMode).toBe("true");
    });
  });

  it("computes rolling p95 latency accurately and handles empty state", () => {
    const probe = createLatencyProbe();
    expect(probe.getLastMs()).toBeNull();
    expect(probe.getP95Ms()).toBe(0);

    for (let ms = 10; ms <= 29; ms += 1) {
      probe.recordSample(ms);
    }

    expect(probe.getSamples()).toHaveLength(20);
    expect(probe.getLastMs()).toBe(29);
    expect(probe.getP95Ms()).toBe(28);

    probe.reset();
    expect(probe.getSamples()).toHaveLength(0);
    expect(probe.getLastMs()).toBeNull();
    expect(probe.getP95Ms()).toBe(0);
  });
});
