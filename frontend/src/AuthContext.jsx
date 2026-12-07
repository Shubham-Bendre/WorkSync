import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getCsrfToken, getCurrentUser, loginAccount, logoutAccount, registerAccount, updateProfile as saveProfile } from "./services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        await getCsrfToken();
        const result = await getCurrentUser();
        if (active) setUser(result.user);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    initialize();
    return () => { active = false; };
  }, []);

  async function login(credentials) {
    // loginAccount obtains a fresh CSRF token immediately before POST.
    const result = await loginAccount(credentials);
    setUser(result.user);
    return result.user;
  }

  async function register(details) {
    // registerAccount obtains a fresh CSRF token immediately before POST.
    const result = await registerAccount(details);
    setUser(result.user);
    return result.user;
  }

  async function updateUserProfile(details) {
    const result = await saveProfile(details);
    setUser(result.user);
    return result.user;
  }

  async function logout() {
    try { await logoutAccount(); } finally { setUser(null); }
  }

  const value = useMemo(() => ({ user, loading, login, register, logout, updateUserProfile }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
