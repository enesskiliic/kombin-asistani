// Uyarı kutusu. type (ya da tone): error | success | info.
// action: sağda gösterilecek düğme (ör. "Tekrar dene"); onClose: kapatma düğmesi.
export function Alert({ type, tone, children, action, onClose }) {
  const kind = tone ?? type ?? 'error';
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <div className="alert__body">{children}</div>
      {action}
      {onClose && (
        <button type="button" className="alert__close" onClick={onClose} aria-label="Uyarıyı kapat">
          ×
        </button>
      )}
    </div>
  );
}
