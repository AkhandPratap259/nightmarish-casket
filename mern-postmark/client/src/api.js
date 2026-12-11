const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('postmark_token'); }
export function setToken(t) { if (t) localStorage.setItem('postmark_token', t); else localStorage.removeItem('postmark_token'); }
export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if ((auth || getToken()) && getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const res = await fetch(`${API}/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error(data.message || `Request failed (${res.status})`); err.status = res.status; err.data = data; throw err; }
  return data;
}
function cleanParams(p = {}) { const o = {}; for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== null && v !== '') o[k] = v; return o; }
export const authApi = {
  login: (email, password) => api('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name, email, password, extra = {}) => api('/auth/register', { method: 'POST', body: { name, email, password, ...extra } }),
  me: () => api('/auth/me', { auth: true })
};
export const exchangesApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/exchanges${q ? `?${q}` : ''}`); },
  get: (id) => api(`/exchanges/${id}`),
  create: (d) => api('/exchanges', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/exchanges/${id}/cancel`, { method: 'PATCH', auth: true })
};
export const claimsApi = {
  list: () => api('/claims', { auth: true }),
  create: (d) => api('/claims', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/claims/${id}/cancel`, { method: 'PATCH', auth: true }),
  advance: (id) => api(`/claims/${id}/advance`, { method: 'PATCH', auth: true })
};
export const reviewsApi = {
  create: (d) => api('/reviews', { method: 'POST', body: d, auth: true }),
  forExchange: (id) => api(`/reviews/exchange/${id}`)
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const DEMO = [
  { label: 'Member — Demo Member', email: 'member@postmark.example' },
  { label: 'Host — Meera the Host', email: 'host@postmark.example' },
  { label: 'Admin — Ada Admin', email: 'admin@postmark.example' }
];
export const DEMO_PASSWORD = 'demo1234';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const STATUS_LABELS = { claimed: 'Claimed', written: 'Written', posted: 'Posted', delivered: 'Delivered', cancelled: 'Cancelled' };
export const STATUS_ORDER = ['claimed', 'written', 'posted', 'delivered'];
export const NEXT_LABEL = { claimed: 'Mark written', written: 'Mark posted', posted: 'Confirm delivery' };
