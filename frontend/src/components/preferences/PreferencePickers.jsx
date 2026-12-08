// İG-02: Stil ve renk tercihi seçicileri (Kayıt ve Hesap Ayarları'nda ortak).
// Değerler vocab.js sözlüğündendir (VG-05); renkler gardırop etiketleriyle aynı listedir.
import { COLORS, STYLES } from '../../constants/vocab.js';
import { CheckIcon } from '../common/index.jsx';

const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

function ErrorText({ id, error }) {
  return error ? (
    <p id={id} className="field__error">
      {error}
    </p>
  ) : null;
}

export function StylePicker({ value, onChange, error, legend = 'Stil tercihleriniz' }) {
  return (
    <fieldset className="picker" aria-describedby={error ? 'style-error' : undefined} data-testid="style-picker">
      <legend className="field__label">{legend}</legend>
      <p className="field__hint">Birden fazla seçebilirsiniz. İlk önerileriniz bu seçime göre hazırlanır.</p>
      <div className="style-grid">
        {STYLES.map((option, index) => (
          <label key={option.value} className="style-card">
            <input
              type="checkbox"
              checked={value.includes(option.value)}
              onChange={() => onChange(toggle(value, option.value))}
              aria-invalid={error && index === 0 ? 'true' : undefined}
            />
            <span className="style-card__body">
              <span className="style-card__check">
                <CheckIcon size={12} />
              </span>
              <span className="style-card__title">{option.label}</span>
              <span className="style-card__desc">{option.description}</span>
            </span>
          </label>
        ))}
      </div>
      <ErrorText id="style-error" error={error} />
    </fieldset>
  );
}

export function ColorPicker({ value, onChange, error, legend = 'Sevdiğiniz renkler' }) {
  return (
    <fieldset className="picker" aria-describedby={error ? 'color-error' : undefined} data-testid="color-picker">
      <legend className="field__label">{legend}</legend>
      <div className="color-grid">
        {COLORS.map((option, index) => (
          <label key={option.value} className="color-option">
            <input
              type="checkbox"
              checked={value.includes(option.value)}
              onChange={() => onChange(toggle(value, option.value))}
              aria-invalid={error && index === 0 ? 'true' : undefined}
            />
            <span className="color-option__swatch" style={{ background: option.hex }} aria-hidden="true" />
            <span className="color-option__label">{option.label}</span>
          </label>
        ))}
      </div>
      <ErrorText id="color-error" error={error} />
    </fieldset>
  );
}
