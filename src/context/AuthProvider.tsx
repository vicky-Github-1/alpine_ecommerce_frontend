import { useEffect, useState, type ReactNode } from "react";
import { ApiError, api, type ApiUser } from "../api/client";
import { AuthContext } from "./auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void api.auth.me()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch((error: unknown) => {
        if (!(error instanceof ApiError) || error.status !== 401) {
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
    setUser(result.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const result = await api.auth.register(name, email, password);
    setUser(result.user);
  };

  const logout = async () => {
    await api.auth.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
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
