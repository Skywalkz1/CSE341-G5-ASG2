import { CheckCircle2, Gauge, Leaf, LogOut, MessageSquareText, Volume2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../lib/authContext";
import { usePreferences } from "../../lib/preferencesContext";
import { audioEngine } from "../../ui_components/AudioEngine";
import { Button } from "../../ui_components/Button";
import { HearItAgainButton } from "../../ui_components/HearItAgainButton";

const SPEECH_RATE_OPTIONS = [
  { label: "Slow 0.7×", value: 0.7 },
  { label: "Normal 0.9×", value: 0.9 },
  { label: "Fast 1.1×", value: 1.1 },
] as const;

interface ToggleRowProps {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  icon: typeof Leaf;
}

function PreferenceToggleRow({
  id,
  title,
  description,
  checked,
  onToggle,
  icon: Icon,
}: ToggleRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-5">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-button)] border border-[var(--color-border-decorative)] bg-[var(--color-canvas)] text-[var(--color-primary-text)]">
          <Icon size={24} strokeWidth={2.25} aria-hidden="true" />
        </div>
        <div>
          <label
            htmlFor={id}
            className="block font-child text-[1.125rem] font-semibold text-[var(--color-ink)]"
          >
            {title}
          </label>
          <p className="mt-0.5 font-child text-sm text-[var(--color-ink-muted)]">{description}</p>
        </div>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        data-touch-tier="child"
        onClick={onToggle}
        className={[
          "child-interactive inline-flex min-h-[64px] min-w-[128px] items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 px-5 py-3 font-child text-[1.125rem] font-semibold transition-colors",
          checked
            ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
            : "border-[var(--color-border-interactive)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]",
        ].join(" ")}
      >
        {checked ? <CheckCircle2 size={20} strokeWidth={2.25} aria-hidden="true" /> : null}
        <span>{checked ? "On" : "Off"}</span>
      </button>
    </div>
  );
}

export function PreferencesPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { preferences, updatePreferences } = usePreferences();
  const [isTestingVoice, setIsTestingVoice] = useState(false);

  const handleSignOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const handleTestVoice = async () => {
    setIsTestingVoice(true);
    try {
      await audioEngine.speak(
        "Welcome to Bijak PPDK. Let us learn together at your pace.",
        preferences,
      );
    } finally {
      setIsTestingVoice(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[var(--radius-card)] bg-[var(--color-rail)] p-6 text-[var(--color-rail-ink)] shadow-[var(--shadow-card)] sm:px-7">
        <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.2] text-[var(--color-rail-ink)] sm:text-[2rem]">
          Sound &amp; Calm Settings
        </h1>
        <p className="mt-1.5 max-w-[60ch] font-child text-base text-[var(--color-rail-ink-muted)]">
          Choose softer colours, sound cues, and a comfortable reading speed. Changes apply right
          away.
        </p>
      </div>

      <section
        aria-label="Sensory and audio switches"
        className="divide-y divide-[var(--color-border-decorative)] rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] transition-colors"
      >
        <PreferenceToggleRow
          id="pref-calm-mode"
          title="Calm Mode"
          description="Soft stone palette, zero movement, and silent finishes."
          checked={preferences.calmMode}
          onToggle={() => void updatePreferences({ calmMode: !preferences.calmMode })}
          icon={Leaf}
        />

        <PreferenceToggleRow
          id="pref-audio-instructions"
          title="Audio Instructions"
          description="Play friendly sound cues during listening activities."
          checked={preferences.audioInstructions}
          onToggle={() =>
            void updatePreferences({ audioInstructions: !preferences.audioInstructions })
          }
          icon={Volume2}
        />

        <PreferenceToggleRow
          id="pref-tts"
          title="Text-to-Speech"
          description="Read prompts, buttons, and emotion words out loud."
          checked={preferences.textToSpeech}
          onToggle={() => void updatePreferences({ textToSpeech: !preferences.textToSpeech })}
          icon={MessageSquareText}
        />
      </section>

      <section
        aria-labelledby="speech-rate-heading"
        className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-button)] border border-[var(--color-border-decorative)] bg-[var(--color-canvas)] text-[var(--color-primary-text)]">
            <Gauge size={24} strokeWidth={2.25} aria-hidden="true" />
          </div>
          <div>
            <h2
              id="speech-rate-heading"
              className="font-child text-[1.125rem] font-semibold text-[var(--color-ink)]"
            >
              Voice Speed
            </h2>
            <p className="font-child text-sm text-[var(--color-ink-muted)]">
              Pick how fast the voice reads out loud.
            </p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-labelledby="speech-rate-heading"
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {SPEECH_RATE_OPTIONS.map((option) => {
            const isSelected = Math.abs(preferences.speechRate - option.value) < 0.05;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-touch-tier="child"
                onClick={() => void updatePreferences({ speechRate: option.value })}
                className={[
                  "child-interactive inline-flex min-h-[64px] items-center justify-center gap-2 rounded-[var(--radius-button)] px-5 py-3 font-child text-[1.125rem] font-semibold transition-colors tabular-nums",
                  isSelected
                    ? "border-[3px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
                    : "border-2 border-[var(--color-border-interactive)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]",
                ].join(" ")}
              >
                {isSelected ? (
                  <CheckCircle2 size={20} strokeWidth={2.25} aria-hidden="true" />
                ) : null}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <HearItAgainButton
            label="Test My Voice"
            isPlaying={isTestingVoice}
            onPlay={handleTestVoice}
            disabled={!preferences.textToSpeech}
          />
        </div>
      </section>

      <div className="flex justify-end pt-2">
        <Button size="floor" variant="secondary" onClick={() => void handleSignOut()}>
          <LogOut size={18} strokeWidth={2.25} aria-hidden="true" />
          Switch Account / Sign Out
        </Button>
      </div>
    </div>
  );
}
