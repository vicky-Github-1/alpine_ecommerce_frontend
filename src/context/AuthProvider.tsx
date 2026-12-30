
import { useEffect, useState, type ReactNode } from "react";
import { ApiError, api, type ApiUser } from "../api/client";
import { AuthContext } from "./auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionRestored, setSessionRestored] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const { user: currentUser } = await api.auth.me();

        if (active) {
          setUser(currentUser);
          setSessionRestored(true);
        }
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          if (active) {
            setUser(null);
            setSessionRestored(false);
          }
        } else {
          console.error("Unable to restore authentication session.", error);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const result = await api.auth.login(email, password);

    setUser(result.user);
    setSessionRestored(false);
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ) => {
    const result = await api.auth.register(name, email, password);

    setUser(result.user);
    setSessionRestored(false);
  };

  const updatePhone = async (phone: string) => {
    const result = await api.auth.updatePhone(phone);
    setUser(result.user);
  };

  const logout = async () => {
    await api.auth.logout();

    setUser(null);
    setSessionRestored(false);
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
        updatePhone,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
