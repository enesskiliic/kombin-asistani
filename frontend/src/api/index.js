// Uygulama genelinde tek giriş noktası: import { api } from '../api';
// .env'deki VITE_USE_MOCK değerine göre gerçek ya da sahte API seçilir.
import { USE_MOCK } from './client.js';
import { realApi } from './realApi.js';
import { mockApi } from './mock/mockApi.js';

export const api = USE_MOCK ? mockApi : realApi;
export { USE_MOCK, ApiError, tokenStore, onUnauthorized } from './client.js';
