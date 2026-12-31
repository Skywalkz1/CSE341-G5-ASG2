import type {
  LearningPreferencesDTO,
  LoginResponse,
  RegisterRequest,
  UserDTO,
} from "@bijak-ppdk/shared";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { apiClient, isMockApiEnabled, setAuthToken } from "./apiClient";

const TOKEN_STORAGE_KEY = "bijak_ppdk_session_token";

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
          const me = await apiClient.getMe();
          if (!active) return;
          setToken(stored);
          setUser(me.user);
          setInitialPreferences(me.preferences ?? null);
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
        }
      } catch {
        setAuthToken(null);
        if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(TOKEN_STORAGE_KEY);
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

    if (res.user.role === "CHILD") {
      try {
        const me = await apiClient.getMe();
        setInitialPreferences(me.preferences ?? null);
      } catch {
        setInitialPreferences(null);
      }
    } else {
      setInitialPreferences(null);
    }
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
