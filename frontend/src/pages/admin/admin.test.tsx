import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../App";
import { apiClient, setAuthToken } from "../../lib/apiClient";
import { mockApi, resetMockApiState } from "../../lib/mockApi";

async function seedAdminSession() {
  const res = await mockApi.login({ username: "admin_ppdk", password: "Admin@PPDK2026" });
  setAuthToken(res.token);
  sessionStorage.setItem("bijak_ppdk_session_token", res.token);
}

describe("Admin Clinical Notebook workspace", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  beforeEach(async () => {
    resetMockApiState();
    sessionStorage.clear();
    await seedAdminSession();
  });

  it("lists users, creates a new user, and recovers from API error via Retry on AdminUsersPage", async () => {
    const spy = vi
      .spyOn(apiClient, "getAdminUsers")
      .mockRejectedValueOnce(new Error("Server unavailable"));

    render(
      <MemoryRouter initialEntries={["/admin/users"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /User Directory/i }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    spy.mockRestore();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));

    expect(await screen.findByText("adam_student")).toBeInTheDocument();
    expect(screen.getByText("cikgu_amina")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: "Nadia Student" } });
    fireEvent.change(screen.getByLabelText(/^Username$/i), { target: { value: "nadia_student" } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: "Child@PPDK2026" } });
    fireEvent.click(screen.getByRole("button", { name: /Create User/i }));

    expect(await screen.findByText("nadia_student")).toBeInTheDocument();
  });

  it("renders read-only filterable audit logs without any edit or delete controls on AdminAuditLogsPage", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/audit-logs"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /System Audit Logs/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText("ACCESS_DENIED")).toBeInTheDocument();

    // Immutable audit trail: zero edit/delete actions permitted (AGENTS.md #4)
    expect(screen.queryByRole("button", { name: /delete|remove|edit/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Filter by action/i), {
      target: { value: "ACCESS_DENIED" },
    });
    expect(await screen.findByText(/\/api\/v1\/admin\/audit-logs/i)).toBeInTheDocument();
  });
});
