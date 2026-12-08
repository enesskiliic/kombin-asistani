import { categoryIcon, categoryLabel, colorHex, colorLabel, patternLabel } from '../../constants/vocab.js';

// Kıyafet görseli + etiket özeti. Gardırop ızgarasında ve öneri kartlarında kullanılır.
export function ClothingPhoto({ item, className = '' }) {
  return item.photo_url ? (
    <img className={`cloth-photo ${className}`} src={item.photo_url} alt={describeItem(item)} loading="lazy" />
  ) : (
    <div className={`cloth-photo cloth-photo-empty ${className}`} aria-label={describeItem(item)}>
      {categoryIcon(item.category)}
    </div>
  );
}

export function describeItem(item) {
  return `${colorLabel(item.color)} ${patternLabel(item.pattern).toLowerCase()} ${categoryLabel(item.category).toLowerCase()}`;
}

export function TagSummary({ item }) {
  return (
    <div className="tag-summary">
      <span className="dot" style={{ background: colorHex(item.color) }} aria-hidden="true" />
      <span>{colorLabel(item.color)}</span>
      {item.pattern !== 'duz' && <span className="muted">· {patternLabel(item.pattern)}</span>}
    </div>
  );
}
