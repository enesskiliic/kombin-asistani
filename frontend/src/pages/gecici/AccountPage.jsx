// GEÇİCİ YER TUTUCU — Hesap Ayarları (hesap ve veri silme) 1. satırdaki ekip
// arkadaşının görevi. Burada yalnızca çıkış düğmesi var.
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/common/index.jsx';

export default function AccountPage() {
  const { user, logout } = useAuth();
  return (
    <section>
      <h1 className="page-title">Hesap</h1>
      <div className="card">
        <p><strong>{user?.name}</strong></p>
        <p className="muted">{user?.email}</p>
        <p className="muted small">Hesap ayarları ve veri silme ekranı hazırlanıyor.</p>
        <Button variant="secondary" onClick={logout}>Çıkış yap</Button>
      </div>
    </section>
  );
}
