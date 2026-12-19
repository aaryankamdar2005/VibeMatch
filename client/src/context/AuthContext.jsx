import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { fetchCurrentUser, loginUser, registerUser } from '../api/auth';
import { setUnauthorizedHandler, TOKEN_KEY } from '../api/http';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  const [sessionNotice, setSessionNotice] = useState('');
  const skipNextFetchRef = useRef(false);

  const logout = useCallback((notice = '') => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setSessionNotice(typeof notice === 'string' ? notice : '');
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((msg) => logout(msg));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetchCurrentUser()
      .then((data) => {
        if (!cancelled) {
          setUser(data.user);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          logout(err?.status === 401 ? 'Your session expired. Log in again.' : '');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    skipNextFetchRef.current = true;
    localStorage.setItem(TOKEN_KEY, data.token);
    setSessionNotice('');
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await registerUser(payload);
    skipNextFetchRef.current = true;
    localStorage.setItem(TOKEN_KEY, data.token);
    setSessionNotice('');
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        sessionNotice,
        clearSessionNotice,
        login,
        register,
        logout: () => logout(''),
        updateUser: setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
