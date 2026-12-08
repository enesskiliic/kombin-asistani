# Kombin Asistanı — Tasarım Sistemi (MASTER)

Yön: **Lüks Serif** — butik moda mağazası hissi. `.claude/skills/ui-ux-pro-max` skill'i ile seçildi
(skill'in tipografi araması "Luxury Serif" eşleşmesi; renk veritabanında lüks butik paleti bulunmadığından
palet elle kuruldu ve tüm metin renklerinin kontrastı hesaplandı).
Uygulaması: `frontend/src/styles/global.css` içindeki CSS değişkenleri. Yeni ekranlar bu değişkenleri kullanmalı;
bileşenlere doğrudan hex renk yazılmamalı.

## Renkler

| Değişken | Değer | Kullanım | Fildişi zeminde kontrast |
| --- | --- | --- | --- |
| `--color-bg` | `#FAF7F2` | Sayfa zemini (fildişi) | — |
| `--color-surface` | `#FFFDF9` | Kart / pencere | — |
| `--color-surface-alt` | `#F3EDE4` | Giriş alanı, KVKK kutusu | — |
| `--color-text` / `--color-primary` | `#2B2420` | Metin, birincil düğme | 14.3:1 |
| `--color-muted` | `#6B5E53` | İkincil metin | 5.9:1 |
| `--color-gold-text` | `#86622A` | Bağlantı, vurgu metni, numaralar | 5.2:1 |
| `--color-gold` | `#B08D57` | **Yalnızca** süs çizgileri (metinde kullanılmaz) | 2.9:1 |
| `--color-border` | `#E6DDD0` | İnce ayırıcılar | — |
| `--color-input-line` | `#8C7F73` | Giriş alanı alt çizgisi | 3.8:1 (bileşen ≥3) |
| `--color-danger` | `#9B2C2C` | Silme işlemleri | 7.0:1 |
| `--color-success` | `#2F5D3A` | Başarı mesajı | 7.2:1 |

## Tipografi

- Başlıklar: **Cormorant** 500/600 (italik: numaralar, vurgu). Sayılarda `font-variant-numeric: lining-nums`.
- Gövde: **Montserrat** 400/500/600, 16px, satır yüksekliği 1.6.
- Etiketler ve düğmeler: Montserrat 600, büyük harf, `letter-spacing: 0.12–0.16em`, 0.72–0.78rem.
- Yazı tipleri `@fontsource` paketleriyle projeye gömülüdür; Google Fonts CDN kullanılmaz (KVKK: kullanıcı IP'si üçüncü tarafa gitmez).

## Bileşen kuralları

- Köşeler 2px; gölge çok az (yalnızca giriş kartı ve pencereler).
- Birincil düğme: kahve-siyah zemin, fildişi metin. İkincil: çerçeveli, üzerine gelince dolu.
- Giriş alanları: hafif zeminli, alt çizgili; odakta altın alt çizgi.
- Seçili stil kartı: koyu zemin + altın onay işareti. Seçili renk: koyu halka.
- Süsleme: `<Ornament />` (── ◇ ──). İkonlar SVG'dir; emoji/karakter ikon kullanılmaz.
- Dokunma hedefi en az 44px; odak halkası her zaman görünür; `prefers-reduced-motion` desteklenir.
- Geçişler 200–250ms, `cubic-bezier(0.2, 0.7, 0.2, 1)`.

## Kontrol listesi (skill'den)

- [x] Emoji yerine SVG ikon
- [x] Tıklanabilir öğelerde `cursor: pointer`
- [x] Metin kontrastı ≥ 4.5:1
- [x] Klavye odağı görünür
- [x] `prefers-reduced-motion`
- [x] 375px / 768px / 1024px / 1440px genişliklerde taşma yok
