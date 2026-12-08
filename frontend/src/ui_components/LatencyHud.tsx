export interface LatencyHudProps {
  visible: boolean;
  lastMs: number | null;
  p95Ms: number;
}

export function LatencyHud({ visible, lastMs, p95Ms }: LatencyHudProps) {
  if (!visible) return null;

  const isFast = p95Ms < 100;
  const tone = isFast
    ? "border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
    : "border-[var(--color-amber)] bg-[var(--color-amber-soft)] text-[var(--color-amber-text)]";

  return (
    <aside
      aria-label="Feedback latency telemetry"
      data-testid="latency-hud"
      className={`pointer-events-none fixed bottom-4 right-4 z-[var(--z-hud)] rounded-[var(--radius-pill)] border-2 px-4 py-2 font-mono text-[0.8125rem] font-semibold tabular-nums ${tone}`}
    >
      Last: {lastMs !== null ? `${lastMs.toFixed(1)}ms` : "--"} | p95: {p95Ms.toFixed(1)}ms
    </aside>
  );
}
