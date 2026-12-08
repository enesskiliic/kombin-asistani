import { Spinner } from './Spinner.jsx';

/**
 * Ortak düğme.
 * variant: primary | secondary | danger | ghost | ghost-danger
 * size: sm | lg (varsayılan orta)
 * loading: true iken düğme kilitlenir ve yükleme göstergesi gösterilir; loadingText verilirse metin değişir.
 * block: tam genişlik (className="btn-block" de çalışır).
 */
export function Button({
  variant = 'primary',
  size,
  loading = false,
  loadingText,
  block = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}) {
  const cls = [
    'btn',
    `btn-${variant}`,
    size === 'sm' && 'btn-sm',
    size === 'lg' && 'btn-lg',
    block && 'btn-block',
    loading && 'btn-loading',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <Spinner size="sm" inline label={loadingText ?? 'İşleniyor…'} />}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}
