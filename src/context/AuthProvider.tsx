import { useEffect, useState, type ReactNode } from "react";
import { ApiError, api, type ApiUser } from "../api/client";
import { AUTH_SESSION_KEY, AuthContext } from "./auth";

function hasSavedSession() {
  try {
    return window.localStorage.getItem(AUTH_SESSION_KEY) === "true";
  } catch (error) {
    console.error("Unable to read saved authentication state.", error);
    return false;
  }
}

function saveSessionState(isAuthenticated: boolean) {
  try {
    if (isAuthenticated) window.localStorage.setItem(AUTH_SESSION_KEY, "true");
    else window.localStorage.removeItem(AUTH_SESSION_KEY);
  } catch (error) {
    console.error("Unable to save authentication state.", error);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionRestored, setSessionRestored] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    if (!hasSavedSession()) {
      setLoading(false);
      return;
    }

    let active = true;
    void api.auth.me()
      .then(({ user: currentUser }) => {
        if (active) {
          setUser(currentUser);
          setSessionRestored(true);
        }
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          saveSessionState(false);
          if (active) setSessionRestored(false);
        } else {
          console.error("Unable to restore authentication session.", error);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const result = await api.auth.login(email, password);
    saveSessionState(true);
    setSessionRestored(false);
    setUser(result.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const result = await api.auth.register(name, email, password);
    saveSessionState(true);
    setSessionRestored(false);
    setUser(result.user);
  };

  const logout = async () => {
    await api.auth.logout();
    saveSessionState(false);
    setSessionRestored(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionRestored,
        accountOpen,
        showAccount: () => setAccountOpen(true),
        hideAccount: () => setAccountOpen(false),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
