// Kıyafet Ekle (İG-04, İG-05, İG-06, KG-05, FG-05)
// Akış (Şekil 3.19): fotoğraf(lar) seç → türü/boyutu kontrol et → yükle ve etiket
// tahmini al → kullanıcı onaylar ya da düzeltir → kıyafet kaydı oluşur.
// Birden çok fotoğraf art arda seçilebilir; her biri kendi kartında ilerler.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/index.js';
import { UPLOAD_RULES, categoryLabel } from '../constants/vocab.js';
import { validateImageFile } from '../utils/image.js';
import { Alert, Button } from '../components/common/index.jsx';
import TagEditor from '../components/wardrobe/TagEditor.jsx';

const CONCURRENCY = 2;
let seq = 0;

const STATUS_TEXT = {
  queued: 'Sırada',
  uploading: 'Yükleniyor ve tanınıyor…',
  review: 'Etiketleri kontrol et',
  saving: 'Kaydediliyor…',
  saved: 'Gardıroba eklendi',
  error: 'Hata',
};

export default function AddClothingPage() {
  const [entries, setEntries] = useState([]);
  const [rejected, setRejected] = useState([]);
  const [showGuide, setShowGuide] = useState(() => localStorage.getItem('ka_guide_seen') !== '1');
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  const patch = (id, changes) => setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...changes } : e)));

  // Sayfadan çıkınca önizleme URL'lerini serbest bırak
  useEffect(() => () => entriesRef.current.forEach((e) => URL.revokeObjectURL(e.preview)), []);

  // Kuyruk: aynı anda en fazla CONCURRENCY yükleme
  useEffect(() => {
    const active = entries.filter((e) => e.status === 'uploading').length;
    const next = entries.filter((e) => e.status === 'queued').slice(0, CONCURRENCY - active);
    next.forEach((entry) => {
      patch(entry.id, { status: 'uploading' });
      api.predictClothing(entry.file)
        .then((res) =>
          patch(entry.id, {
            status: 'review',
            photoKey: res.photo_key,
            photoUrl: res.photo_url,
            tags: { ...res.predicted },
            predicted: { ...res.predicted },
            confidence: res.confidence,
          }),
        )
        .catch((err) => patch(entry.id, { status: 'error', error: err.message, failedStep: 'upload' }));
    });
  }, [entries]);

  const addFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const bad = [];
    const good = [];
    files.forEach((f) => {
      const err = validateImageFile(f);
      if (err) bad.push(err);
      else good.push(f);
    });
    const room = UPLOAD_RULES.maxFilesPerBatch - entries.filter((e) => e.status !== 'saved').length;
    if (good.length > room) {
      bad.push(`Aynı anda en fazla ${UPLOAD_RULES.maxFilesPerBatch} fotoğraf işlenebilir; ${good.length - room} fotoğraf eklenmedi.`);
      good.length = Math.max(0, room);
    }
    setRejected(bad);
    setEntries((list) => [
      ...list,
      ...good.map((file) => ({ id: ++seq, file, preview: URL.createObjectURL(file), status: 'queued' })),
    ]);
  };

  const onPick = (e) => {
    addFiles(e.target.files);
    e.target.value = ''; // aynı dosya tekrar seçilebilsin
  };

  const confirm = async (entry) => {
    patch(entry.id, { status: 'saving', error: null });
    try {
      const item = await api.createClothing({ photo_key: entry.photoKey, ...entry.tags });
      patch(entry.id, { status: 'saved', savedItem: item });
    } catch (err) {
      patch(entry.id, { status: 'error', error: err.message, failedStep: 'save' });
    }
  };

  const retry = (entry) => patch(entry.id, entry.failedStep === 'save' ? { status: 'review', error: null } : { status: 'queued', error: null });

  const discard = (entry) => {
    URL.revokeObjectURL(entry.preview);
    setEntries((list) => list.filter((e) => e.id !== entry.id));
  };

  const inReview = entries.filter((e) => e.status === 'review');
  const savedCount = entries.filter((e) => e.status === 'saved').length;
  const busy = entries.some((e) => ['queued', 'uploading', 'saving'].includes(e.status));

  const closeGuide = () => {
    localStorage.setItem('ka_guide_seen', '1');
    setShowGuide(false);
  };

  return (
    <section>
      <div className="page-head">
        <h1 className="page-title">Kıyafet ekle</h1>
        {!showGuide && <button className="link-btn" onClick={() => setShowGuide(true)}>Çekim ipuçları</button>}
      </div>

      {showGuide && (
        <div className="card guide">
          <h2>📸 İyi bir fotoğraf için</h2>
          <ul>
            <li>Her fotoğrafta <strong>tek parça</strong> kıyafet olsun.</li>
            <li>Kıyafeti <strong>düz bir zemine</strong> serin ya da askıya asın.</li>
            <li><strong>Yeterli ışık</strong> olsun; renk tahmini daha doğru çıkar.</li>
          </ul>
          <p className="small muted">Fotoğraflarınız yalnızca gardırobunuz için kullanılır; açık rızanız olmadan model eğitiminde kullanılmaz.</p>
          <Button size="sm" variant="secondary" onClick={closeGuide}>Anladım</Button>
        </div>
      )}

      <div
        className="dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          addFiles(e.dataTransfer.files);
        }}
      >
        <p>Fotoğrafları buraya sürükleyin ya da seçin</p>
        <div className="dropzone-actions">
          <Button onClick={() => galleryRef.current.click()}>🖼️ Galeriden seç</Button>
          <Button variant="secondary" onClick={() => cameraRef.current.click()}>📷 Fotoğraf çek</Button>
        </div>
        <p className="small muted">
          JPG, PNG veya WEBP · en fazla {UPLOAD_RULES.maxSizeMB} MB · bir seferde {UPLOAD_RULES.maxFilesPerBatch} fotoğrafa kadar
        </p>
        <input ref={galleryRef} type="file" accept={UPLOAD_RULES.acceptedTypes.join(',')} multiple hidden onChange={onPick} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={onPick} />
      </div>

      {rejected.length > 0 && (
        <Alert>
          <ul className="plain-list">{rejected.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </Alert>
      )}

      {entries.length > 0 && (
        <div className="queue-head">
          <span>
            {savedCount}/{entries.length} kıyafet eklendi
            {busy && ' · işlem sürüyor'}
          </span>
          {inReview.length > 1 && (
            <Button size="sm" onClick={() => inReview.forEach(confirm)}>Tümünü onayla ({inReview.length})</Button>
          )}
        </div>
      )}

      <ul className="upload-list">
        {entries.map((entry) => (
          <li key={entry.id} className={`card upload-item status-${entry.status}`}>
            <div className="upload-photo-wrap">
              <img src={entry.photoUrl || entry.preview} alt={entry.file.name} className="upload-photo" />
              {['queued', 'uploading', 'saving'].includes(entry.status) && (
                <div className="photo-overlay"><span className="spinner" aria-hidden="true" /></div>
              )}
            </div>
            <div className="upload-body">
              <div className="upload-status" role="status">
                <span className={`badge badge-${entry.status}`}>{STATUS_TEXT[entry.status]}</span>
                <span className="small muted file-name">{entry.file.name}</span>
              </div>

              {entry.status === 'review' && (
                <>
                  <p className="small muted">Sistem tahminini aşağıda gördün; yanlış olan varsa dokunarak düzelt.</p>
                  <TagEditor
                    idPrefix={`up-${entry.id}`}
                    value={entry.tags}
                    confidence={entry.confidence}
                    predicted={entry.predicted}
                    onChange={(tags) => patch(entry.id, { tags })}
                  />
                  <div className="row-actions">
                    <Button variant="secondary" onClick={() => discard(entry)}>Vazgeç</Button>
                    <Button onClick={() => confirm(entry)}>Onayla ve ekle</Button>
                  </div>
                </>
              )}

              {entry.status === 'saved' && (
                <p className="small">✅ {categoryLabel(entry.savedItem.category)} gardırobuna eklendi.</p>
              )}

              {entry.status === 'error' && (
                <>
                  <Alert>{entry.error}</Alert>
                  <div className="row-actions">
                    <Button variant="secondary" onClick={() => discard(entry)}>Kaldır</Button>
                    <Button onClick={() => retry(entry)}>Tekrar dene</Button>
                  </div>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {savedCount > 0 && !busy && inReview.length === 0 && (
        <div className="done-actions">
          <Link to="/gardirop" className="btn btn-secondary">Gardıroba git</Link>
          <Link to="/kombin" className="btn btn-primary">Kombin iste</Link>
        </div>
      )}
    </section>
  );
}
