import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageLoader } from '../common/index.jsx';

// Oturum açmamış kullanıcıyı giriş ekranına yönlendirir. Kullanıcı kendisi çıkış
// yapmadıysa (adres yazdıysa ya da oturum süresi dolduysa) girişten sonra aynı sayfaya döner.
export function RequireAuth() {
  const { status, signOut } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageLoader message="Oturum kontrol ediliyor…" />;
  if (status !== 'authed') {
    const returnToPage = !signOut || signOut.returnToPage;
    return <Navigate to="/giris" replace state={returnToPage ? { from: location.pathname } : undefined} />;
  }
  return <Outlet />;
}

// Oturum açık kullanıcıyı giriş / kayıt ekranlarından uygulamaya (ya da başta istediği sayfaya) yönlendirir.
export function GuestOnly() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageLoader message="Oturum kontrol ediliyor…" />;
  if (status === 'authed') return <Navigate to={location.state?.from ?? '/kombin'} replace />;
  return <Outlet />;
}
