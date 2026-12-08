// Uygulama iskeleti: masaüstünde üst menü, mobilde alt sekme çubuğu (mobil uyum).
// Menü görünümü 1. satırdaki ortak bileşenlerle değiştirilebilir; NAV_ITEMS
// rotalarla aynı kalmalı.
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { USE_MOCK } from '../../api/index.js';

export const NAV_ITEMS = [
  { to: '/kombin', label: 'Kombin', icon: '✨' },
  { to: '/gardirop', label: 'Gardırop', icon: '🗂️' },
  { to: '/kiyafet-ekle', label: 'Ekle', icon: '➕' },
  { to: '/hesap', label: 'Hesap', icon: '👤' },
];

export default function AppLayout() {
  const { user } = useAuth();
  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to="/kombin" className="brand">
          <span aria-hidden="true">👗</span> Kombin Asistanı
        </NavLink>
        <nav className="topnav" aria-label="Ana menü">
          {NAV_ITEMS.map((n) => (
            <NavLink key={n.to} to={n.to} className="topnav-link">
              {n.label}
            </NavLink>
          ))}
        </nav>
        <span className="topbar-user">{user?.name}</span>
      </header>

      {USE_MOCK && (
        <div className="mock-banner">Demo modu: veriler yalnızca bu tarayıcıda tutuluyor (backend bağlı değil).</div>
      )}

      <main className="page">
        <Outlet />
      </main>

      <nav className="bottomnav" aria-label="Alt menü">
        {NAV_ITEMS.map((n) => (
          <NavLink key={n.to} to={n.to} className="bottomnav-link">
            <span className="bottomnav-icon" aria-hidden="true">{n.icon}</span>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
