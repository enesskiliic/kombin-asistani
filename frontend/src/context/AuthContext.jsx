// Oturum durumu. Giriş/Kayıt ve Hesap Ayarları ekranları (1. satır) bu
// bağlamdaki login / register / logout / deleteAccount fonksiyonlarını kullanır.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, onUnauthorized, tokenStore } from '../api/index.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(tokenStore.get() ? 'loading' : 'guest'); // loading | authed | guest

  const clear = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('guest');
  }, []);

  useEffect(() => {
    onUnauthorized(clear);
    if (!tokenStore.get()) return;
    api.me()
      .then((u) => {
        setUser(u);
        setStatus('authed');
      })
      .catch(clear);
  }, [clear]);

  const applySession = useCallback(({ token, user: u }) => {
    tokenStore.set(token);
    setUser(u);
    setStatus('authed');
    return u;
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthed: status === 'authed',
      login: async (email, password) => applySession(await api.login(email, password)),
      register: async (data) => applySession(await api.register(data)),
      logout: async () => {
        try {
          await api.logout();
        } finally {
          clear();
        }
      },
      deleteAccount: async () => {
        await api.deleteAccount();
        clear();
      },
    }),
    [user, status, applySession, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
