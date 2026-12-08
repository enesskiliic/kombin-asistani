import { Ornament } from './Icons.jsx';

// Giriş ve kayıt ekranlarının üstündeki marka başlığı.
export function AuthBrand({ tagline }) {
  return (
    <div className="auth-brand">
      <p className="auth-brand__name">Kombin Asistanı</p>
      <Ornament />
      {tagline && <p className="auth-brand__tagline">{tagline}</p>}
    </div>
  );
}
