// Kayıt: hesap bilgileri, stil ve renk tercihleri (İG-02), KVKK onayı ve açık rıza (İG-01, GG-07).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert, AuthBrand, Button, Modal, TextField } from '../components/common/index.jsx';
import { KvkkText } from '../components/kvkk/KvkkText.jsx';
import { ColorPicker, StylePicker } from '../components/preferences/PreferencePickers.jsx';
import { KVKK_VERSION } from '../constants/kvkk.js';
import { focusFirstInvalid, validateRegister } from '../utils/validation.js';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  passwordConfirm: '',
  stylePreferences: [],
  colorPreferences: [],
  kvkkInformed: false,
  kvkkConsent: false,
  photoTrainingConsent: false,
};

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [kvkkOpen, setKvkkOpen] = useState(false);

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const onInput = (field) => (event) => setField(field, event.target.value);
  const onCheck = (field) => (event) => setField(field, event.target.checked);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    const nextErrors = validateRegister(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalid();
      return;
    }
    setSubmitting(true);
    try {
      // Gövde biçimi: API_SOZLESMESI.md → POST /auth/register. Yönlendirmeyi GuestOnly yapar.
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        kvkk_consent: form.kvkkInformed && form.kvkkConsent,
        kvkk_version: KVKK_VERSION,
        photo_training_consent: form.photoTrainingConsent,
        style_prefs: form.stylePreferences,
        color_prefs: form.colorPreferences,
      });
    } catch (error) {
      setServerError(error.message || 'Kayıt tamamlanamadı.');
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <AuthBrand tagline="Tarzını tanıyalım, gardırobundan sana özel kombinler önerelim." />
      <div className="card auth-card auth-card--wide">
        <h1>Kayıt Ol</h1>
        <p className="muted">Birkaç adımda hesabını oluştur; tarzını öğrenelim, sana uygun kombinler önerelim.</p>

        {serverError && <Alert tone="error">{serverError}</Alert>}

        <form onSubmit={handleSubmit} noValidate className="form">
          <h2 className="form__section-title">
            <span className="form__section-no">I</span> Hesap bilgileri
          </h2>
          <TextField
            label="Ad veya takma ad"
            autoComplete="nickname"
            value={form.name}
            onChange={onInput('name')}
            error={errors.name}
          />
          <TextField
            label="E-posta"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={onInput('email')}
            error={errors.email}
          />
          <div className="form__row">
            <TextField
              label="Şifre"
              type="password"
              autoComplete="new-password"
              hint="En az 8 karakter; en az bir harf ve bir rakam."
              value={form.password}
              onChange={onInput('password')}
              error={errors.password}
            />
            <TextField
              label="Şifre (tekrar)"
              type="password"
              autoComplete="new-password"
              value={form.passwordConfirm}
              onChange={onInput('passwordConfirm')}
              error={errors.passwordConfirm}
            />
          </div>

          <h2 className="form__section-title">
            <span className="form__section-no">II</span> Stil ve renk tercihleri
          </h2>
          <StylePicker
            value={form.stylePreferences}
            onChange={(value) => setField('stylePreferences', value)}
            error={errors.stylePreferences}
          />
          <ColorPicker
            value={form.colorPreferences}
            onChange={(value) => setField('colorPreferences', value)}
            error={errors.colorPreferences}
          />

          <h2 className="form__section-title">
            <span className="form__section-no">III</span> Kişisel verilerin korunması (KVKK)
          </h2>
          <div className="consent-box">
            <p>
              Kişisel verilerinizin nasıl işlendiğini{' '}
              <button type="button" className="link-button" onClick={() => setKvkkOpen(true)}>
                KVKK Aydınlatma Metni
              </button>
              'nde okuyabilirsiniz.
            </p>
            <Checkbox checked={form.kvkkInformed} onChange={onCheck('kvkkInformed')} error={errors.kvkkInformed} required>
              KVKK Aydınlatma Metni'ni okudum ve anladım.
            </Checkbox>
            <Checkbox checked={form.kvkkConsent} onChange={onCheck('kvkkConsent')} error={errors.kvkkConsent} required>
              Kişisel verilerimin kombin önerisi hizmeti amacıyla işlenmesine açık rıza veriyorum.
            </Checkbox>
            <Checkbox checked={form.photoTrainingConsent} onChange={onCheck('photoTrainingConsent')}>
              <span className="muted">(İsteğe bağlı)</span> Kıyafet fotoğraflarımın yapay zeka modelinin
              geliştirilmesinde kullanılmasına izin veriyorum.
            </Checkbox>
          </div>

          <Button type="submit" block loading={submitting} loadingText="Hesap oluşturuluyor…">
            Hesabımı Oluştur
          </Button>
        </form>

        <p className="auth-card__switch">
          Zaten hesabın var mı? <Link to="/giris">Giriş yap</Link>
        </p>
      </div>

      <Modal
        open={kvkkOpen}
        title="KVKK Aydınlatma Metni"
        size="lg"
        onClose={() => setKvkkOpen(false)}
        footer={
          <Button
            onClick={() => {
              setField('kvkkInformed', true);
              setKvkkOpen(false);
            }}
          >
            Okudum, anladım
          </Button>
        }
      >
        <KvkkText />
      </Modal>
    </section>
  );
}

function Checkbox({ checked, onChange, error, required, children }) {
  return (
    <div className="checkbox-field">
      <label className="checkbox">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          aria-required={required || undefined}
          aria-invalid={error ? 'true' : undefined}
        />
        <span>
          {children}
          {required && <span className="required-mark"> *</span>}
        </span>
      </label>
      {error && <p className="field__error">{error}</p>}
    </div>
  );
}
