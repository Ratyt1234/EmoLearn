const raw = (import.meta.env.VITE_API_URL || '').trim();
// Backend base URL for optional FastAPI deployment (Render). No trailing slash.
// The current app uses local browser AI by default; this is used when API calls are added/configured.
export const API_BASE_URL = raw.replace(/\/+$/, '');

export function apiUrl(path = '') {
  const p = path.startsWith('/') ? path : /;
  return API_BASE_URL ? ${API_BASE_URL} : p;
}
