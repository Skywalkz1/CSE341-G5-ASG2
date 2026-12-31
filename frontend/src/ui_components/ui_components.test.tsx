import "@testing-library/jest-dom/vitest";
import type { ScheduleAssignmentDTO } from "@bijak-ppdk/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioEngine } from "./AudioEngine";
import { Button } from "./Button";
import { CalmModeToggle } from "./CalmModeToggle";
import { Card } from "./Card";
import { FirstThenBoard } from "./FirstThenBoard";
import { GentleFeedbackBanner } from "./GentleFeedbackBanner";
import { HearItAgainButton } from "./HearItAgainButton";
import { LatencyHud } from "./LatencyHud";
import { RewardCelebration } from "./RewardCelebration";
import { SyncStatusBadge } from "./SyncStatusBadge";

const SAMPLE_ASSIGNMENTS: ScheduleAssignmentDTO[] = [
  {
    assignmentId: "77777777-7777-4777-8777-777777777701",
    scheduleOrder: 1,
    difficultyLevel: "EASY",
    isCompleted: false,
    activity: {
      id: "55555555-5555-4555-8555-555555555501",
      slug: "sound-matching",
      title: "Sound Matching",
      activityType: "SOUND_MATCHING",
      defaultPoints: 10,
    },
  },
  {
    assignmentId: "77777777-7777-4777-8777-777777777702",
    scheduleOrder: 2,
    difficultyLevel: "EASY",
    isCompleted: false,
    activity: {
      id: "55555555-5555-4555-8555-555555555502",
      slug: "daily-living",
      title: "Daily Living Routines",
      activityType: "DAILY_LIVING",
      defaultPoints: 10,
    },
  },
];

describe("Warm Classroom Storybook leaf ui_components", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("silences celebration chimes in Calm Mode while keeping explicit Hear It Again cues and TTS active", async () => {
    const playToneSpy = vi.fn();
    const engine = new AudioEngine({ playSynthTone: playToneSpy });

    engine.playCelebrationChime({
      calmMode: true,
      audioInstructions: true,
      textToSpeech: true,
      speechRate: 0.9,
    });
    expect(playToneSpy).not.toHaveBeenCalled();

    engine.playCelebrationChime({
      calmMode: false,
      audioInstructions: true,
      textToSpeech: true,
      speechRate: 0.9,
    });
    expect(playToneSpy).toHaveBeenCalledTimes(1);

    await engine.playCue("cat", {
      calmMode: true,
      audioInstructions: true,
      textToSpeech: true,
      speechRate: 0.9,
    });
    expect(playToneSpy).toHaveBeenCalledTimes(2);
  });

  it("picks an upbeat female teacher voice over male system voices and raises pitch in Standard Mode", async () => {
    const davidVoice = {
      name: "Microsoft David Desktop - English (United States)",
      lang: "en-US",
      default: true,
      localService: true,
      voiceURI: "david",
    } as SpeechSynthesisVoice;
    const ziraVoice = {
      name: "Microsoft Zira Desktop - English (United States)",
      lang: "en-US",
      default: false,
      localService: true,
      voiceURI: "zira",
    } as SpeechSynthesisVoice;
    const ariaVoice = {
      name: "Microsoft Aria Online (Natural) - English (United States)",
      lang: "en-US",
      default: false,
      localService: false,
      voiceURI: "aria",
    } as SpeechSynthesisVoice;

    const spokenUtterances: Array<{ voice: SpeechSynthesisVoice | null; pitch: number; rate: number }> =
      [];

    class FakeUtterance {
      text: string;
      rate = 1;
      pitch = 1;
      lang = "en-US";
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
    vi.stubGlobal("speechSynthesis", {
      cancel: vi.fn(),
      getVoices: () => [davidVoice, ziraVoice, ariaVoice],
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      speak: (u: FakeUtterance) => {
        spokenUtterances.push({ voice: u.voice, pitch: u.pitch, rate: u.rate });
        u.onend?.();
      },
    });

    const engine = new AudioEngine();
    await engine.speak("Hi friend!", {
      calmMode: false,
      audioInstructions: true,
      textToSpeech: true,
      speechRate: 0.9,
    });

    expect(spokenUtterances).toHaveLength(1);
    expect(spokenUtterances[0]!.voice).toBe(ariaVoice);
    expect(spokenUtterances[0]!.pitch).toBeGreaterThan(1.1);
  });

  it("plays recorded voice-*.mp3 clips before TTS and falls back to TTS when no clip matches", async () => {
    const playedSrcs: Array<{ src: string; rate: number }> = [];
    const speakFallbackSpy = vi.fn();

    class FakeAudio {
      src: string;
      playbackRate = 1;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = vi.fn();
      constructor(src: string) {
        this.src = src;
      }
      play() {
        playedSrcs.push({ src: this.src, rate: this.playbackRate });
        queueMicrotask(() => this.onended?.());
        return Promise.resolve();
      }
    }

    class FakeUtterance {
      text: string;
      rate = 1;
      pitch = 1;
      lang = "en-US";
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    vi.stubGlobal("Audio", FakeAudio);
    vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
    vi.stubGlobal("speechSynthesis", {
      cancel: vi.fn(),
      getVoices: () => [],
      speak: (u: FakeUtterance) => {
        speakFallbackSpy(u.text);
        u.onend?.();
      },
    });

    const engine = new AudioEngine();
    const prefs = {
      calmMode: false,
      audioInstructions: true,
      textToSpeech: true,
      speechRate: 0.9,
    };

    await engine.speak("Happy", prefs);
    await engine.speak("Hi friend! Let's do Washing Hands together!", prefs);
    await engine.speak("Hi friend! Let's do Packing School Bag together!", prefs);
    await engine.speak("Unrecorded custom phrase", prefs);

    expect(playedSrcs.map((p) => p.src)).toEqual([
      "/audio/voice-happy.mp3",
      "/audio/voice-hands.mp3",
      "/audio/voice-bag.mp3",
    ]);
    expect(speakFallbackSpy).toHaveBeenCalledTimes(1);
    expect(speakFallbackSpy.mock.calls[0]![0]).toContain("Unrecorded custom phrase");
  });

  it("reserves fixed height in GentleFeedbackBanner and never renders 'Wrong' or danger color", () => {
    const { rerender, container } = render(<GentleFeedbackBanner state="idle" />);
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region.className).toContain("min-h-[72px]");

    rerender(<GentleFeedbackBanner state="retry" />);
    expect(region.textContent?.toLowerCase()).not.toContain("wrong");
    expect(container.innerHTML).not.toContain("color-danger");

    rerender(<GentleFeedbackBanner state="hint" message="Listen for the soft meow." />);
    expect(region).toHaveTextContent("Listen for the soft meow.");

    rerender(<GentleFeedbackBanner state="correct" />);
    expect(region).toHaveTextContent("Well done!");
  });

  it("auto-advances FirstThenBoard across remaining tasks and shows all-done board when finished", () => {
    const onStart = vi.fn();
    const onRewards = vi.fn();

    const { rerender } = render(
      <FirstThenBoard
        assignments={SAMPLE_ASSIGNMENTS}
        onStartActivity={onStart}
        onViewRewards={onRewards}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Sound Matching" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Daily Living Routines" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Start Activity/i }));
    expect(onStart).toHaveBeenCalledWith(SAMPLE_ASSIGNMENTS[0]);

    const oneDone: ScheduleAssignmentDTO[] = [
      { ...SAMPLE_ASSIGNMENTS[0]!, isCompleted: true },
      SAMPLE_ASSIGNMENTS[1]!,
    ];
    rerender(
      <FirstThenBoard assignments={oneDone} onStartActivity={onStart} onViewRewards={onRewards} />,
    );
    expect(screen.getByText("Earn Your Star!")).toBeInTheDocument();

    const allDone: ScheduleAssignmentDTO[] = SAMPLE_ASSIGNMENTS.map((a) => ({
      ...a,
      isCompleted: true,
    }));
    rerender(
      <FirstThenBoard assignments={allDone} onStartActivity={onStart} onViewRewards={onRewards} />,
    );
    expect(screen.getByText("You finished today's board!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /See My Stars/i }));
    expect(onRewards).toHaveBeenCalledTimes(1);
  });

  it("renders accessible CalmModeToggle, HearItAgainButton, SyncStatusBadge, Button, Card, RewardCelebration, and LatencyHud", () => {
    const onToggle = vi.fn();
    const onSync = vi.fn();
    const onPlay = vi.fn();

    render(
      <div>
        <CalmModeToggle calmMode={false} onToggle={onToggle} />
        <HearItAgainButton onPlay={onPlay} isPlaying={true} />
        <SyncStatusBadge status="pending" pendingCount={2} onRetrySync={onSync} />
        <Button size="child" variant="primary">
          Next Step
        </Button>
        <Card interactive selected>
          Selected Choice
        </Card>
        <RewardCelebration
          rewardTitle="Gold Star"
          pointsEarned={10}
          calmMode={true}
          hasNextActivity={true}
          onNext={vi.fn()}
          onBackToBoard={vi.fn()}
        />
        <LatencyHud visible={false} lastMs={12.3} p95Ms={15.1} />
        <LatencyHud visible={true} lastMs={14.2} p95Ms={18.4} />
      </div>,
    );

    const toggle = screen.getByRole("switch", { name: /Calm Mode: Off/i });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledTimes(1);

    expect(screen.getByRole("button", { name: /Playing\.\.\./i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Sync Now \(2\)/i }));
    expect(onSync).toHaveBeenCalledTimes(1);

    expect(screen.getByText("+10 Stars")).toBeInTheDocument();
    expect(screen.getByText(/Last:\s*14\.2ms\s*\|\s*p95:\s*18\.4ms/i)).toBeInTheDocument();
  });
});
