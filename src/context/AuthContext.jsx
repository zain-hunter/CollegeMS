import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  refreshSession,
} from "../services/collegeApi.js";
import { clearAccessToken, setAccessToken } from "../services/apiClient.js";

const AuthContext = createContext(null);
let bootstrapPromise = null;

function restoreSessionOnce() {
  if (!bootstrapPromise) {
    bootstrapPromise = refreshSession()
      .then(({ accessToken }) => {
        setAccessToken(accessToken);
        return getCurrentUser();
      })
      .catch((error) => {
        bootstrapPromise = null;
        throw error;
      });
  }
  return bootstrapPromise;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    clearAccessToken();
    bootstrapPromise = null;
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const handleExpired = () => {
      if (active) clearSession();
    };
    window.addEventListener("college-auth-expired", handleExpired);

    restoreSessionOnce()
      .then((restoredUser) => {
        if (active) setUser(restoredUser);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.removeEventListener("college-auth-expired", handleExpired);
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const result = await loginRequest(credentials);
    setAccessToken(result.accessToken);
    bootstrapPromise = Promise.resolve(result.user);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, loading, login, logout }),
    [user, loading, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
