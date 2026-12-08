// Hesap Ayarları: profil ve tercihler (İG-02), KVKK bilgisi (VG-08),
// gardırop verilerini silme ve hesabı silme (İG-15, VG-09, GG-07).
import { useEffect, useState } from 'react';
import { api } from '../api/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert, Button, Modal, Spinner, TextField } from '../components/common/index.jsx';
import { KvkkText } from '../components/kvkk/KvkkText.jsx';
import { ColorPicker, StylePicker } from '../components/preferences/PreferencePickers.jsx';

const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('tr-TR', { dateStyle: 'long' }) : '—');
const sameItems = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

export default function AccountSettingsPage() {
  const { logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  return (
    <section>
      <header className="page-intro">
        <div className="page-head">
          <h1 className="page-title">Hesap Ayarları</h1>
          {/* Mobilde üst menü gizli olduğundan çıkış burada da var */}
          <Button
            variant="ghost"
            size="sm"
            loading={loggingOut}
            onClick={async () => {
              setLoggingOut(true);
              await logout();
            }}
          >
            Oturumu Kapat
          </Button>
        </div>
        <p className="muted">Profilini, tercihlerini ve kişisel verilerini buradan yönetebilirsin.</p>
      </header>
      <ProfileSection />
      <PrivacySection />
      <DataSection />
      <DangerZone />
    </section>
  );
}

function ProfileSection() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user.name);
  const [styles, setStyles] = useState(user.style_prefs ?? []);
  const [colors, setColors] = useState(user.color_prefs ?? []);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const dirty =
    name.trim() !== user.name ||
    !sameItems(styles, user.style_prefs ?? []) ||
    !sameItems(colors, user.color_prefs ?? []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Ad veya takma ad gerekli.';
    if (styles.length === 0) nextErrors.styles = 'En az bir stil seçin.';
    if (colors.length === 0) nextErrors.colors = 'En az bir renk seçin.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSaving(true);
    setMessage(null);
    try {
      await updateProfile({ name: name.trim(), style_prefs: styles, color_prefs: colors });
      setMessage({ tone: 'success', text: 'Değişiklikler kaydedildi.' });
    } catch (error) {
      setMessage({ tone: 'error', text: error.message || 'Değişiklikler kaydedilemedi.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card settings-section" aria-labelledby="profile-title">
      <h2 id="profile-title">Profil ve tercihler</h2>
      <form onSubmit={handleSubmit} noValidate className="form">
        <div className="form__row">
          <TextField label="Ad veya takma ad" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          <TextField label="E-posta" value={user.email} readOnly disabled hint="E-posta adresi değiştirilemez." />
        </div>
        <StylePicker value={styles} onChange={setStyles} error={errors.styles} />
        <ColorPicker value={colors} onChange={setColors} error={errors.colors} />
        {message && (
          <Alert tone={message.tone} onClose={() => setMessage(null)}>
            {message.text}
          </Alert>
        )}
        <div className="form__actions">
          <Button type="submit" loading={saving} loadingText="Kaydediliyor…" disabled={!dirty}>
            Değişiklikleri Kaydet
          </Button>
        </div>
      </form>
    </section>
  );
}

function PrivacySection() {
  const { user, updateProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [kvkkOpen, setKvkkOpen] = useState(false);
  const consent = Boolean(user.photo_training_consent);

  const toggleConsent = async () => {
    setSaving(true);
    setError('');
    try {
      await updateProfile({ photo_training_consent: !consent });
    } catch (err) {
      setError(err.message || 'Tercih güncellenemedi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card settings-section" aria-labelledby="privacy-title">
      <h2 id="privacy-title">Gizlilik ve KVKK</h2>
      <dl className="info-list">
        <div>
          <dt>Aydınlatma metni onayı</dt>
          <dd>
            {formatDate(user.kvkk_consent_at)} (sürüm {user.kvkk_version ?? '—'}){' '}
            <button type="button" className="link-button" onClick={() => setKvkkOpen(true)}>
              Metni görüntüle
            </button>
          </dd>
        </div>
        <div>
          <dt>Fotoğraflarımın model eğitiminde kullanılması</dt>
          <dd className="inline-actions">
            <span data-testid="photo-consent-status">{consent ? 'İzin verildi' : 'İzin verilmedi'}</span>
            <Button variant="secondary" size="sm" onClick={toggleConsent} loading={saving}>
              {consent ? 'İzni geri al' : 'İzin ver'}
            </Button>
          </dd>
        </div>
      </dl>
      {error && <Alert tone="error">{error}</Alert>}
      <Modal open={kvkkOpen} title="KVKK Aydınlatma Metni" size="lg" onClose={() => setKvkkOpen(false)}>
        <KvkkText />
      </Modal>
    </section>
  );
}

function DataSection() {
  const [summary, setSummary] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getDataSummary()
      .then((data) => !cancelled && setSummary(data))
      .catch((err) => !cancelled && setLoadError(err.message || 'Veri özeti alınamadı.'));
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      setSummary(await api.deleteMyData());
      setMessage({ tone: 'success', text: 'Gardırop, kombin ve geri bildirim verilerin silindi.' });
    } catch (err) {
      setMessage({ tone: 'error', text: err.message || 'Veriler silinemedi.' });
    } finally {
      setConfirmOpen(false);
      setDeleting(false);
    }
  };

  const isEmpty = summary && summary.clothes + summary.outfits + summary.feedback === 0;

  return (
    <section className="card settings-section" aria-labelledby="data-title">
      <h2 id="data-title">Verilerim</h2>
      <p className="muted">
        Hesabını koruyarak kıyafetlerini, fotoğraflarını, kombin geçmişini ve geri bildirimlerini silebilirsin. Stil
        tercihlerin ve hesabın silinmez.
      </p>

      {!summary && !loadError && <Spinner label="Veri özeti yükleniyor…" />}
      {loadError && <Alert tone="error">{loadError}</Alert>}
      {summary && (
        <ul className="stat-list" data-testid="data-summary">
          <li>
            <strong data-testid="count-clothes">{summary.clothes}</strong> kıyafet ve fotoğraf
          </li>
          <li>
            <strong data-testid="count-outfits">{summary.outfits}</strong> kombin önerisi
          </li>
          <li>
            <strong data-testid="count-feedback">{summary.feedback}</strong> geri bildirim
          </li>
        </ul>
      )}

      {message && (
        <Alert tone={message.tone} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <div className="form__actions">
        <Button variant="secondary" onClick={() => setConfirmOpen(true)} disabled={!summary || isEmpty}>
          Gardırop Verilerimi Sil
        </Button>
      </div>

      <Modal
        open={confirmOpen}
        title="Gardırop verileri silinsin mi?"
        onClose={() => !deleting && setConfirmOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={deleting}>
              Vazgeç
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting} loadingText="Siliniyor…">
              Evet, Verilerimi Sil
            </Button>
          </>
        }
      >
        <p>
          Tüm kıyafetlerin, fotoğrafların, kombin geçmişin ve geri bildirimlerin kalıcı olarak silinecek.{' '}
          <strong>Bu işlem geri alınamaz.</strong>
        </p>
      </Modal>
    </section>
  );
}

function DangerZone() {
  const { deleteAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    if (deleting) return;
    setOpen(false);
    setPassword('');
    setAcknowledged(false);
    setError('');
  };

  const handleDelete = async (event) => {
    event.preventDefault();
    if (!password) {
      setError('Hesabını silmek için şifreni girmelisin.');
      return;
    }
    setDeleting(true);
    setError('');
    try {
      await deleteAccount(password); // oturum kapanınca giriş ekranına yönlendirilir
    } catch (err) {
      setError(err.message || 'Hesap silinemedi.');
      setDeleting(false);
    }
  };

  return (
    <section className="card settings-section settings-section--danger" aria-labelledby="danger-title">
      <h2 id="danger-title">Hesabı sil</h2>
      <p className="muted">
        Hesabın; kıyafetlerin, fotoğrafların, kombin ve geri bildirim kayıtlarınla birlikte kalıcı olarak silinir
        (KVKK kapsamında silme hakkı).
      </p>
      <div className="form__actions">
        <Button variant="danger" onClick={() => setOpen(true)}>
          Hesabımı Sil
        </Button>
      </div>

      <Modal open={open} title="Hesabın kalıcı olarak silinsin mi?" onClose={close}>
        <form onSubmit={handleDelete} className="form" noValidate>
          <p>
            Bu işlem <strong>geri alınamaz</strong>. Hesabın ve sana ait tüm veriler silinecek.
          </p>
          <TextField
            label="Onaylamak için şifreni gir"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <label className="checkbox">
            <input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} />
            <span>Hesabımın ve tüm verilerimin geri alınamaz şekilde silineceğini anlıyorum.</span>
          </label>
          {error && <Alert tone="error">{error}</Alert>}
          <div className="modal__footer modal__footer--inline">
            <Button variant="ghost" onClick={close} disabled={deleting}>
              Vazgeç
            </Button>
            <Button type="submit" variant="danger" disabled={!acknowledged} loading={deleting} loadingText="Hesap siliniyor…">
              Hesabımı Kalıcı Olarak Sil
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
