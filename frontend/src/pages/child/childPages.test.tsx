import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../../App";
import { setAuthToken } from "../../lib/apiClient";
import { mockApi, resetMockApiState } from "../../lib/mockApi";

describe("Child workspace pages", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(async () => {
    resetMockApiState();
    sessionStorage.clear();
    delete document.documentElement.dataset.calmMode;
    const res = await mockApi.login({ username: "adam_student", password: "Child@PPDK2026" });
    setAuthToken(res.token);
    sessionStorage.setItem("bijak_ppdk_session_token", res.token);
  });

  it("loads ChildHomePage with First-Then schedule, top strip controls, and live Calm Mode switch", async () => {
    render(
      <MemoryRouter initialEntries={["/child"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /Today's Learning Board/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Sound Matching" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Daily Living Routines" }),
    ).toBeInTheDocument();

    const calmSwitch = screen.getByRole("switch", { name: /Calm Mode: Off/i });
    fireEvent.click(calmSwitch);
    expect(document.documentElement.dataset.calmMode).toBe("true");
    expect(screen.getByRole("switch", { name: /Calm Mode: On/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("renders PreferencesPage with 3 discrete speech-rate buttons and toggles preferences", async () => {
    render(
      <MemoryRouter initialEntries={["/child/preferences"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /Sound & Calm Settings/i }),
    ).toBeInTheDocument();
    const slowBtn = screen.getByRole("radio", { name: /Slow 0\.7/i });
    const normalBtn = screen.getByRole("radio", { name: /Normal 0\.9/i });
    const fastBtn = screen.getByRole("radio", { name: /Fast 1\.1/i });

    expect(normalBtn).toHaveAttribute("aria-checked", "true");
    fireEvent.click(slowBtn);
    await waitFor(() => {
      expect(slowBtn).toHaveAttribute("aria-checked", "true");
    });
    expect(fastBtn).toHaveAttribute("aria-checked", "false");
  });

  it("renders RewardsPage showing earned and locked stickers without danger colors", async () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/child/rewards"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /My Stars & Stickers/i }),
    ).toBeInTheDocument();
    const main = screen.getByRole("main");
    expect(await within(main).findByText(/40 Stars/i)).toBeInTheDocument();
    expect(screen.getByText("Gold Star")).toBeInTheDocument();
    expect(screen.getAllByText(/Complete activities to unlock/i).length).toBeGreaterThan(0);
    expect(container.innerHTML).not.toContain("color-danger");
  });
});
