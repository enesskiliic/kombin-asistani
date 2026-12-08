// Giriş (İG-03).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert, AuthBrand, Button, TextField } from '../components/common/index.jsx';
import { focusFirstInvalid, validateLogin } from '../utils/validation.js';

export default function LoginPage() {
  const { login, signOut } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(signOut?.notice ?? '');

  const update = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    const nextErrors = validateLogin(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalid();
      return;
    }
    setSubmitting(true);
    try {
      await login(form.email.trim(), form.password); // yönlendirmeyi GuestOnly yapar
    } catch (error) {
      setServerError(error.message || 'Giriş yapılamadı.');
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <AuthBrand tagline="Gardırobun, hava durumu ve senin tarzın." />
      <div className="card auth-card">
        <h1>Giriş Yap</h1>
        <p className="muted">Gardırobuna ve kombin önerilerine ulaşmak için giriş yap.</p>

        {notice && (
          <Alert tone="success" onClose={() => setNotice('')}>
            {notice}
          </Alert>
        )}
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <form onSubmit={handleSubmit} noValidate className="form">
          <TextField
            label="E-posta"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={update('email')}
            error={errors.email}
          />
          <TextField
            label="Şifre"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update('password')}
            error={errors.password}
          />
          <Button type="submit" block loading={submitting} loadingText="Giriş yapılıyor…">
            Giriş Yap
          </Button>
        </form>

        <p className="auth-card__switch">
          Hesabın yok mu? <Link to="/kayit">Kayıt ol</Link>
        </p>
      </div>
    </section>
  );
}
