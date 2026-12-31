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

const MALE_VOICE_RE =
  /\b(David|Mark|George|James|Richard|Guy|Ryan|Christopher|Eric|Roger|Steffan|Daniel|Alex|Fred|Sean|Liam|Connor|Male)\b/i;

function scoreFriendlyFemaleVoice(voice: SpeechSynthesisVoice): number {
  if (!/^en([-_]|$)/i.test(voice.lang)) return -1000;
  const name = voice.name;
  if (MALE_VOICE_RE.test(name)) return -200;

  let score = 10;
  if (/^en[-_]US$/i.test(voice.lang)) score += 10;
  if (/\b(Aria|Ana|Jenny|Ava|Emma|Michelle|Sonia|Libby|Maisie)\b/i.test(name)) score += 90;
  if (/Natural/i.test(name)) score += 25;
  if (/Google US English|Google UK English Female/i.test(name)) score += 80;
  if (/\b(Samantha|Karen|Tessa|Moira|Victoria)\b/i.test(name)) score += 70;
  if (/\b(Zira|Hazel|Susan|Catherine|Linda)\b/i.test(name)) score += 60;
  if (/\b(Female|Woman|Girl)\b/i.test(name)) score += 40;
  return score;
}

async function resolveBestFemaleVoice(
  synth: SpeechSynthesis,
): Promise<SpeechSynthesisVoice | null> {
  let voices = typeof synth.getVoices === "function" ? synth.getVoices() : [];
  if (voices.length === 0 && typeof synth.addEventListener === "function") {
    voices = await new Promise<SpeechSynthesisVoice[]>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        synth.removeEventListener?.("voiceschanged", finish);
        resolve(synth.getVoices());
      };
      synth.addEventListener("voiceschanged", finish);
      setTimeout(finish, 250);
    });
  }

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;
  for (const voice of voices) {
    const score = scoreFriendlyFemaleVoice(voice);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return best;
}

const EXACT_WORD_CLIPS: Readonly<Record<string, string>> = {
  happy: "/audio/voice-happy.mp3",
  sad: "/audio/voice-sad.mp3",
  angry: "/audio/voice-angry.mp3",
  surprised: "/audio/voice-surprised.mp3",
  calm: "/audio/voice-calm.mp3",
  scared: "/audio/voice-scared.mp3",
};

const PROMPT_CLIP_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/finished today's learning board/i, "/audio/voice-home-done.mp3"],
  [/ready to play|^first:\s/i, "/audio/voice-home-start.mp3"],
  [/learn and play together|welcome to bijak ppdk/i, "/audio/voice-test.mp3"],
  [/washing hands/i, "/audio/voice-hands.mp3"],
  [/brushing teeth/i, "/audio/voice-teeth.mp3"],
  [/packing school bag/i, "/audio/voice-bag.mp3"],
  [/basket total is|basket price/i, "/audio/voice-money.mp3"],
  [/shape to sort is|matching bin below/i, "/audio/voice-sorting.mp3"],
  [/\bchoices:\s|friend's face/i, "/audio/voice-emotion.mp3"],
];

function resolveRecordedVoiceClip(text: string): string | null {
  const normalized = text.trim().replace(/[.!?]+$/g, "").toLowerCase();
  const exact = EXACT_WORD_CLIPS[normalized];
  if (exact) return exact;

  for (const [pattern, url] of PROMPT_CLIP_PATTERNS) {
    if (pattern.test(text)) return url;
  }
  return null;
}

export interface AudioEngineDeps {
  playSynthTone?: (spec: SynthToneSpec) => void;
}

export class AudioEngine {
  private context: AudioContext | null = null;
  private activeVoiceAudio: HTMLAudioElement | null = null;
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

  private stopVoiceAudio(): void {
    if (!this.activeVoiceAudio) return;
    try {
      this.activeVoiceAudio.pause();
    } catch {
      // ignore media pause errors in non-browser test runners
    }
    this.activeVoiceAudio = null;
  }

  private async tryPlayRecordedVoice(url: string, prefs: LearningPreferencesDTO): Promise<boolean> {
    if (typeof window === "undefined" || typeof Audio !== "function") return false;
    try {
      const audio = new Audio(url);
      audio.playbackRate = Math.max(0.65, Math.min(1.3, Number((prefs.speechRate / 0.9).toFixed(2))));
      this.activeVoiceAudio = audio;

      return await new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          if (this.activeVoiceAudio === audio) {
            this.activeVoiceAudio = null;
          }
          resolve(ok);
        };

        audio.onended = () => finish(true);
        audio.onerror = () => finish(false);

        try {
          const playPromise = audio.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => finish(false));
          }
        } catch {
          finish(false);
          return;
        }

        setTimeout(() => finish(true), 6500);
      });
    } catch {
      return false;
    }
  }

  async speak(text: string, prefs: LearningPreferencesDTO): Promise<void> {
    if (!prefs.textToSpeech || !text.trim()) return;
    if (typeof window === "undefined") return;

    this.stop();

    const clipUrl = resolveRecordedVoiceClip(text);
    if (clipUrl) {
      const played = await this.tryPlayRecordedVoice(clipUrl, prefs);
      if (played) return;
    }

    if (!("speechSynthesis" in window)) return;
    try {
      const synth = window.speechSynthesis;
      const chosenVoice = await resolveBestFemaleVoice(synth);
      const utterance = new SpeechSynthesisUtterance(text);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
        utterance.lang = chosenVoice.lang || "en-US";
      } else {
        utterance.lang = "en-US";
      }
      utterance.rate = prefs.speechRate;
      // Upbeat preschool-teacher inflection in Standard Mode; softer warm tone in Calm Mode
      utterance.pitch = prefs.calmMode ? 1.06 : 1.22;
      await new Promise<void>((resolve) => {
        utterance.onend = () => resolve();
        utterance.onerror = () => resolve();
        synth.speak(utterance);
        // Guard against silent OS TTS engines that never fire onend
        setTimeout(resolve, 2400);
      });
    } catch {
      // graceful fallback to visible prompt text
    }
  }

  stop(): void {
    this.stopVoiceAudio();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioEngine = new AudioEngine();
