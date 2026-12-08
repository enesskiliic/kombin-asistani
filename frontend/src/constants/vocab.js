// Standart etiket sözlüğü (VG-05): serbest metin etiket kabul edilmez,
// arayüzde yalnızca bu listelerden seçim yapılır. Değerler (value) API ile
// paylaşılan anahtarlardır; label'lar ekranda gösterilen Türkçe metinlerdir.
// Backend ile aynı listeyi kullanmak için bu dosya ortak sözlükle eşleştirilmeli.

export const CATEGORIES = [
  { value: 'ust_giyim', label: 'Üst giyim', icon: '👕' },
  { value: 'alt_giyim', label: 'Alt giyim', icon: '👖' },
  { value: 'ayakkabi', label: 'Ayakkabı', icon: '👟' },
  { value: 'dis_giyim', label: 'Dış giyim', icon: '🧥' },
];

// Kombin için zorunlu kategoriler (İG-13)
export const REQUIRED_CATEGORIES = ['ust_giyim', 'alt_giyim', 'ayakkabi'];

export const COLORS = [
  { value: 'siyah', label: 'Siyah', hex: '#1c1c1c' },
  { value: 'beyaz', label: 'Beyaz', hex: '#f5f5f5' },
  { value: 'gri', label: 'Gri', hex: '#8a8d91' },
  { value: 'lacivert', label: 'Lacivert', hex: '#1f2a5a' },
  { value: 'mavi', label: 'Mavi', hex: '#3b7dd8' },
  { value: 'kirmizi', label: 'Kırmızı', hex: '#c8302c' },
  { value: 'yesil', label: 'Yeşil', hex: '#3a8a4f' },
  { value: 'sari', label: 'Sarı', hex: '#e8c547' },
  { value: 'turuncu', label: 'Turuncu', hex: '#e07b2e' },
  { value: 'pembe', label: 'Pembe', hex: '#e58fb0' },
  { value: 'mor', label: 'Mor', hex: '#7b4fa0' },
  { value: 'kahverengi', label: 'Kahverengi', hex: '#6f4a2f' },
  { value: 'bej', label: 'Bej', hex: '#d9c7a7' },
];

export const PATTERNS = [
  { value: 'duz', label: 'Düz' },
  { value: 'cizgili', label: 'Çizgili' },
  { value: 'kareli', label: 'Kareli' },
  { value: 'desenli', label: 'Desenli / baskılı' },
  { value: 'cicekli', label: 'Çiçekli' },
  { value: 'puantiyeli', label: 'Puantiyeli' },
];

export const SEASONS = [
  { value: 'yaz', label: 'Yaz' },
  { value: 'kis', label: 'Kış' },
  { value: 'ara', label: 'İlkbahar / Sonbahar' },
  { value: 'dort_mevsim', label: 'Dört mevsim' },
];

// Kategoriden kural tabanlı mevsim önerisi (İG-05). Kullanıcı değiştirebilir.
export const DEFAULT_SEASON_BY_CATEGORY = {
  ust_giyim: 'dort_mevsim',
  alt_giyim: 'dort_mevsim',
  ayakkabi: 'dort_mevsim',
  dis_giyim: 'kis',
};

// Etkinlik türleri (İG-08)
export const EVENTS = [
  { value: 'ders', label: 'Ders', icon: '📚' },
  { value: 'ofis', label: 'Ofis', icon: '💼' },
  { value: 'bulusma', label: 'Buluşma', icon: '☕' },
  { value: 'ozel_davet', label: 'Özel davet', icon: '🎉' },
  { value: 'spor', label: 'Spor / yürüyüş', icon: '🏃' },
];

export const CITIES = [
  'Adana', 'Ankara', 'Antalya', 'Bursa', 'Diyarbakır', 'Edirne', 'Erzurum',
  'Eskişehir', 'Gaziantep', 'İstanbul', 'İzmir', 'Kayseri', 'Kocaeli',
  'Konya', 'Malatya', 'Mersin', 'Samsun', 'Trabzon', 'Van',
];

const byValue = (list) => Object.fromEntries(list.map((x) => [x.value, x]));
const CATEGORY_MAP = byValue(CATEGORIES);
const COLOR_MAP = byValue(COLORS);
const PATTERN_MAP = byValue(PATTERNS);
const SEASON_MAP = byValue(SEASONS);
const EVENT_MAP = byValue(EVENTS);

export const categoryLabel = (v) => CATEGORY_MAP[v]?.label ?? v;
export const categoryIcon = (v) => CATEGORY_MAP[v]?.icon ?? '👚';
export const colorLabel = (v) => COLOR_MAP[v]?.label ?? v;
export const colorHex = (v) => COLOR_MAP[v]?.hex ?? '#ccc';
export const patternLabel = (v) => PATTERN_MAP[v]?.label ?? v;
export const seasonLabel = (v) => SEASON_MAP[v]?.label ?? v;
export const eventLabel = (v) => EVENT_MAP[v]?.label ?? v;

// Yükleme kısıtları (İG-04). Sunucu da ayrıca doğrular (GG-06).
export const UPLOAD_RULES = {
  maxSizeMB: 10,
  acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxFilesPerBatch: 10,
};

// Kayıtta alınan stil tercihleri (İG-02). Renk tercihleri için COLORS kullanılır.
export const STYLES = [
  { value: 'gunluk', label: 'Günlük', description: 'Rahat, her gün giyilebilir' },
  { value: 'klasik', label: 'Klasik', description: 'Sade, zamansız parçalar' },
  { value: 'spor', label: 'Spor', description: 'Hareketli, konforlu' },
  { value: 'sik', label: 'Şık', description: 'Özel gün ve davetler' },
  { value: 'minimal', label: 'Minimal', description: 'Az parça, nötr tonlar' },
  { value: 'sokak', label: 'Sokak Stili', description: 'Bol kesim, iddialı' },
  { value: 'bohem', label: 'Bohem', description: 'Desenli, salaş' },
];
const STYLE_MAP = byValue(STYLES);
export const styleLabel = (v) => STYLE_MAP[v]?.label ?? v;
