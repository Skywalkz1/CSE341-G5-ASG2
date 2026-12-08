import type { LearningPreferencesDTO } from "@bijak-ppdk/shared";

interface SynthToneSpec {
  frequencies: number[];
  durationSec: number;
  type: OscillatorType;
}

const CUE_TONES: Record<string, SynthToneSpec> = {
  celebration: { frequencies: [523.25, 659.25, 783.99], durationSec: 0.14, type: "sine" },
  gentle_retry: { frequencies: [330, 392], durationSec: 0.12, type: "triangle" },
  cat: { frequencies: [587.33, 493.88], durationSec: 0.18, type: "triangle" },
  dog: { frequencies: [220, 196], durationSec: 0.16, type: "sawtooth" },
  bird: { frequencies: [880, 1046.5, 987.77], durationSec: 0.11, type: "sine" },
  cow: { frequencies: [164.81, 146.83], durationSec: 0.28, type: "sawtooth" },
  duck: { frequencies: [440, 392, 440], durationSec: 0.11, type: "triangle" },
  frog: { frequencies: [196, 246.94], durationSec: 0.14, type: "triangle" },
  drum: { frequencies: [110, 82.41], durationSec: 0.15, type: "sine" },
  piano: { frequencies: [261.63, 329.63, 392], durationSec: 0.16, type: "sine" },
  guitar: { frequencies: [293.66, 369.99, 440], durationSec: 0.17, type: "triangle" },
  bell: { frequencies: [1046.5, 1318.51], durationSec: 0.22, type: "sine" },
};

export interface AudioEngineDeps {
  playSynthTone?: (spec: SynthToneSpec) => void;
}

export class AudioEngine {
  private context: AudioContext | null = null;
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly customPlaySynth?: (spec: SynthToneSpec) => void;

  constructor(deps: AudioEngineDeps = {}) {
    this.customPlaySynth = deps.playSynthTone;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.context) return this.context;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.context = new Ctor();
      return this.context;
    } catch {
      return null;
    }
  }

  async preload(urls: readonly string[]): Promise<void> {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    await Promise.all(
      urls
        .filter((u) => /\.(wav|mp3|ogg)$/i.test(u) && !this.buffers.has(u))
        .map(async (url) => {
          try {
            const response = await fetch(url);
            if (!response.ok) return;
            const raw = await response.arrayBuffer();
            const decoded = await ctx.decodeAudioData(raw);
            this.buffers.set(url, decoded);
          } catch {
            // Fall back to Web Audio synthesis cleanly if clip unavailable
          }
        }),
    );
  }

  private playSynth(spec: SynthToneSpec): void {
    if (this.customPlaySynth) {
      this.customPlaySynth(spec);
      return;
    }
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") void ctx.resume();
      const now = ctx.currentTime;
      spec.frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * spec.durationSec;
        osc.type = spec.type;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + spec.durationSec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + spec.durationSec + 0.02);
      });
    } catch {
      // ignore blocked autoplay errors until user gesture
    }
  }

  // Explicit user-triggered audio cue ("Hear It Again") stays active even in Calm Mode.
  async playCue(keyOrUrl: string, prefs: LearningPreferencesDTO): Promise<void> {
    if (!prefs.audioInstructions) return;
    const buffer = this.buffers.get(keyOrUrl);
    const ctx = this.getAudioContext();
    if (buffer && ctx) {
      if (ctx.state === "suspended") await ctx.resume();
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start();
      return;
    }

    const spec = CUE_TONES[keyOrUrl] ?? {
      frequencies: [440, 523.25],
      durationSec: 0.14,
      type: "sine",
    };
    this.playSynth(spec);
  }

  // Automatic celebration chime is strictly silenced in Calm Mode (AGENTS.md #7, DESIGN.md §3).
  playCelebrationChime(prefs: LearningPreferencesDTO): void {
    if (prefs.calmMode || !prefs.audioInstructions) return;
    this.playSynth(CUE_TONES.celebration!);
  }

  async speak(text: string, prefs: LearningPreferencesDTO): Promise<void> {
    if (!prefs.textToSpeech || !text.trim()) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = prefs.speechRate;
      utterance.lang = "en-US";
      await new Promise<void>((resolve) => {
        utterance.onend = () => resolve();
        utterance.onerror = () => resolve();
        window.speechSynthesis.speak(utterance);
        // Guard against silent OS TTS engines that never fire onend
        setTimeout(resolve, 2400);
      });
    } catch {
      // graceful fallback to visible prompt text
    }
  }

  stop(): void {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioEngine = new AudioEngine();
