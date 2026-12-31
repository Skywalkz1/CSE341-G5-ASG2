import type { LearningPreferencesDTO, PatchPreferencesRequest } from "@bijak-ppdk/shared";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiClient } from "./apiClient";
import { useAuth } from "./authContext";

const DEFAULT_PREFERENCES: LearningPreferencesDTO = {
  audioInstructions: true,
  textToSpeech: true,
  calmMode: false,
  speechRate: 0.9,
};

interface PreferencesContextValue {
  preferences: LearningPreferencesDTO;
  updatePreferences: (patch: PatchPreferencesRequest) => Promise<void>;
  toggleCalmMode: () => Promise<void>;
  syncPreferences: (next: LearningPreferencesDTO) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function applyCalmModeAttribute(calmMode: boolean): void {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.calmMode = calmMode ? "true" : "false";
  }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { user, initialPreferences } = useAuth();
  const [preferences, setPreferences] = useState<LearningPreferencesDTO>(DEFAULT_PREFERENCES);
  const prefsRef = useRef<LearningPreferencesDTO>(DEFAULT_PREFERENCES);

  useEffect(() => {
    applyCalmModeAttribute(preferences.calmMode);
  }, [preferences.calmMode]);

  useEffect(() => {
    if (!initialPreferences) return;
    prefsRef.current = initialPreferences;
    applyCalmModeAttribute(initialPreferences.calmMode);
    setPreferences(initialPreferences);
  }, [initialPreferences]);

  const syncPreferences = useCallback((next: LearningPreferencesDTO) => {
    prefsRef.current = next;
    applyCalmModeAttribute(next.calmMode);
    setPreferences(next);
  }, []);

  const updatePreferences = useCallback(
    async (patch: PatchPreferencesRequest): Promise<void> => {
      const next: LearningPreferencesDTO = { ...prefsRef.current, ...patch };
      prefsRef.current = next;
      // Apply DOM attribute synchronously so Calm Mode reacts in 0ms (AGENTS.md #7)
      applyCalmModeAttribute(next.calmMode);
      setPreferences(next);

      if (user?.role === "CHILD") {
        try {
          const res = await apiClient.patchChildPreferences(patch);
          prefsRef.current = res.preferences;
          applyCalmModeAttribute(res.preferences.calmMode);
          setPreferences(res.preferences);
        } catch {
          // Keep optimistic local sensory preference when offline
        }
      }
    },
    [user?.role],
  );

  const toggleCalmMode = useCallback(async (): Promise<void> => {
    await updatePreferences({ calmMode: !prefsRef.current.calmMode });
  }, [updatePreferences]);

  return (
    <PreferencesContext.Provider
      value={{ preferences, updatePreferences, toggleCalmMode, syncPreferences }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside PreferencesProvider");
  return ctx;
}

export function useOptionalPreferences(): PreferencesContextValue | null {
  return useContext(PreferencesContext);
}
