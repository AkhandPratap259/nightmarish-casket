import { createContext, useContext, useState } from 'react';
import { api, saveSession, clearSession, savedUser } from '../api';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(savedUser());
  const [notice, setNotice] = useState(null);

  async function login(email, password) {
    const data = await api.login(email, password);
    saveSession(data);
    setUser(data.user);
    return data.user;
  }

  async function register(name, email, password) {
    const data = await api.register(name, email, password);
    saveSession(data);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  // A short-lived toast for seal awards and other good news.
  function celebrate(text) {
    setNotice(text);
    window.setTimeout(() => setNotice(null), 5000);
  }

  return (
    <AuthCtx.Provider value={{ user, login, register, logout, notice, celebrate }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  return useContext(AuthCtx);
}
