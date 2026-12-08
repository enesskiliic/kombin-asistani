// Yükleme göstergesi. Ekran okuyucular "label" metnini duyar (role="status").
// inline: düğme içinde kullanılan küçük sürüm (etiket görünmez, yalnızca okunur).
export function Spinner({ label = 'Yükleniyor…', size = 'md', inline = false }) {
  if (inline) {
    return (
      <span className="spinner-inline-wrap" role="status">
        <span className={`spinner spinner-${size}`} aria-hidden="true" />
        <span className="visually-hidden">{label}</span>
      </span>
    );
  }
  return (
    <div className="spinner-wrap" role="status" aria-live="polite">
      <span className={`spinner spinner-${size}`} aria-hidden="true" />
      {label && <span className="spinner-label">{label}</span>}
    </div>
  );
}

// Sayfa ya da bölüm yüklenirken ortalanmış gösterge.
export function PageLoader({ message = 'Yükleniyor…' }) {
  return (
    <div className="page-loader" data-testid="page-loader">
      <Spinner size="lg" label={message} />
    </div>
  );
}
