import { useEffect, useState } from "react";
import { gsap } from "./gsap";
import { useOptionalPreferences } from "./preferencesContext";

function readReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readDomCalmMode(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.calmMode === "true";
}

/**
 * Motion gate honoring both Bijak PPDK Calm Mode and OS prefers-reduced-motion.
 * Uses gsap.matchMedia() to react live to OS reduced-motion media query updates.
 */
export function useMotionAllowed(calmModeOverride?: boolean): boolean {
  const prefsCtx = useOptionalPreferences();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(readReducedMotion);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    let active = true;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: reduce)", () => {
      if (active) setPrefersReducedMotion(true);
      return () => {
        if (active) setPrefersReducedMotion(false);
      };
    });

    return () => {
      active = false;
      mm.revert();
    };
  }, []);

  const isCalmMode =
    calmModeOverride !== undefined
      ? calmModeOverride
      : prefsCtx
        ? prefsCtx.preferences.calmMode
        : readDomCalmMode();

  return !isCalmMode && !prefersReducedMotion;
}
