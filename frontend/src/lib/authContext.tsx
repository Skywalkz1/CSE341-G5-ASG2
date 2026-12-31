import type {
  LearningPreferencesDTO,
  LoginResponse,
  RegisterRequest,
  UserDTO,
} from "@bijak-ppdk/shared";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, apiClient, isMockApiEnabled, setAuthToken } from "./apiClient";

const TOKEN_STORAGE_KEY = "bijak_ppdk_session_token";
const SNAPSHOT_STORAGE_KEY = "bijak_ppdk_session_snapshot";

interface CachedSessionSnapshot {
  user: UserDTO;
  preferences: LearningPreferencesDTO | null;
}

function readSessionSnapshot(): CachedSessionSnapshot | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SNAPSHOT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CachedSessionSnapshot) : null;
  } catch {
    return null;
  }
}

function writeSessionSnapshot(snapshot: CachedSessionSnapshot): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

function clearSessionSnapshot(): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(SNAPSHOT_STORAGE_KEY);
}

interface AuthContextValue {
  user: UserDTO | null;
  token: string | null;
  initialPreferences: LearningPreferencesDTO | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<UserDTO>;
  register: (input: RegisterRequest) => Promise<UserDTO>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  autoLoginMockChild?: boolean;
}

export function AuthProvider({ children, autoLoginMockChild = false }: AuthProviderProps) {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [initialPreferences, setInitialPreferences] = useState<LearningPreferencesDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const stored =
          typeof sessionStorage !== "undefined" ? sessionStorage.getItem(TOKEN_STORAGE_KEY) : null;
        if (stored) {
          setAuthToken(stored);
          if (typeof navigator !== "undefined" && !navigator.onLine) {
            const snapshot = readSessionSnapshot();
            if (snapshot && active) {
              setToken(stored);
              setUser(snapshot.user);
              setInitialPreferences(snapshot.preferences);
              return;
            }
          }
          const me = await apiClient.getMe();
          if (!active) return;
          setToken(stored);
          setUser(me.user);
          setInitialPreferences(me.preferences ?? null);
          writeSessionSnapshot({ user: me.user, preferences: me.preferences ?? null });
          return;
        }

        if (autoLoginMockChild && isMockApiEnabled()) {
          const res = await apiClient.login({
            username: "adam_student",
            password: "Child@PPDK2026",
          });
          setAuthToken(res.token);
          if (typeof sessionStorage !== "undefined")
            sessionStorage.setItem(TOKEN_STORAGE_KEY, res.token);
          const me = await apiClient.getMe();
          if (!active) return;
          setToken(res.token);
          setUser(me.user);
          setInitialPreferences(me.preferences ?? null);
          writeSessionSnapshot({ user: me.user, preferences: me.preferences ?? null });
        }
      } catch (err) {
        const isAuthRejection = err instanceof ApiError && (err.status === 401 || err.status === 403);
        const stored =
          typeof sessionStorage !== "undefined" ? sessionStorage.getItem(TOKEN_STORAGE_KEY) : null;
        const snapshot = !isAuthRejection && stored ? readSessionSnapshot() : null;
        if (snapshot && stored && active) {
          // Preserve cached session during temporary offline/network outages (QA-3)
          setAuthToken(stored);
          setToken(stored);
          setUser(snapshot.user);
          setInitialPreferences(snapshot.preferences);
          return;
        }
        setAuthToken(null);
        if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        clearSessionSnapshot();
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [autoLoginMockChild]);

  const establishSession = useCallback(async (res: LoginResponse): Promise<UserDTO> => {
    setAuthToken(res.token);
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    }
    setToken(res.token);
    setUser(res.user);

    let prefs: LearningPreferencesDTO | null = null;
    if (res.user.role === "CHILD") {
      try {
        const me = await apiClient.getMe();
        prefs = me.preferences ?? null;
        setInitialPreferences(prefs);
      } catch {
        setInitialPreferences(null);
      }
    } else {
      setInitialPreferences(null);
    }
    writeSessionSnapshot({ user: res.user, preferences: prefs });
    return res.user;
  }, []);

  const login = useCallback(
    async (username: string, password: string): Promise<UserDTO> => {
      const res = await apiClient.login({ username, password });
      return establishSession(res);
    },
    [establishSession],
  );

  const register = useCallback(
    async (input: RegisterRequest): Promise<UserDTO> => {
      const res = await apiClient.register(input);
      return establishSession(res);
    },
    [establishSession],
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      if (token) await apiClient.logout();
    } catch {
      // always clear local session even if server unreachable
    } finally {
      setAuthToken(null);
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      }
      clearSessionSnapshot();
      setToken(null);
      setUser(null);
      setInitialPreferences(null);
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{ user, token, initialPreferences, isLoading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
