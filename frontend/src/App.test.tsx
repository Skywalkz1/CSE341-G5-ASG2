import "@testing-library/jest-dom/vitest";
import { ROLES } from "@bijak-ppdk/shared";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import themeCss from "./styles/theme.css?raw";

describe("App shell", () => {
  it("renders Warm Classroom Storybook landmark markup and skip link", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Bijak PPDK" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");

    const skipLink = screen.getByRole("link", { name: "Skip to main content" });
    expect(skipLink).toHaveAttribute("href", "#main-content");
  });

  it("locks Warm Classroom Storybook and Calm Mode tokens without external font URLs", () => {
    expect(themeCss).toContain('html[data-calm-mode="true"]');
    expect(themeCss).toMatch(/--color-canvas:\s*#faf7f0/i);
    expect(themeCss).not.toContain("https://");
  });

  it("resolves @bijak-ppdk/shared workspace exports", () => {
    expect(ROLES).toContain("CHILD");
  });
});
