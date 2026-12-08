// Uygulama iskeleti ve menü: masaüstünde üst menü, mobilde alt sekme çubuğu.
// NAV_ITEMS rotalarla aynı kalmalı.
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { USE_MOCK } from '../../api/index.js';
import { COLORS, STYLES } from '../../constants/vocab.js';
import { Alert, Button, DiamondIcon, NavIcon } from '../common/index.jsx';

export const NAV_ITEMS = [
  { to: '/kombin', label: 'Kombin İste', short: 'Kombin', icon: 'sparkles' },
  { to: '/gardirop', label: 'Gardırop', short: 'Gardırop', icon: 'shirt' },
  { to: '/kiyafet-ekle', label: 'Kıyafet Ekle', short: 'Ekle', icon: 'plus' },
  { to: '/hesap', label: 'Hesap Ayarları', short: 'Hesap', icon: 'user' },
];

const labels = (list, values) =>
  values.map((v) => list.find((x) => x.value === v)?.label ?? v).join(', ');

export default function AppLayout() {
  const { user, logout, isNewUser, dismissWelcome } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout(); // oturum kapanınca RequireAuth giriş ekranına yönlendirir
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        İçeriğe geç
      </a>

      <header className="navbar">
        <div className="navbar__inner">
          <Link to="/kombin" className="navbar__brand">
            <DiamondIcon size={12} className="navbar__logo" />
            Kombin Asistanı
          </Link>
          <nav className="navbar__menu" aria-label="Ana menü">
            <ul className="navbar__links">
              {NAV_ITEMS.map((n) => (
                <li key={n.to}>
                  <NavLink to={n.to} className="navbar__link">
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="navbar__user">
            <span className="navbar__username" data-testid="navbar-username">
              {user?.name}
            </span>
            <Button variant="ghost" size="sm" onClick={handleLogout} loading={loggingOut} loadingText="Çıkış yapılıyor…">
              Çıkış Yap
            </Button>
          </div>
        </div>
      </header>

      {USE_MOCK && (
        <p className="mock-banner" role="note">
          Demo modu: veriler yalnızca bu tarayıcıda tutuluyor (backend bağlı değil).
        </p>
      )}

      <main id="main" className="page">
        {/* KG-02: kayıttan hemen sonra kısa yönlendirme */}
        {isNewUser && (
          <Alert tone="success" onClose={dismissWelcome}>
            <strong className="welcome-title">Hoş geldin, {user.name}!</strong>
            <span className="welcome-prefs">
              Tarzın: {labels(STYLES, user.style_prefs)} · Renklerin: {labels(COLORS, user.color_prefs)}
            </span>
            İlk adım olarak <Link to="/kiyafet-ekle">gardırobuna kıyafet ekle</Link>; sonra etkinliğini ve
            şehrini seçip kombin iste.
          </Alert>
        )}
        <Outlet />
      </main>

      <nav className="bottomnav" aria-label="Alt menü">
        {NAV_ITEMS.map((n) => (
          <NavLink key={n.to} to={n.to} className="bottomnav-link">
            <NavIcon name={n.icon} />
            <span>{n.short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
