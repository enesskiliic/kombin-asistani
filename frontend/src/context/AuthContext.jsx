// Oturum durumu. Yönlendirmeler yalnızca RouteGuards içinde yapılır; sayfalar
// giriş/çıkıştan sonra navigate() çağırmaz. Böylece oturum değişikliği ile sayfa
// yönlendirmesi yarışmaz (ör. "geri dönülecek sayfa" bilgisi kaybolmaz).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, onUnauthorized, tokenStore } from '../api/index.js';

const AuthContext = createContext(null);

const SESSION_EXPIRED = {
  notice: 'Oturumunun süresi doldu. Lütfen tekrar giriş yap.',
  returnToPage: true,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(tokenStore.get() ? 'loading' : 'guest'); // loading | authed | guest
  const [isNewUser, setIsNewUser] = useState(false); // kayıttan hemen sonra karşılama (KG-02)
  // Oturum neden kapandı? Giriş ekranındaki mesaj + girişten sonra aynı sayfaya dönülsün mü?
  const [signOut, setSignOut] = useState(null);

  const clear = useCallback((reason = null) => {
    tokenStore.clear();
    setUser(null);
    setIsNewUser(false);
    setSignOut(reason);
    setStatus('guest');
  }, []);

  useEffect(() => {
    onUnauthorized(() => clear(SESSION_EXPIRED));
    if (!tokenStore.get()) return;
    api.me()
      .then((u) => {
        setUser(u);
        setStatus('authed');
      })
      .catch(() => clear());
  }, [clear]);

  const applySession = useCallback(({ token, user: u }, { isNew = false } = {}) => {
    tokenStore.set(token);
    setUser(u);
    setIsNewUser(isNew);
    setSignOut(null);
    setStatus('authed');
    return u;
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthed: status === 'authed',
      isNewUser,
      signOut,
      dismissWelcome: () => setIsNewUser(false),
      login: async (email, password) => applySession(await api.login(email, password)),
      register: async (data) => applySession(await api.register(data), { isNew: true }),
      logout: async () => {
        try {
          await api.logout();
        } finally {
          clear({ notice: 'Çıkış yaptın. Görüşmek üzere!', returnToPage: false });
        }
      },
      updateProfile: async (changes) => {
        const updated = await api.updateMe(changes);
        setUser(updated);
        return updated;
      },
      deleteAccount: async (password) => {
        await api.deleteAccount(password);
        clear({ notice: 'Hesabın ve tüm verilerin kalıcı olarak silindi.', returnToPage: false });
      },
    }),
    [user, status, isNewUser, signOut, applySession, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
