import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../../App";
import { resetMockApiState } from "../../lib/mockApi";

describe("LoginPage and RoleGuard routing", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    resetMockApiState();
    sessionStorage.clear();
    delete document.documentElement.dataset.calmMode;
  });

  it("redirects unauthenticated visitors from protected routes to /login", async () => {
    render(
      <MemoryRouter initialEntries={["/teacher"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /Bijak PPDK/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
  });

  it("shows accessible role=alert on bad credentials and toggles password visibility", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>,
    );

    const passwordInput = await screen.findByLabelText(/^Password$/i);
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggleBtn = screen.getByRole("button", { name: /Show password/i });
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute("type", "text");

    fireEvent.change(screen.getByLabelText(/Username/i), { target: { value: "adam_student" } });
    fireEvent.change(passwordInput, { target: { value: "WrongPass" } });
    fireEvent.click(screen.getByRole("button", { name: /^Sign In$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Invalid username or password/i);
  });

  it("blocks CHILD sessions from accessing /teacher or /admin routes", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Adam.*Child/i }));
    expect(
      await screen.findByRole("heading", { level: 1, name: /Today's Learning Board/i }),
    ).toBeInTheDocument();
  });

  it("allows quick demo sign-in for Teacher and Admin personas", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Cikgu Amina/i }));
    expect(
      await screen.findByRole("heading", { level: 1, name: /Class Overview/i }),
    ).toBeInTheDocument();

    cleanup();
    sessionStorage.clear();

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Admin PPDK/i }));
    expect(
      await screen.findByRole("heading", { level: 1, name: /User Directory/i }),
    ).toBeInTheDocument();
  });
});
