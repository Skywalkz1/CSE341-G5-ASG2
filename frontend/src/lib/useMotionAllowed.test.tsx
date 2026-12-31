import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { HearItAgainButton } from "../ui_components/HearItAgainButton";
import { RewardCelebration } from "../ui_components/RewardCelebration";
import { gsap } from "./gsap";
import { resetMockApiState } from "./mockApi";
import { useMotionAllowed } from "./useMotionAllowed";

function MotionProbe({ calmModeOverride }: { calmModeOverride?: boolean }) {
  const allowed = useMotionAllowed(calmModeOverride);
  return <span data-testid="motion-allowed">{String(allowed)}</span>;
}

describe("useMotionAllowed & Calm Mode GSAP safety", () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    cleanup();
    gsap.globalTimeline.clear();
    delete document.documentElement.dataset.calmMode;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    resetMockApiState();
    sessionStorage.clear();
    delete document.documentElement.dataset.calmMode;
  });

  it("disables motion when data-calm-mode='true' is set on documentElement", () => {
    document.documentElement.dataset.calmMode = "true";
    render(<MotionProbe />);
    expect(screen.getByTestId("motion-allowed")).toHaveTextContent("false");
  });

  it("disables motion when prefers-reduced-motion: reduce matches via gsap.matchMedia", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    render(<MotionProbe />);
    expect(screen.getByTestId("motion-allowed")).toHaveTextContent("false");
  });

  it("skips GSAP tweens in RewardCelebration and HearItAgainButton when Calm Mode is active", () => {
    document.documentElement.dataset.calmMode = "true";
    const { container } = render(
      <div>
        <HearItAgainButton onPlay={vi.fn()} isPlaying={true} />
        <RewardCelebration
          rewardTitle="Gold Star"
          pointsEarned={10}
          calmMode={true}
          hasNextActivity={false}
          onNext={vi.fn()}
          onBackToBoard={vi.fn()}
        />
      </div>,
    );

    const audioIcon = container.querySelector("[data-gsap='audio-icon']");
    const rewardStar = container.querySelector("[data-gsap='reward-star']");
    expect(audioIcon).not.toBeNull();
    expect(rewardStar).not.toBeNull();
    expect(gsap.getTweensOf(audioIcon!)).toHaveLength(0);
    expect(gsap.getTweensOf(rewardStar!)).toHaveLength(0);
  });

  it("reverts LoginPage GSAP animations immediately when Calm Mode is toggled on and on unmount", async () => {
    const { container, unmount } = render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>,
    );

    const heroArt = await screen.findByAltText(/Warm classroom tabletop/i);
    expect(gsap.getTweensOf(heroArt).length).toBeGreaterThan(0);

    const calmSwitch = screen.getByRole("switch", { name: /Calm Mode: Off/i });
    act(() => {
      fireEvent.click(calmSwitch);
    });

    expect(document.documentElement.dataset.calmMode).toBe("true");
    expect(gsap.getTweensOf(heroArt)).toHaveLength(0);

    // Toggle back on, then unmount and confirm zero leaked tweens
    act(() => {
      fireEvent.click(screen.getByRole("switch", { name: /Calm Mode: On/i }));
    });
    expect(gsap.getTweensOf(heroArt).length).toBeGreaterThan(0);

    const showcase = container.querySelector("[data-gsap='login-showcase']")!;
    unmount();
    expect(gsap.getTweensOf(heroArt)).toHaveLength(0);
    expect(gsap.getTweensOf(showcase)).toHaveLength(0);
  });
});
