import { useCallback, useEffect, useMemo, useState } from "react";
import { loginUser, registerUser } from "../api/api";
import { setUnauthorizedHandler } from "../api/customAxios";
import {
  AUTH_STORAGE_KEYS,
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
} from "../utils/authStorage";
import { AuthContext } from "./useAuth";

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(() => getStoredSession());
  const [authMessage, setAuthMessage] = useState(null);

  const clearAuthMessage = useCallback(() => {
    setAuthMessage(null);
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setSession({ token: null, user: null });
    setAuthMessage(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((message) => {
      setSession({ token: null, user: null });
      setAuthMessage(message || "Your session has expired. Please sign in again.");
    });

    const handleStorageChange = (event) => {
      if (
        event.key === null ||
        event.key === AUTH_STORAGE_KEYS.TOKEN_KEY ||
        event.key === AUTH_STORAGE_KEYS.USER_KEY
      ) {
        const nextSession = getStoredSession();
        setSession(nextSession);
        if (!nextSession.token) {
          setAuthMessage(null);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => {
      setUnauthorizedHandler(null);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const applyAuthResponse = useCallback((data) => {
    const saved = saveStoredSession(data);
    if (!saved) {
      throw new Error("Authentication response was incomplete. Please try again.");
    }
    setSession(saved);
    setAuthMessage(null);
    return saved.user;
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await loginUser({ email, password });
      return applyAuthResponse(data);
    },
    [applyAuthResponse]
  );

  const register = useCallback(
    async ({ userName, email, password }) => {
      const data = await registerUser({ userName, email, password });
      return applyAuthResponse(data);
    },
    [applyAuthResponse]
  );

  const value = useMemo(
    () => ({
      token: session.token,
      user: session.user,
      isAuthenticated: Boolean(session.token && session.user),
      authMessage,
      clearAuthMessage,
      login,
      register,
      logout,
    }),
    [session, authMessage, clearAuthMessage, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
