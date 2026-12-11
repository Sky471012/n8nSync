import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

const CACHED_USER = {
  name: localStorage.getItem('userName'),
  email: localStorage.getItem('userEmail'),
};

const CREDENTIAL_KEYS = ['n8nApiKey', 'geminiApiKey', 'n8nUri'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(CACHED_USER);
  const [status, setStatus] = useState('loading'); // 'loading' | 'authenticated' | 'unauthenticated'
  const validatedRef = useRef(false);

  const validate = useCallback(async () => {
    try {
      const data = await authApi.validate();
      if (data && data.valid) {
        const next = {
          name: data.user ? data.user.name : null,
          email: data.user ? data.user.email : null,
        };
        if (next.name) localStorage.setItem('userName', next.name);
        if (next.email) localStorage.setItem('userEmail', next.email);
        setUser(next);
        setStatus('authenticated');
        return true;
      }
    } catch (error) {
      console.error('Auth validation error:', error);
    }
    setUser({ name: null, email: null });
    setStatus('unauthenticated');
    return false;
  }, []);

  useEffect(() => {
    if (validatedRef.current) return; // guards StrictMode double-mount
    validatedRef.current = true;
    validate();
  }, [validate]);

  // Full-page navigation: the backend sets the auth cookie via OAuth redirect,
  // so this cannot be an in-app fetch (same mechanism as the legacy site).
  const login = useCallback((captchaToken) => {
    window.location.href = authApi.loginUrl(captchaToken);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout(localStorage.getItem('userEmail'));
    } catch (error) {
      console.error('Logout error:', error);
    }
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    CREDENTIAL_KEYS.forEach((key) => localStorage.removeItem(key));
    setUser({ name: null, email: null });
    setStatus('unauthenticated');
  }, []);

  const value = useMemo(
    () => ({ user, status, validate, login, logout }),
    [user, status, validate, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
