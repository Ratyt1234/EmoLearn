const raw = (import.meta.env.VITE_API_URL || '').trim();
// Set VITE_API_URL in the frontend hosting settings to your deployed backend URL (no trailing slash).
// Leave empty to use local browser AI only. Never set a localhost URL for production.
export const API_BASE_URL = raw.replace(/\/+$/, '');

export const isApiConfigured = Boolean(API_BASE_URL);

export function apiUrl(path = '') {
  const p = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${p}` : p;
}
