import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('pawhaven_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    api.me(token)
      .then((u) => setUser(u))
      .catch(() => { setToken(null); localStorage.removeItem('pawhaven_token'); })
      .finally(() => setLoading(false));
  }, [token]);

  function loginWith(result) {
    setToken(result.token);
    setUser(result.user);
    localStorage.setItem('pawhaven_token', result.token);
  }

  function logout() {
    setToken(null);
    setUser(null);
    localStorage.removeItem('pawhaven_token');
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, loginWith, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
