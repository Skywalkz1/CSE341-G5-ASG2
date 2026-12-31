import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../App";
import { apiClient, setAuthToken } from "../../lib/apiClient";
import { mockApi, resetMockApiState } from "../../lib/mockApi";

async function seedTeacherSession() {
  const res = await mockApi.login({ username: "cikgu_amina", password: "Teacher@PPDK2026" });
  setAuthToken(res.token);
  sessionStorage.setItem("bijak_ppdk_session_token", res.token);
}

describe("Teacher Clinical Notebook workspace", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  beforeEach(async () => {
    resetMockApiState();
    sessionStorage.clear();
    await seedTeacherSession();
  });

  it("renders TeacherDashboardPage KPIs, student filters, and error recovery with Retry", async () => {
    const spy = vi
      .spyOn(apiClient, "getTeacherAnalytics")
      .mockRejectedValueOnce(new Error("Network offline"));

    render(
      <MemoryRouter initialEntries={["/teacher"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /Class Overview/i }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    spy.mockRestore();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));

    expect(await screen.findByText(/Avg Accuracy/i)).toBeInTheDocument();
    expect(screen.getByText(/Avg Completion Time/i)).toBeInTheDocument();
    expect(screen.getByText(/App Response Speed/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Date Range/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /Activity Performance Breakdown/i }),
    ).toBeInTheDocument();
  });

  it("reorders visual schedule assignments using Move Up / Move Down buttons on AssignmentsPage", async () => {
    const reorderSpy = vi.spyOn(apiClient, "reorderSchedule");

    render(
      <MemoryRouter initialEntries={["/teacher/assignments"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /Activity Assignments/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/queued · .* completed/i)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/already queued/i);
    expect(screen.getByRole("button", { name: /Add to Board/i })).toBeDisabled();

    const moveDownButtons = await screen.findAllByRole("button", { name: /Move Down/i });
    fireEvent.click(moveDownButtons[0]!);

    await waitFor(() => {
      expect(reorderSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("adds timestamped observation notes on StudentDetailPage", async () => {
    render(
      <MemoryRouter initialEntries={["/teacher/students/33333333-3333-4333-9333-333333333331"]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { level: 1, name: /Adam/i })).toBeInTheDocument();
    const textarea = screen.getByLabelText(/New observation note/i);
    fireEvent.change(textarea, { target: { value: "Great focus during Sound Matching today." } });
    fireEvent.click(screen.getByRole("button", { name: /Save Note/i }));

    expect(await screen.findByText("Great focus during Sound Matching today.")).toBeInTheDocument();
  });

  it("triggers PDF/CSV exports on ReportsPage and awards rewards on ManageRewardsPage", async () => {
    const exportSpy = vi.spyOn(apiClient, "exportReport");
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const origCreateUrl = URL.createObjectURL;
    const origRevokeUrl = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => "blob:mock-report");
    URL.revokeObjectURL = vi.fn();

    try {
      render(
        <MemoryRouter initialEntries={["/teacher/reports"]}>
          <App />
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole("heading", { level: 1, name: /Progress Reports/i }),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: /Export PDF/i }));
      await waitFor(() => {
        expect(exportSpy).toHaveBeenCalledWith(expect.objectContaining({ format: "PDF" }));
        expect(clickSpy).toHaveBeenCalled();
      });

      cleanup();
      render(
        <MemoryRouter initialEntries={["/teacher/rewards"]}>
          <App />
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole("heading", { level: 1, name: /Manage Rewards/i }),
      ).toBeInTheDocument();
      fireEvent.click(await screen.findByRole("button", { name: /Award Reward/i }));
      expect(await screen.findByRole("status")).toHaveTextContent(/Awarded/i);
    } finally {
      URL.createObjectURL = origCreateUrl;
      URL.revokeObjectURL = origRevokeUrl;
    }
  });
});
