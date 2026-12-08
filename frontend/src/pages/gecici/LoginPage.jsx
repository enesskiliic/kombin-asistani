// GEÇİCİ YER TUTUCU — Kayıt/Giriş ekranı 1. satırdaki ekip arkadaşının görevi
// (KVKK onayı, stil ve renk tercihi). Yönlendirmenin ve diğer ekranların test
// edilebilmesi için yalnızca en sade giriş formu var. Gerçek ekran gelince
// App.jsx'teki import'u değiştirmek yeterli.
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Alert, Button } from '../../components/common/index.jsx';
import { USE_MOCK } from '../../api/index.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      navigate(location.state?.from || '/kombin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-screen">
      <form className="card auth-card" onSubmit={submit}>
        <h1>👗 Kombin Asistanı</h1>
        <p className="muted">Giriş yap</p>
        {USE_MOCK && <Alert type="info">Demo modu: herhangi bir e-posta ve şifre ile giriş yapabilirsiniz.</Alert>}
        {error && <Alert>{error}</Alert>}
        <label className="field">
          <span>E-posta</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="field">
          <span>Şifre</span>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        <Button type="submit" loading={busy} className="btn-block">Giriş yap</Button>
      </form>
    </div>
  );
}
