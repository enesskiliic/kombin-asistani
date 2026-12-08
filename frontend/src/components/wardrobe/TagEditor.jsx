// Etiket onay/düzeltme alanı (İG-06). Yalnızca sözlükten seçim yapılır (VG-05),
// her alan tek dokunuşla değiştirilebilir. Hem Kıyafet Ekle hem Gardırop
// düzenleme ekranında kullanılır.
import { CATEGORIES, COLORS, DEFAULT_SEASON_BY_CATEGORY, PATTERNS, SEASONS } from '../../constants/vocab.js';

const pct = (v) => (typeof v === 'number' ? `%${Math.round(v * 100)}` : null);

export default function TagEditor({ value, onChange, confidence, predicted, idPrefix = 'tag' }) {
  const set = (key, v) => {
    const next = { ...value, [key]: v };
    // Kategori değişince mevsim önerisini de güncelle (kullanıcı sonra değiştirebilir)
    if (key === 'category' && value.season === DEFAULT_SEASON_BY_CATEGORY[value.category]) {
      next.season = DEFAULT_SEASON_BY_CATEGORY[v];
    }
    onChange(next);
  };

  // Güven oranı yalnızca değer hâlâ modelin tahminiyse gösterilir
  const hint = (key) => {
    if (predicted && value[key] !== predicted[key]) return <span className="conf conf-edited">düzeltildi</span>;
    const p = pct(confidence?.[key]);
    return p ? <span className="conf" title="Modelin tahmin güveni">tahmin {p}</span> : null;
  };

  return (
    <div className="tag-editor">
      <fieldset className="tag-group">
        <legend>Kategori {hint('category')}</legend>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <button
              type="button"
              key={c.value}
              className={`chip ${value.category === c.value ? 'chip-on' : ''}`}
              aria-pressed={value.category === c.value}
              onClick={() => set('category', c.value)}
            >
              <span aria-hidden="true">{c.icon}</span> {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="tag-group">
        <legend>Renk {hint('color')}</legend>
        <div className="swatches">
          {COLORS.map((c) => (
            <button
              type="button"
              key={c.value}
              className={`swatch ${value.color === c.value ? 'swatch-on' : ''}`}
              style={{ '--sw': c.hex }}
              aria-pressed={value.color === c.value}
              aria-label={c.label}
              title={c.label}
              onClick={() => set('color', c.value)}
            />
          ))}
        </div>
        <span className="small muted">Seçili: {COLORS.find((c) => c.value === value.color)?.label ?? '—'}</span>
      </fieldset>

      <div className="tag-row">
        <label className="field">
          <span>Desen {hint('pattern')}</span>
          <select id={`${idPrefix}-pattern`} value={value.pattern} onChange={(e) => set('pattern', e.target.value)}>
            {PATTERNS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Mevsim</span>
          <select id={`${idPrefix}-season`} value={value.season} onChange={(e) => set('season', e.target.value)}>
            {SEASONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}
