import type { ChildRewardsResponse } from "@bijak-ppdk/shared";
import { CheckCircle2, Coins, Headphones, Leaf, Lock, Star } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { gsap, useGSAP } from "../../lib/gsap";
import { useMotionAllowed } from "../../lib/useMotionAllowed";
import { Button } from "../../ui_components/Button";
import { useChildOutletContext } from "./ChildLayout";

const REWARD_CATALOGUE = [
  { code: "gold_star", title: "Gold Star", typeLabel: "Star", icon: Star },
  {
    code: "listening_owl_sticker",
    title: "Listening Owl Sticker",
    typeLabel: "Sticker",
    icon: Headphones,
  },
  {
    code: "routine_helper_badge",
    title: "Routine Helper Badge",
    typeLabel: "Badge",
    icon: CheckCircle2,
  },
  { code: "money_smart_sticker", title: "Money Smart Sticker", typeLabel: "Sticker", icon: Coins },
  { code: "calm_explorer_badge", title: "Calm Explorer Badge", typeLabel: "Badge", icon: Leaf },
] as const;

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-MY", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function RewardsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { setTotalPoints } = useChildOutletContext();

  const [rewards, setRewards] = useState<ChildRewardsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const motionAllowed = useMotionAllowed();
  const hasRewards = Boolean(!loading && !authLoading && !error && rewards);

  useGSAP(
    () => {
      if (!motionAllowed || !hasRewards) return;

      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
      tl.from("[data-gsap='rewards-banner']", {
        y: 12,
        autoAlpha: 0.01,
        duration: 0.38,
        clearProps: "transform,opacity,visibility",
      })
        .from(
          "[data-gsap='rewards-banner-star']",
          {
            scale: 0.86,
            autoAlpha: 0.01,
            duration: 0.42,
            ease: "back.out(1.2)",
            clearProps: "transform,opacity,visibility",
          },
          "-=0.22",
        )
        .from(
          "[data-gsap='reward-card']",
          {
            y: 12,
            scale: 0.98,
            autoAlpha: 0.01,
            duration: 0.36,
            stagger: 0.06,
            clearProps: "transform,opacity,visibility",
          },
          "-=0.22",
        );
    },
    { scope: containerRef, dependencies: [motionAllowed, hasRewards], revertOnUpdate: true },
  );

  const loadRewards = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getChildRewards();
      setRewards(data);
      setTotalPoints(data.totalPoints);
    } catch {
      setError("We could not open your star shelf right now. Let's try again.");
    } finally {
      setLoading(false);
    }
  }, [setTotalPoints]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void loadRewards();
  }, [authLoading, user, loadRewards]);

  if (loading || authLoading) {
    return (
      <section aria-label="Loading stars shelf" className="space-y-6">
        <div className="h-28 rounded-[var(--radius-card)] bg-[var(--color-surface-muted)]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-44 rounded-[var(--radius-card)] bg-[var(--color-surface-muted)]"
            />
          ))}
        </div>
      </section>
    );
  }

  if (error || !rewards) {
    return (
      <section
        aria-label="Star shelf unavailable"
        className="rounded-[var(--radius-card)] border-2 border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)] p-8 text-center"
      >
        <h1 className="font-child text-[1.5rem] font-semibold text-[var(--color-terracotta-text)]">
          Let&apos;s open your star shelf again
        </h1>
        <p className="mt-2 font-child text-base text-[var(--color-ink)]">
          {error ?? "Your stars are getting ready."}
        </p>
        <div className="mt-6 flex justify-center">
          <Button size="child" variant="primary" onClick={() => void loadRewards()}>
            Try Again
          </Button>
        </div>
      </section>
    );
  }

  const earnedByCode = new Map(rewards.awards.map((award) => [award.reward.code, award]));
  const unlockedCount = REWARD_CATALOGUE.filter((item) => earnedByCode.has(item.code)).length;

  return (
    <div ref={containerRef} className="space-y-6">
      <section
        data-gsap="rewards-banner"
        aria-label="Total stars earned"
        className="flex flex-wrap items-center justify-between gap-6 rounded-[var(--radius-card)] bg-[var(--color-rail)] p-6 text-[var(--color-rail-ink)] shadow-[var(--shadow-card)] transition-colors sm:p-7"
      >
        <div className="flex items-center gap-5">
          <img
            data-gsap="rewards-banner-star"
            src="/illustrations/reward-star.svg"
            alt="Gold star medallion surrounded by botanical leaves"
            width={88}
            height={88}
            className="h-[88px] w-[88px] shrink-0 rounded-[var(--radius-button)]"
          />
          <div>
            <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.2] text-[var(--color-rail-ink)] sm:text-[2rem]">
              My Stars &amp; Stickers
            </h1>
            <p className="mt-1 font-child text-sm text-[var(--color-rail-ink-muted)]">
              Every finished activity adds stars and unlocks new classroom stickers.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-4 py-1 font-child text-base font-bold text-[var(--color-amber-text)] tabular-nums">
                {rewards.totalPoints} Stars
              </p>
              <p className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-rail-surface)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-rail-ink)] tabular-nums">
                {unlockedCount} of {REWARD_CATALOGUE.length} unlocked
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Sticker and badge shelf">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {REWARD_CATALOGUE.map((item) => {
            const award = earnedByCode.get(item.code);
            const Icon = item.icon;
            const isEarned = Boolean(award);

            return (
              <li
                key={item.code}
                data-gsap="reward-card"
                className={[
                  "flex flex-col justify-between rounded-[var(--radius-card)] p-5",
                  isEarned
                    ? "border-2 border-[var(--color-sage)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
                    : "border-2 border-dashed border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)]",
                ].join(" ")}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={[
                        "flex h-14 w-14 items-center justify-center rounded-[var(--radius-button)] border-2",
                        isEarned
                          ? "border-[var(--color-amber)] bg-[var(--color-amber-soft)] text-[var(--color-amber)]"
                          : "border-[var(--color-border-decorative)] bg-[var(--color-canvas)] text-[var(--color-ink-muted)]",
                      ].join(" ")}
                    >
                      {isEarned ? (
                        <Icon size={28} strokeWidth={2.25} aria-hidden="true" />
                      ) : (
                        <Lock size={24} strokeWidth={2.25} aria-hidden="true" />
                      )}
                    </div>

                    <span
                      className={[
                        "inline-flex items-center rounded-[var(--radius-pill)] px-3 py-1 font-child text-xs font-semibold",
                        isEarned
                          ? "bg-[var(--color-sage-soft)] text-[var(--color-sage-text)] border border-[var(--color-sage)]"
                          : "bg-[var(--color-canvas)] text-[var(--color-ink-muted)] border border-[var(--color-border-decorative)]",
                      ].join(" ")}
                    >
                      {isEarned ? "Earned" : item.typeLabel}
                    </span>
                  </div>

                  <h2
                    className={[
                      "mt-4 font-child text-[1.125rem] font-semibold leading-[1.3]",
                      isEarned ? "text-[var(--color-ink)]" : "text-[var(--color-ink-muted)]",
                    ].join(" ")}
                  >
                    {item.title}
                  </h2>
                </div>

                <p className="mt-4 font-child text-sm text-[var(--color-ink-muted)] tabular-nums">
                  {award
                    ? `Earned on ${formatDate(award.awardedAt)}`
                    : "Complete activities to unlock"}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
