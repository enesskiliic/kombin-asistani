# Kombin Asistanı — Ön yüz (React + Vite)

Yapay Zeka Destekli Moda Önerisi Yapan Sistem projesinin web arayüzü.

## Çalıştırma

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # üretim derlemesi → dist/
```

Backend olmadan da çalışır: `.env` yoksa **demo modu** açılır, veriler tarayıcının
localStorage'ında tutulur, herhangi bir e-posta/şifreyle giriş yapılır. Gerçek API'ye
bağlanmak için `.env.example` dosyasını `.env` olarak kopyalayıp:

```
VITE_API_URL=http://localhost:8000/api
VITE_USE_MOCK=false
```

Uç noktalar ve yanıt biçimleri: [API_SOZLESMESI.md](API_SOZLESMESI.md)

## Görev dağılımı ve klasörler

| Kısım | Sorumlu | Dosyalar |
|---|---|---|
| Proje iskeleti, yönlendirmeler | 2. satır | `src/main.jsx`, `src/App.jsx`, `src/components/layout/` |
| Gardırop (listeleme, filtre, düzenleme, silme) | 2. satır | `src/pages/WardrobePage.jsx`, `src/components/wardrobe/` |
| Kıyafet Ekle (çoklu fotoğraf, etiket onay/düzeltme) | 2. satır | `src/pages/AddClothingPage.jsx`, `TagEditor.jsx` |
| Kombin İste ve öneri kartları (gerekçe, beğen/beğenme) | 2. satır | `src/pages/RecommendPage.jsx`, `src/components/outfit/` |
| API bağlantıları | 2. satır | `src/api/` (gerçek + sahte API) |
| Mobil uyum | 2. satır | `src/styles/global.css` (mobilde alt menü, masaüstünde üst menü) |
| Kayıt/Giriş, Hesap Ayarları | 1. satır | şimdilik geçici: `src/pages/gecici/` |
| Ortak bileşenler (menü, düğme, yükleme göstergesi) | 1. satır | şimdilik geçici: `src/components/common/index.jsx` |

**1. satır için notlar**

- Giriş/Kayıt ve Hesap ekranlarını yazınca `src/App.jsx` içindeki `GEÇİCİ` import'larını değiştirmen yeterli.
- Oturum işlemleri hazır: `useAuth()` → `login(email, password)`, `register({...})`, `logout()`, `deleteAccount()`, `user`.
  `register` gövdesi API sözleşmesinde (`kvkk_consent`, `style_prefs`, `color_prefs`).
- Ortak bileşenleri (`Button`, `Spinner`, `Alert`, `EmptyState`, `Modal`) aynı adlar ve prop'larla
  değiştirirsen sayfaların değişmesi gerekmez.

## Gereksinim karşılıkları (Analiz Fazı raporu)

| Gereksinim | Ön yüzdeki karşılığı |
|---|---|
| İG-04 | Galeriden çoklu seçim, kameradan çekim, sürükle-bırak; tür/boyut hatası anlaşılır mesajla |
| İG-05, İG-06 | Model tahmini önceden dolu gelir; kategori/renk/desen/mevsim tek dokunuşla düzeltilir; kayıt yalnızca onaydan sonra |
| İG-07 | Gardırop kategori sekmeleri (sayılarla), düzenleme penceresi, onaylı silme |
| İG-08, İG-09 | Etkinlik + şehir seçimi, hava durumu özeti; son seçilen şehir hatırlanır |
| İG-11 | Her kartta "Neden bu kombin?" gerekçesi her zaman görünür |
| İG-12 | Beğendim / Beğenmedim düğmeleri, geri bildirim API'ye gönderilir |
| İG-13 | Eksik kategori uyarısı + "Kıyafet ekle" yönlendirmesi |
| İG-14 | Kural tabanlı yedek öneri için "Yedek öneri" rozeti |
| VG-05 | Etiketler yalnızca sabit sözlükten seçilir (`src/constants/vocab.js`) |
| KG-02 | Boş gardırop ve ilk kullanım yönlendirmeleri |
| KG-05 | Bir seferde 10 fotoğrafa kadar yükleme, "Tümünü onayla" |
| KG-06 | En az 44px dokunma hedefleri, yüksek kontrast, klavye odak çerçevesi |
| FG-05 | Fotoğraf çekim rehberi (tek parça, düz zemin, yeterli ışık) |
| TG-01 | Mobil ve masaüstü tarayıcılarda duyarlı arayüz, kurulum gerekmez |
