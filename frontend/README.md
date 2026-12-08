# Kombin Asistanı — Ön yüz (React + Vite)

Yapay Zeka Destekli Moda Önerisi Yapan Sistem projesinin web arayüzü.

## Çalıştırma

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # üretim derlemesi → dist/
npm run lint       # ESLint
npm run test:e2e   # uçtan uca arayüz testleri (Playwright, masaüstü + mobil)
```

İlk test çalıştırmasından önce bir kez tarayıcıyı indir: `npx playwright install chromium`.
Testler sahte API ile 5174 numaralı bağlantı noktasında kendi sunucusunu açar; backend gerekmez.
Rapor için: `npm run test:e2e:report`.

Backend olmadan da çalışır: `.env` yoksa **demo modu** açılır, veriler tarayıcının
localStorage'ında tutulur. Önce **Kayıt Ol** ekranından hesap açılır (şifre tarayıcıda özetlenerek saklanır). Gerçek API'ye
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
| Kayıt/Giriş (KVKK onayı, stil ve renk tercihi) | 1. satır | `src/pages/LoginPage.jsx`, `RegisterPage.jsx`, `src/components/kvkk/`, `src/components/preferences/`, `src/utils/validation.js` |
| Hesap Ayarları (profil, rıza, veri ve hesap silme) | 1. satır | `src/pages/AccountSettingsPage.jsx` |
| Ortak bileşenler (menü, düğmeler, yükleme göstergesi) | 1. satır | `src/components/common/`, menü: `src/components/layout/AppLayout.jsx` |
| Tasarım sistemi ("Lüks Serif") | 1. satır | `src/styles/global.css`, `../design-system/kombin-asistani/MASTER.md` |
| Uçtan uca arayüz testleri | 1. satır | `e2e/`, `playwright.config.js` |

**Ortak bileşenler** — hepsi `src/components/common/index.jsx` üzerinden içe aktarılır:

| Bileşen | Önemli prop'lar |
|---|---|
| `Button` | `variant` (`primary` · `secondary` · `danger` · `ghost` · `ghost-danger`), `size` (`sm` · `lg`), `loading`, `loadingText`, `block` |
| `Spinner`, `PageLoader` | `label` / `message`; ekran okuyucuya `role="status"` ile duyurulur |
| `Alert` | `type` (`error` · `success` · `info`), `action`, `onClose` |
| `Modal` | `title`, `onClose`, `footer`, `open` (verilmezse açık), `size` (`md` · `lg`); yerel `<dialog>`: odak tuzağı + Escape |
| `EmptyState` | `icon`, `title`, `action` |
| `TextField` | `label`, `error`, `hint` (+ tüm `input` özellikleri) |

**Oturum** — `useAuth()` → `user`, `status`, `isAuthed`, `login(email, password)`, `register({...})`, `logout()`,
`updateProfile(changes)`, `deleteAccount(password)`. Giriş/çıkış sonrası yönlendirmeyi sayfalar değil
`RouteGuards.jsx` yapar: oturum düşerse kullanıcı girişten sonra kaldığı sayfaya döner; kendisi çıkış
yaptıysa ya da hesabını sildiyse giriş ekranında bilgi mesajı görür.

**Tasarım** — `ui-ux-pro-max` skill'i (`../.claude/skills/ui-ux-pro-max`) ile seçilen "Lüks Serif" sistemi:
fildişi zemin, kahve-siyah metin, süs amaçlı altın çizgiler; Cormorant (başlık) + Montserrat (gövde).
Yazı tipleri `@fontsource` ile projeyle birlikte gelir (Google'a istek gitmez — KVKK).

## Gereksinim karşılıkları (Analiz Fazı raporu)

| Gereksinim | Ön yüzdeki karşılığı |
|---|---|
| İG-01, GG-07 | Kayıtta KVKK aydınlatma metni (pencerede okunur) + zorunlu açık rıza; onay tarihi ve sürümü Hesap Ayarları'nda |
| İG-02 | Kayıtta ve Hesap Ayarları'nda stil (en az 1) ve renk (en az 1) tercihi |
| İG-03, GG-08 | Giriş; hatalı bilgi mesajı, 5 başarısız denemeden sonra geçici engel |
| İG-15, VG-09 | Gardırop verilerini silme (hesap kalır) ve şifre + onay kutusuyla hesabı kalıcı silme |
| VG-08 | Fotoğrafların model eğitiminde kullanılması isteğe bağlı; Hesap Ayarları'ndan verilip geri alınır |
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
| KG-06 | En az 44px dokunma hedefleri, ≥ 4.5:1 kontrast, klavye odak çerçevesi, "İçeriğe geç" bağlantısı |
| FG-05 | Fotoğraf çekim rehberi (tek parça, düz zemin, yeterli ışık) |
| TG-01 | Mobil ve masaüstü tarayıcılarda duyarlı arayüz, kurulum gerekmez |
