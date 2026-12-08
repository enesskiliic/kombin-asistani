// Öneri kartı: kombin parçaları, gerekçe metni (İG-11, her zaman görünür)
// ve beğen / beğenme geri bildirimi (İG-12).
import { useState } from 'react';
import { api } from '../../api/index.js';
import { CATEGORIES, categoryLabel } from '../../constants/vocab.js';
import { ClothingPhoto, TagSummary } from '../wardrobe/ClothingThumb.jsx';

const ORDER = Object.fromEntries(CATEGORIES.map((c, i) => [c.value, i]));
// Görsel sıralama: dış giyim, üst, alt, ayakkabı
const sortItems = (items) =>
  [...items].sort((a, b) => {
    const rank = (c) => (c === 'dis_giyim' ? -1 : ORDER[c]);
    return rank(a.category) - rank(b.category);
  });

export default function OutfitCard({ outfit, index }) {
  const [liked, setLiked] = useState(outfit.liked ?? null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const vote = async (value) => {
    if (liked === value) return; // zaten seçili; fikrini değiştirmek için diğer düğmeye basılır
    const next = value;
    const prev = liked;
    setLiked(next); // iyimser güncelleme
    setSending(true);
    setError(null);
    try {
      await api.sendFeedback(outfit.id, next);
    } catch (e) {
      setLiked(prev);
      setError(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="card outfit-card" aria-label={`Kombin önerisi ${index + 1}`}>
      <header className="outfit-head">
        <h3>Kombin {index + 1}</h3>
        {outfit.source === 'rule' && (
          <span className="badge badge-muted" title="Yapay zekâ servisine ulaşılamadı; kural tabanlı öneri gösteriliyor">
            Yedek öneri
          </span>
        )}
      </header>

      <ul className={`outfit-items n${outfit.items.length}`}>
        {sortItems(outfit.items).map((item) => (
          <li key={item.id} className="outfit-item">
            <ClothingPhoto item={item} />
            <span className="small"><strong>{categoryLabel(item.category)}</strong></span>
            <TagSummary item={item} />
          </li>
        ))}
      </ul>

      <div className="reason">
        <span className="reason-label">Neden bu kombin?</span>
        <p>{outfit.reason}</p>
      </div>

      <div className="feedback" role="group" aria-label="Bu öneriyi değerlendir">
        <button
          className={`fb-btn ${liked === true ? 'fb-on fb-like' : ''}`}
          aria-pressed={liked === true}
          onClick={() => vote(true)}
          disabled={sending}
        >
          👍 Beğendim
        </button>
        <button
          className={`fb-btn ${liked === false ? 'fb-on fb-dislike' : ''}`}
          aria-pressed={liked === false}
          onClick={() => vote(false)}
          disabled={sending}
        >
          👎 Beğenmedim
        </button>
      </div>
      {liked !== null && !error && (
        <p className="small muted fb-note">Teşekkürler, sonraki önerilerde dikkate alınacak.</p>
      )}
      {error && <p className="small error-text">{error}</p>}
    </article>
  );
}
