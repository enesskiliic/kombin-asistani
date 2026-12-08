// Yönlendirmeler. Oturum kontrolü ve yönlendirmeler RouteGuards içinde yapılır.
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import { GuestOnly, RequireAuth } from './components/layout/RouteGuards.jsx';
import WardrobePage from './pages/WardrobePage.jsx';
import AddClothingPage from './pages/AddClothingPage.jsx';
import RecommendPage from './pages/RecommendPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AccountSettingsPage from './pages/AccountSettingsPage.jsx';
import { EmptyState } from './components/common/index.jsx';

function NotFound() {
  return (
    <EmptyState
      title="Sayfa bulunamadı"
      action={<Link to="/kombin" className="btn btn-primary">Ana sayfaya dön</Link>}
    >
      Aradığın sayfa taşınmış ya da hiç var olmamış olabilir.
    </EmptyState>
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
          <Route path="/hesap" element={<AccountSettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
