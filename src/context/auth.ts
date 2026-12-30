
import { createContext, useContext } from "react";
import type { ApiUser } from "../api/client";

export interface AuthContextValue {
  user: ApiUser | null;
  loading: boolean;
  sessionRestored: boolean;
  accountOpen: boolean;
  showAccount: () => void;
  hideAccount: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  updatePhone: (phone: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);

  if (!auth) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return auth;
}
