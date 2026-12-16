// Thin wrapper around fetch for the Express API.
export const rs = (n) => `Rs. ${Number(n || 0).toLocaleString('en-PK')}`;

export const CATEGORIES = ['Green Tea', 'Black Tea', 'Kahwa & Herbal', 'Spices', 'Teaware'];

// Public files (/images/...) live under the site's base path, e.g. /kahwa-house/ on GitHub Pages.
export const asset = (src) => (src && src.startsWith('/') ? import.meta.env.BASE_URL + src.slice(1) : src);

export async function api(path, { method = 'GET', body, token } = {}) {
  // Static demo build (GitHub Pages): no Express server, so the API runs in the browser.
  if (import.meta.env.VITE_DEMO) {
    const { mockApi } = await import('./demo/mockApi.js');
    return mockApi(path, { method, body, token });
  }
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export function readStorage(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}
export function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}
