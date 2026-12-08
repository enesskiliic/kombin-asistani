import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner } from '../common/index.jsx';

// Oturum açmamış kullanıcıyı giriş ekranına yönlendirir, dönüş adresini saklar.
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <div className="center-screen"><Spinner /></div>;
  if (status !== 'authed') return <Navigate to="/giris" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

// Oturum açık kullanıcıyı giriş / kayıt ekranlarından uygulamaya yönlendirir.
export function GuestOnly() {
  const { status } = useAuth();
  if (status === 'loading') return <div className="center-screen"><Spinner /></div>;
  if (status === 'authed') return <Navigate to="/kombin" replace />;
  return <Outlet />;
}
