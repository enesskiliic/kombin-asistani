// API istemcisi (SA-01: Web arayüzü ↔ Python REST API, HTTPS + JSON, fotoğraf: multipart).
// Tüm istekler buradan geçer: oturum anahtarı eklenir, hatalar tek tipe çevrilir.

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// VITE_USE_MOCK=true ise ya da API adresi verilmemişse sahte veriyle çalışılır.
export const USE_MOCK =
  import.meta.env.VITE_USE_MOCK === 'true' || (!API_URL && import.meta.env.VITE_USE_MOCK !== 'false');

const TOKEN_KEY = 'ka_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, { status = 0, code = null, details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code; // ör. 'missing_category'
    this.details = details; // ör. { missing: ['ayakkabi'] }
  }
}

// Oturum düşerse (401) uygulamanın haberdar olması için dinleyici.
let unauthorizedHandler = null;
export const onUnauthorized = (fn) => {
  unauthorizedHandler = fn;
};

const DEFAULT_MESSAGES = {
  0: 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.',
  400: 'Gönderilen bilgiler geçersiz.',
  401: 'Oturumunuzun süresi doldu, lütfen tekrar giriş yapın.',
  403: 'Bu işlem için yetkiniz yok.',
  404: 'İstenen kayıt bulunamadı.',
  413: 'Dosya çok büyük.',
  415: 'Desteklenmeyen dosya türü.',
  429: 'Çok fazla istek gönderildi, biraz sonra tekrar deneyin.',
  500: 'Sunucuda bir hata oluştu.',
};

/**
 * @param {string} path  '/clothes' gibi
 * @param {{method?:string, body?:any, query?:object, signal?:AbortSignal}} opts
 *   body bir FormData ise multipart gönderilir, değilse JSON.
 */
export async function request(path, { method = 'GET', body, query, signal } = {}) {
  const url = new URL(API_URL + path, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    });
  }

  const headers = { Accept: 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body; // Content-Type'ı tarayıcı (boundary ile) belirler
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(url, { method, headers, body: payload, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(DEFAULT_MESSAGES[0], { status: 0 });
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && unauthorizedHandler && !path.startsWith('/auth/')) unauthorizedHandler();
    // Beklenen hata gövdesi: { "error": "kod", "message": "Türkçe açıklama", ...ek alanlar }
    const message = data?.message || data?.detail || DEFAULT_MESSAGES[res.status] || DEFAULT_MESSAGES[500];
    throw new ApiError(typeof message === 'string' ? message : DEFAULT_MESSAGES[res.status] || DEFAULT_MESSAGES[500], {
      status: res.status,
      code: data?.error ?? null,
      details: data,
    });
  }
  return data;
}
