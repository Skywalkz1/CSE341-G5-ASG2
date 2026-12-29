import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as registryModule from "../../activities/registry";
import type { ActivityPlugin } from "../../activities/types";
import { apiClient, setAuthToken } from "../../lib/apiClient";
import { AuthProvider } from "../../lib/authContext";
import { mockApi, resetMockApiState } from "../../lib/mockApi";
import { PreferencesProvider } from "../../lib/preferencesContext";
import { ActivityRunnerPage } from "./ActivityRunnerPage";
import runnerSource from "./ActivityRunnerPage.tsx?raw";
import { ChildLayout } from "./ChildLayout";

describe("ActivityRunnerPage (100% plugin-agnostic host)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  beforeEach(async () => {
    resetMockApiState();
    sessionStorage.clear();
    const res = await mockApi.login({ username: "adam_student", password: "Child@PPDK2026" });
    setAuthToken(res.token);
    sessionStorage.setItem("bijak_ppdk_session_token", res.token);
  });

  it("contains zero hardcoded activity slug branches (AGENTS.md #5)", () => {
    const slugs = [
      "sound-matching",
      "daily-living",
      "money-shopping",
      "emotion-matching",
      "colour-shape-sorting",
    ];
    for (const slug of slugs) {
      expect(runnerSource).not.toContain(slug);
    }
  });

  it("renders a polished unregistered-plugin shell with HearItAgainButton and GentleFeedbackBanner", async () => {
    vi.spyOn(registryModule, "getActivityPlugin").mockReturnValue(undefined);

    render(
      <MemoryRouter initialEntries={["/child/activity/sound-matching?difficulty=EASY"]}>
        <AuthProvider autoLoginMockChild={false}>
          <PreferencesProvider>
            <Routes>
              <Route path="/child" element={<ChildLayout />}>
                <Route path="activity/:slug" element={<ActivityRunnerPage />} />
              </Route>
            </Routes>
          </PreferencesProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sound Matching" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Hear It Again/i })).toBeInTheDocument();
    expect(within(screen.getByRole("main")).getByRole("status")).toBeInTheDocument();
    expect(screen.getByText(/frontend\/src\/activities\/sound-matching/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Back to Board/i })).toBeInTheDocument();
  });

  it("mounts registered ActivityPlugin, shows LatencyHud only with ?debugLatency=1, and submits UUIDv4 progress on complete", async () => {
    const submitSpy = vi.spyOn(apiClient, "submitProgress");
    const mockPlugin: ActivityPlugin = {
      slug: "demo-plugin",
      activityType: "SOUND_MATCHING",
      title: "Demo Plugin",
      description: "Plugin contract test",
      defaultPoints: 10,
      preloadAssets: [],
      evaluate: () => ({ correct: true }),
      launch: ({ onInteractionLatency, onComplete }) => (
        <div>
          <button
            type="button"
            onClick={() => {
              onInteractionLatency(14.5);
              onComplete({
                correct: true,
                isActivityComplete: true,
                score: 100,
                accuracyPct: 100,
                attemptsCount: 1,
                durationMs: 12000,
                feedbackLatencyP95Ms: 14.5,
              });
            }}
          >
            Finish Demo
          </button>
        </div>
      ),
    };

    vi.spyOn(registryModule, "getActivityPlugin").mockImplementation((slug) =>
      slug === "sound-matching" ? mockPlugin : undefined,
    );

    render(
      <MemoryRouter
        initialEntries={["/child/activity/sound-matching?difficulty=EASY&debugLatency=1"]}
      >
        <AuthProvider autoLoginMockChild={false}>
          <PreferencesProvider>
            <Routes>
              <Route path="/child" element={<ChildLayout />}>
                <Route path="activity/:slug" element={<ActivityRunnerPage />} />
              </Route>
            </Routes>
          </PreferencesProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const finishBtn = await screen.findByRole("button", { name: "Finish Demo" });
    expect(screen.getByTestId("latency-hud")).toBeInTheDocument();

    fireEvent.click(finishBtn);

    expect(await screen.findByText(/Well done! You earned a Gold Star/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledTimes(1);
    });
    const callArg = submitSpy.mock.calls[0]![0];
    expect(callArg.clientRecordId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
