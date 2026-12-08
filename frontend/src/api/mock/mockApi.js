// Sahte (mock) API: backend hazır olana kadar arayüzün uçtan uca çalışması için.
// realApi ile aynı fonksiyon imzalarını ve aynı yanıt biçimlerini kullanır
// (bkz. API_SOZLESMESI.md). Veriler tarayıcının localStorage'ında tutulur.
// Parolalar SHA-256 özetiyle saklanır (yalnızca demo; gerçek sunucu bcrypt kullanır, GG-01).

import { ApiError, tokenStore } from '../client.js';
import {
  CATEGORIES, DEFAULT_SEASON_BY_CATEGORY, PATTERNS, REQUIRED_CATEGORIES,
  categoryLabel, colorLabel, eventLabel,
} from '../../constants/vocab.js';
import { estimateDominantColor, fileToResizedDataUrl, validateImageFile } from '../../utils/image.js';

const DB_KEY = 'ka_mock_db';
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function loadDb() {
  try {
    return JSON.parse(localStorage.getItem(DB_KEY)) || { users: [], clothes: [], outfits: [] };
  } catch {
    return { users: [], clothes: [], outfits: [] };
  }
}
function saveDb(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    throw new ApiError('Tarayıcı depolama alanı doldu (sahte mod). Birkaç kıyafeti silip tekrar deneyin.', { status: 507 });
  }
}

function currentUser(db) {
  const token = tokenStore.get();
  const user = token && db.users.find((u) => u.token === token);
  if (!user) throw new ApiError('Oturumunuzun süresi doldu, lütfen tekrar giriş yapın.', { status: 401 });
  return user;
}
const publicUser = ({ token, password_hash, failed_logins, ...u }) => u;

const MAX_FAILED_LOGINS = 5; // GG-08

async function hashPassword(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Onay bekleyen yüklemeler (yalnızca bellekte; onaylanmazsa kaybolur)
const pendingPhotos = new Map();

// ---------------- Hava durumu ----------------
function hashStr(s) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}
function fakeWeather(city) {
  // Şehir + gün için sabit, gerçekçi aralıkta değer üretir
  const day = new Date().toISOString().slice(0, 10);
  const h = hashStr(city + day);
  const month = new Date().getMonth(); // 0-11
  const base = [5, 6, 10, 14, 19, 24, 28, 28, 23, 17, 11, 7][month];
  const temperature = base + (h % 11) - 5;
  const precipitation = h % 3 === 0;
  const condition = precipitation ? (temperature <= 1 ? 'karlı' : 'yağmurlu') : h % 2 ? 'güneşli' : 'parçalı bulutlu';
  return { city, temperature, precipitation, condition };
}

// ---------------- Kural tabanlı sahte kombin ----------------
const NEUTRALS = ['siyah', 'beyaz', 'gri', 'lacivert', 'bej', 'kahverengi'];
const FORMAL_EVENTS = ['ofis', 'ozel_davet'];

function seasonFits(season, temp) {
  if (season === 'dort_mevsim') return true;
  if (season === 'yaz') return temp >= 20;
  if (season === 'kis') return temp <= 12;
  return temp > 8 && temp < 24; // ara mevsim
}

function scoreCombo(items, ctx, feedback) {
  let score = 0;
  const colors = items.map((i) => i.color);
  const nonNeutral = colors.filter((c) => !NEUTRALS.includes(c));
  score += nonNeutral.length <= 1 ? 3 : -2 * (nonNeutral.length - 1); // en fazla bir canlı renk
  const patterned = items.filter((i) => i.pattern !== 'duz').length;
  score += patterned <= 1 ? 2 : -3; // tek desenli parça
  items.forEach((i) => (score += seasonFits(i.season, ctx.temperature) ? 2 : -4));
  if (FORMAL_EVENTS.includes(ctx.event)) score += patterned === 0 ? 2 : -1;
  // Beğeni geçmişi (İG-12): beğenilen kombinlerdeki parçalar öne, beğenilmeyenler geri
  items.forEach((i) => (score += (feedback[i.id] || 0) * 1.5));
  return score;
}

function buildReason(items, ctx) {
  const w = ctx.weather;
  const parts = items.map((i) => `${colorLabel(i.color).toLowerCase()} ${categoryLabel(i.category).toLowerCase()}`);
  const weatherTxt = `${w.temperature}°C ${w.condition} hava`;
  const nonNeutral = items.filter((i) => !NEUTRALS.includes(i.color));
  const colorTxt = nonNeutral.length === 0
    ? 'nötr renkler birbirini dengeliyor'
    : `${colorLabel(nonNeutral[0].color).toLowerCase()} parça nötr tonlarla öne çıkıyor`;
  const outer = items.find((i) => i.category === 'dis_giyim');
  const extra = outer ? ` Serin hava için ${colorLabel(outer.color).toLowerCase()} dış giyim eklendi.` : '';
  const rain = w.precipitation ? ' Yağış beklendiği için kapalı ayakkabı tercih etmeniz iyi olur.' : '';
  const list = parts.join(', ');
  return `${list.charAt(0).toLocaleUpperCase('tr')}${list.slice(1)}: ${weatherTxt} ve ${eventLabel(ctx.event).toLowerCase()} için uygun; ${colorTxt}.${extra}${rain}`;
}

function generateOutfits(clothes, ctx, feedback) {
  const by = Object.fromEntries(CATEGORIES.map((c) => [c.value, clothes.filter((x) => x.category === c.value)]));
  const needOuter = ctx.temperature < 15 || ctx.weather.precipitation;
  const combos = [];
  for (const top of by.ust_giyim)
    for (const bottom of by.alt_giyim)
      for (const shoe of by.ayakkabi) {
        let items = [top, bottom, shoe];
        if (needOuter && by.dis_giyim.length) {
          const outer = [...by.dis_giyim].sort(
            (a, b) => scoreCombo([...items, b], ctx, feedback) - scoreCombo([...items, a], ctx, feedback),
          )[0];
          items = [outer, ...items];
        }
        combos.push({ items, score: scoreCombo(items, ctx, feedback) + Math.random() * 0.5 });
      }
  combos.sort((a, b) => b.score - a.score);

  // Çeşitlilik: aynı üst giyimi tekrar etmeyen en iyi 3 kombin
  const picked = [];
  const usedTops = new Set();
  for (const c of combos) {
    const top = c.items.find((i) => i.category === 'ust_giyim');
    if (usedTops.has(top.id)) continue;
    usedTops.add(top.id);
    picked.push(c);
    if (picked.length === 3) break;
  }
  for (const c of combos) {
    if (picked.length === 3) break;
    if (!picked.includes(c)) picked.push(c);
  }
  return picked;
}

// ---------------- API ----------------
export const mockApi = {
  async register({ email, password, name, kvkk_consent, kvkk_version, photo_training_consent = false, style_prefs = [], color_prefs = [] }) {
    await delay(400);
    if (!kvkk_consent) {
      throw new ApiError('KVKK aydınlatma metni onaylanmadan ve açık rıza verilmeden hesap oluşturulamaz.', { status: 400 });
    }
    const db = loadDb();
    const normalized = email.trim().toLowerCase();
    if (db.users.some((u) => u.email === normalized)) {
      throw new ApiError('Bu e-posta adresiyle kayıtlı bir hesap zaten var.', { status: 409 });
    }
    const user = {
      id: uid(), email: normalized, name: name?.trim() || normalized.split('@')[0],
      password_hash: await hashPassword(password), failed_logins: 0,
      style_prefs, color_prefs,
      kvkk_consent_at: new Date().toISOString(), kvkk_version, photo_training_consent: Boolean(photo_training_consent),
      token: uid(),
    };
    db.users.push(user);
    saveDb(db);
    return { token: user.token, user: publicUser(user) };
  },

  async login(email, password) {
    await delay(400);
    const db = loadDb();
    const user = db.users.find((u) => u.email === email.trim().toLowerCase());
    if (user && user.failed_logins >= MAX_FAILED_LOGINS) {
      throw new ApiError('Çok fazla başarısız deneme yapıldı. Lütfen daha sonra tekrar deneyin.', { status: 429 });
    }
    if (!user || user.password_hash !== (await hashPassword(password))) {
      if (user) {
        user.failed_logins += 1;
        saveDb(db);
      }
      throw new ApiError('E-posta adresi veya şifre hatalı.', { status: 401 });
    }
    user.failed_logins = 0;
    user.token = uid();
    saveDb(db);
    return { token: user.token, user: publicUser(user) };
  },

  async logout() {
    await delay(200);
    const db = loadDb();
    const user = db.users.find((u) => u.token && u.token === tokenStore.get());
    if (user) {
      delete user.token;
      saveDb(db);
    }
    return null;
  },

  async me() {
    await delay(300);
    return publicUser(currentUser(loadDb()));
  },

  async updateMe(changes) {
    await delay(300);
    const db = loadDb();
    const user = currentUser(db);
    ['name', 'style_prefs', 'color_prefs'].forEach((k) => k in changes && (user[k] = changes[k]));
    if ('photo_training_consent' in changes) user.photo_training_consent = Boolean(changes.photo_training_consent);
    saveDb(db);
    return publicUser(user);
  },

  async getDataSummary() {
    await delay(300);
    const db = loadDb();
    const user = currentUser(db);
    const outfits = db.outfits.filter((o) => o.user_id === user.id);
    return {
      clothes: db.clothes.filter((c) => c.user_id === user.id).length,
      outfits: outfits.length,
      feedback: outfits.filter((o) => o.liked !== null).length,
    };
  },

  async deleteMyData() {
    await delay(400);
    const db = loadDb();
    const user = currentUser(db);
    db.clothes = db.clothes.filter((c) => c.user_id !== user.id);
    db.outfits = db.outfits.filter((o) => o.user_id !== user.id);
    saveDb(db);
    return { clothes: 0, outfits: 0, feedback: 0 };
  },

  async deleteAccount(password) {
    await delay(400);
    const db = loadDb();
    const user = currentUser(db);
    if (user.password_hash !== (await hashPassword(password))) {
      throw new ApiError('Şifre hatalı. Hesap silinmedi.', { status: 403 });
    }
    db.users = db.users.filter((u) => u.id !== user.id);
    db.clothes = db.clothes.filter((c) => c.user_id !== user.id);
    db.outfits = db.outfits.filter((o) => o.user_id !== user.id);
    saveDb(db);
    return null;
  },

  async listClothes(category) {
    await delay(250);
    const db = loadDb();
    const user = currentUser(db);
    return db.clothes
      .filter((c) => c.user_id === user.id && (!category || c.category === category))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(({ user_id, ...c }) => c);
  },

  async predictClothing(file) {
    currentUser(loadDb());
    const err = validateImageFile(file);
    if (err) throw new ApiError(err, { status: 415 });
    const photo_url = await fileToResizedDataUrl(file);
    await delay(700 + Math.random() * 600); // model çıkarım süresi taklidi
    const color = await estimateDominantColor(photo_url);
    // Kategori ve desen sahte modda rastgele; gerçek tahmini sınıflandırma modeli yapacak
    const category = CATEGORIES[hashStr(file.name + file.size) % CATEGORIES.length].value;
    const pattern = hashStr(file.name) % 3 === 0 ? PATTERNS[1 + (hashStr(file.name) % 5)].value : 'duz';
    const photo_key = `pending/${uid()}.jpg`;
    pendingPhotos.set(photo_key, photo_url);
    return {
      photo_key,
      photo_url,
      predicted: { category, color, pattern, season: DEFAULT_SEASON_BY_CATEGORY[category] },
      confidence: { category: 0.6 + Math.random() * 0.35, color: 0.7 + Math.random() * 0.25, pattern: 0.5 + Math.random() * 0.4 },
    };
  },

  async createClothing({ photo_key, category, color, pattern, season }) {
    await delay(250);
    const db = loadDb();
    const user = currentUser(db);
    const photo_url = pendingPhotos.get(photo_key);
    if (!photo_url) throw new ApiError('Fotoğraf bulunamadı, lütfen tekrar yükleyin.', { status: 404 });
    const item = {
      id: uid(), user_id: user.id, category, color, pattern, season,
      photo_key: photo_key.replace('pending/', 'clothes/'), photo_url, created_at: new Date().toISOString(),
    };
    db.clothes.push(item);
    saveDb(db);
    pendingPhotos.delete(photo_key);
    const { user_id, ...rest } = item;
    return rest;
  },

  async updateClothing(id, data) {
    await delay(250);
    const db = loadDb();
    const user = currentUser(db);
    const item = db.clothes.find((c) => c.id === id && c.user_id === user.id);
    if (!item) throw new ApiError('Kıyafet bulunamadı.', { status: 404 });
    ['category', 'color', 'pattern', 'season'].forEach((k) => data[k] && (item[k] = data[k]));
    saveDb(db);
    const { user_id, ...rest } = item;
    return rest;
  },

  async deleteClothing(id) {
    await delay(250);
    const db = loadDb();
    const user = currentUser(db);
    db.clothes = db.clothes.filter((c) => !(c.id === id && c.user_id === user.id));
    saveDb(db);
    return null;
  },

  async getWeather(city) {
    await delay(300);
    return fakeWeather(city);
  },

  async recommend({ event, city }) {
    const db = loadDb();
    const user = currentUser(db);
    await delay(600);
    const weather = fakeWeather(city);
    const clothes = db.clothes.filter((c) => c.user_id === user.id);

    const missing = REQUIRED_CATEGORIES.filter((cat) => !clothes.some((c) => c.category === cat));
    if (missing.length) {
      throw new ApiError(
        `Kombin oluşturmak için gardırobunuzda şu kategoriler eksik: ${missing.map(categoryLabel).join(', ')}.`,
        { status: 409, code: 'missing_category', details: { missing } },
      );
    }

    // Beğeni geçmişinden parça bazlı puan (+1 beğen, -1 beğenme)
    const feedback = {};
    db.outfits
      .filter((o) => o.user_id === user.id && o.liked !== null)
      .forEach((o) => o.item_ids.forEach((id) => (feedback[id] = (feedback[id] || 0) + (o.liked ? 1 : -1))));

    await delay(900); // Gemini yanıt süresi taklidi
    const ctx = { event, temperature: weather.temperature, weather };
    const outfits = generateOutfits(clothes, ctx, feedback).map(({ items }) => {
      const outfit = {
        id: uid(), user_id: user.id, item_ids: items.map((i) => i.id), event, city,
        temperature: weather.temperature, precipitation: weather.precipitation,
        reason: buildReason(items, ctx), source: 'gemini', liked: null, created_at: new Date().toISOString(),
      };
      db.outfits.push(outfit);
      return { id: outfit.id, items: items.map(({ user_id, ...i }) => i), reason: outfit.reason, source: outfit.source, liked: null };
    });
    saveDb(db);
    return { weather, event, outfits };
  },

  async sendFeedback(outfitId, liked) {
    await delay(200);
    const db = loadDb();
    const user = currentUser(db);
    const outfit = db.outfits.find((o) => o.id === outfitId && o.user_id === user.id);
    if (!outfit) throw new ApiError('Kombin bulunamadı.', { status: 404 });
    outfit.liked = liked;
    saveDb(db);
    return { id: outfitId, liked };
  },
};
