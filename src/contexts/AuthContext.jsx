/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createApiClient } from '../api';
import { getRoleTokens, extractResetToken } from '../utils/helpers';

const AUTH_KEY = 'shopyra_auth_v1';

const EMPTY_AUTH = { accessToken: '', refreshToken: '', user: null };

const readAuth = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    return parsed && typeof parsed === 'object'
      ? { accessToken: parsed.accessToken || '', refreshToken: parsed.refreshToken || '', user: parsed.user || null }
      : { ...EMPTY_AUTH };
  } catch {
    return { ...EMPTY_AUTH };
  }
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuthState] = useState(readAuth);
  const [loading, setLoading] = useState(false);

  /* ---- persist helpers ---- */
  const persistAuth = useCallback((next) => {
    setAuthState(next);
    localStorage.setItem(AUTH_KEY, JSON.stringify(next));
  }, []);

  const clearAuth = useCallback(() => {
    setAuthState({ ...EMPTY_AUTH });
    localStorage.removeItem(AUTH_KEY);
  }, []);

  /* ---- API client (stable while tokens don't change) ---- */
  const api = useMemo(
    () =>
      createApiClient({
        getAuth: () => {
          try {
            const parsed = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
            return parsed && typeof parsed === 'object' ? parsed : { ...EMPTY_AUTH };
          } catch {
            return { ...EMPTY_AUTH };
          }
        },
        setAuth: (next) => {
          setAuthState(next);
          localStorage.setItem(AUTH_KEY, JSON.stringify(next));
        },
        clearAuth,
      }),
    [clearAuth],
  );

  /* ---- derived state ---- */
  const isLoggedIn = Boolean(auth.accessToken);
  const isAdmin = getRoleTokens(auth.user).some((r) => r.toUpperCase().includes('ADMIN'));

  /* ---- refresh profile on mount / token change ---- */
  useEffect(() => {
    if (!isLoggedIn) return;
    let cancelled = false;

    api.user
      .me()
      .then((res) => {
        if (cancelled) return;
        const next = { ...auth, user: res.data || auth.user };
        persistAuth(next);
      })
      .catch(() => {
        if (!cancelled) clearAuth();
      });

    return () => {
      cancelled = true;
    };
    // Only re-run when the accessToken itself changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.accessToken]);

  /* ---- auth actions ---- */
  const login = useCallback(
    async (credentials) => {
      setLoading(true);
      try {
        const res = await api.auth.login(credentials);
        const next = {
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        };
        persistAuth(next);
        return res;
      } finally {
        setLoading(false);
      }
    },
    [api, persistAuth],
  );

  const register = useCallback(
    async (body) => {
      setLoading(true);
      try {
        const res = await api.auth.register(body);
        // If the backend auto-returns tokens (no verification required), persist them
        if (res?.data?.accessToken) {
          const next = {
            accessToken: res.data.accessToken,
            refreshToken: res.data.refreshToken,
            user: res.data.user,
          };
          persistAuth(next);
        }
        return res;
      } finally {
        setLoading(false);
      }
    },
    [api, persistAuth],
  );

  const logout = useCallback(() => {
    clearAuth();
  }, [clearAuth]);

  const forgotPassword = useCallback(
    async (body) => {
      setLoading(true);
      try {
        const res = await api.auth.forgotPassword(body);
        const token = extractResetToken(res);
        return { ...res, extractedToken: token };
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  const resetPassword = useCallback(
    async (body) => {
      setLoading(true);
      try {
        return await api.auth.resetPassword(body);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  const verifyEmail = useCallback(
    async (body) => {
      setLoading(true);
      try {
        const res = await api.auth.verifyEmail(body);
        // If verification returns tokens, log the user in
        if (res?.data?.accessToken) {
          const next = {
            accessToken: res.data.accessToken,
            refreshToken: res.data.refreshToken,
            user: res.data.user,
          };
          persistAuth(next);
        }
        return res;
      } finally {
        setLoading(false);
      }
    },
    [api, persistAuth],
  );

  const resendVerification = useCallback(
    async (body) => {
      setLoading(true);
      try {
        return await api.auth.resendVerification(body);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  const updateProfile = useCallback(
    async (body) => {
      setLoading(true);
      try {
        const res = await api.user.updateMe(body);
        persistAuth({ ...auth, user: res.data || auth.user });
        return res;
      } finally {
        setLoading(false);
      }
    },
    [api, auth, persistAuth],
  );

  const changePassword = useCallback(
    async (body) => {
      setLoading(true);
      try {
        return await api.user.changePassword(body);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  /* ---- context value ---- */
  const value = useMemo(
    () => ({
      auth,
      api,
      isLoggedIn,
      isAdmin,
      login,
      register,
      logout,
      forgotPassword,
      resetPassword,
      verifyEmail,
      resendVerification,
      updateProfile,
      changePassword,
      loading,
      setAuth: persistAuth,
    }),
    [
      auth,
      api,
      isLoggedIn,
      isAdmin,
      login,
      register,
      logout,
      forgotPassword,
      resetPassword,
      verifyEmail,
      resendVerification,
      updateProfile,
      changePassword,
      loading,
      persistAuth,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export default AuthContext;
