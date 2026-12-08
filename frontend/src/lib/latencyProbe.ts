export interface LatencyProbe {
  markPointerDown: () => number;
  measureFeedback: (startMs: number) => Promise<number>;
  recordSample: (latencyMs: number) => void;
  getSamples: () => readonly number[];
  getLastMs: () => number | null;
  getP95Ms: () => number;
  reset: () => void;
}

export function createLatencyProbe(): LatencyProbe {
  const samples: number[] = [];

  function recordSample(latencyMs: number): void {
    const clamped = Math.max(0, Number(latencyMs.toFixed(1)));
    samples.push(clamped);
  }

  function markPointerDown(): number {
    return typeof performance !== "undefined" ? performance.now() : Date.now();
  }

  function measureFeedback(startMs: number): Promise<number> {
    return new Promise((resolve) => {
      const finish = () => {
        const now = typeof performance !== "undefined" ? performance.now() : Date.now();
        const elapsed = Math.max(0, Number((now - startMs).toFixed(1)));
        recordSample(elapsed);
        resolve(elapsed);
      };

      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(finish);
      } else {
        setTimeout(finish, 0);
      }
    });
  }

  function getSamples(): readonly number[] {
    return samples;
  }

  function getLastMs(): number | null {
    return samples.length > 0 ? (samples[samples.length - 1] ?? null) : null;
  }

  function getP95Ms(): number {
    if (samples.length === 0) return 0;
    const sorted = [...samples].sort((a, b) => a - b);
    const index = Math.max(0, Math.ceil(sorted.length * 0.95) - 1);
    return sorted[index] ?? 0;
  }

  function reset(): void {
    samples.length = 0;
  }

  return {
    markPointerDown,
    measureFeedback,
    recordSample,
    getSamples,
    getLastMs,
    getP95Ms,
    reset,
  };
}
