import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../utils/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Restore session from a saved token
  useEffect(() => {
    if (!tokenStore.get()) {
      setReady(true);
      return;
    }
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => tokenStore.clear())
      .finally(() => setReady(true));
  }, []);

  // Any 401 with a token means the session expired
  useEffect(() => {
    const onExpired = () => {
      tokenStore.clear();
      setUser(null);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const value = useMemo(() => {
    const accept = (d) => {
      tokenStore.set(d.token);
      setUser(d.user);
      return d.user;
    };
    return {
      user,
      ready,
      setUser,
      login: (identifier, password) =>
        api('/auth/login', { method: 'POST', body: { identifier, password } }).then(accept),
      register: (form) => api('/auth/register', { method: 'POST', body: form }).then(accept),
      logout: () => {
        tokenStore.clear();
        setUser(null);
      },
    };
  }, [user, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
