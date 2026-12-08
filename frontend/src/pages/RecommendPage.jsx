// Kombin İste (İG-08, İG-09, İG-13) ve öneri kartları (İG-11, İG-12).
// Akış (Şekil 3.20): etkinlik + şehir → hava durumu → aday kombinler →
// gerekçeli öneriler; gardıropta zorunlu kategori eksikse uyarı.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/index.js';
import { CITIES, EVENTS, categoryLabel, eventLabel } from '../constants/vocab.js';
import { Alert, Button, EmptyState } from '../components/common/index.jsx';
import OutfitCard from '../components/outfit/OutfitCard.jsx';

const LAST_CITY_KEY = 'ka_last_city';

// Uzun süren istekte kullanıcıya hangi adımda olunduğunu göster
const STEPS = ['Hava durumu alınıyor…', 'Gardırobun taranıyor…', 'Kombinler hazırlanıyor…', 'Gerekçeler yazılıyor…'];

function weatherIcon(w) {
  if (w.precipitation) return w.temperature <= 1 ? '🌨️' : '🌧️';
  if (w.condition?.includes('bulut')) return '⛅';
  return w.temperature >= 18 ? '☀️' : '🌤️';
}

export default function RecommendPage() {
  const [event, setEvent] = useState('');
  const [city, setCity] = useState(() => localStorage.getItem(LAST_CITY_KEY) || 'Eskişehir');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 700);
    return () => clearInterval(t);
  }, [loading]);

  const submit = async (e) => {
    e.preventDefault();
    if (!event) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    localStorage.setItem(LAST_CITY_KEY, city);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api.recommend({ event, city }, { signal: controller.signal }));
    } catch (err) {
      if (err.name !== 'AbortError') setError(err);
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  };

  const missing = error?.code === 'missing_category' ? error.details?.missing || [] : null;

  return (
    <section>
      <h1 className="page-title">Bugün ne giysem?</h1>

      <form className="card request-form" onSubmit={submit}>
        <fieldset className="tag-group">
          <legend>Etkinlik</legend>
          <div className="chips">
            {EVENTS.map((ev) => (
              <button
                type="button"
                key={ev.value}
                className={`chip chip-lg ${event === ev.value ? 'chip-on' : ''}`}
                aria-pressed={event === ev.value}
                onClick={() => setEvent(ev.value)}
              >
                <span aria-hidden="true">{ev.icon}</span> {ev.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="request-row">
          <label className="field">
            <span>Şehir</span>
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <Button type="submit" loading={loading} disabled={!event} className="request-submit">
            {loading ? 'Hazırlanıyor' : 'Kombin öner'}
          </Button>
        </div>
        {!event && <p className="small muted">Önce etkinlik türünü seç.</p>}
      </form>

      {loading && (
        <div className="progress-card card" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <span>{STEPS[step]}</span>
        </div>
      )}

      {missing && (
        <EmptyState
          icon="🧩"
          title="Gardırobunda eksik parça var"
          action={<Link to="/kiyafet-ekle" className="btn btn-primary">Kıyafet ekle</Link>}
        >
          Kombin oluşturabilmem için en az bir {missing.map((m) => categoryLabel(m).toLowerCase()).join(', ')} eklemelisin.
        </EmptyState>
      )}

      {error && !missing && (
        <Alert action={<Button size="sm" variant="secondary" onClick={submit}>Tekrar dene</Button>}>
          {error.message}
        </Alert>
      )}

      {result && (
        <>
          <div className="weather-bar card">
            <span className="weather-icon" aria-hidden="true">{weatherIcon(result.weather)}</span>
            <div>
              <strong>{result.weather.city} · {Math.round(result.weather.temperature)}°C</strong>
              <div className="small muted">
                {result.weather.condition}{result.weather.precipitation ? ' · yağış bekleniyor' : ''} · {eventLabel(result.event || event)}
              </div>
            </div>
          </div>

          {result.outfits.length === 0 ? (
            <EmptyState icon="🤔" title="Uygun kombin bulunamadı">
              Bu hava ve etkinlik için gardırobunda uyumlu parça bulamadım. Farklı mevsimlere uygun birkaç kıyafet eklemeyi dene.
            </EmptyState>
          ) : (
            <div className="outfit-list">
              {result.outfits.map((o, i) => <OutfitCard key={o.id} outfit={o} index={i} />)}
            </div>
          )}
        </>
      )}

      {!loading && !result && !error && (
        <p className="muted small center">
          Öneriler yalnızca kendi gardırobundaki kıyafetlerden oluşturulur ve her kombinin neden seçildiği yazılır.
        </p>
      )}
    </section>
  );
}
