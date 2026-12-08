// Yönlendirmeler. 1. satırdaki ekranlar (Giriş/Kayıt, Hesap Ayarları) hazır
// olduğunda yalnızca aşağıdaki "GEÇİCİ" import'ları değiştirilir.
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import { GuestOnly, RequireAuth } from './components/layout/RouteGuards.jsx';
import WardrobePage from './pages/WardrobePage.jsx';
import AddClothingPage from './pages/AddClothingPage.jsx';
import RecommendPage from './pages/RecommendPage.jsx';
import { EmptyState } from './components/common/index.jsx';

// GEÇİCİ — 1. satır (ekip arkadaşı) kendi ekranlarıyla değiştirecek
import LoginPage from './pages/gecici/LoginPage.jsx';
import AccountPage from './pages/gecici/AccountPage.jsx';
const RegisterPage = LoginPage;

function NotFound() {
  return (
    <EmptyState icon="🧭" title="Sayfa bulunamadı" action={<Link to="/kombin" className="btn btn-primary">Ana sayfaya dön</Link>} />
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/giris" element={<LoginPage />} />
        <Route path="/kayit" element={<RegisterPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/kombin" replace />} />
          <Route path="/kombin" element={<RecommendPage />} />
          <Route path="/gardirop" element={<WardrobePage />} />
          <Route path="/kiyafet-ekle" element={<AddClothingPage />} />
          <Route path="/hesap" element={<AccountPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
