// Gerçek backend uç noktaları. Sözleşme: frontend/API_SOZLESMESI.md
import { request } from './client.js';

export const realApi = {
  // ---- Oturum (ekranları 1. satırdaki ekip arkadaşında; burada yalnızca çağrılar) ----
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/me'),
  deleteAccount: () => request('/me', { method: 'DELETE' }),

  // ---- Gardırop (İG-04 – İG-07) ----
  listClothes: (category) => request('/clothes', { query: { category } }),

  // Fotoğrafı yükler, modelin tahmin ettiği etiketleri döndürür. Kayıt henüz oluşmaz (İG-06).
  predictClothing: (file, { signal } = {}) => {
    const fd = new FormData();
    fd.append('photo', file);
    return request('/clothes/predict', { method: 'POST', body: fd, signal });
  },

  // Kullanıcı onayından sonra kıyafet kaydını oluşturur.
  createClothing: (data) => request('/clothes', { method: 'POST', body: data }),
  updateClothing: (id, data) => request(`/clothes/${id}`, { method: 'PATCH', body: data }),
  deleteClothing: (id) => request(`/clothes/${id}`, { method: 'DELETE' }),

  // ---- Hava durumu ve kombin (İG-08 – İG-14) ----
  getWeather: (city) => request('/weather', { query: { city } }),
  recommend: ({ event, city }, { signal } = {}) =>
    request('/outfits/recommend', { method: 'POST', body: { event, city }, signal }),
  sendFeedback: (outfitId, liked) =>
    request(`/outfits/${outfitId}/feedback`, { method: 'POST', body: { liked } }),
};
