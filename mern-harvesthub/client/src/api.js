const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('harvesthub_token'); }
export function setToken(t) { if (t) localStorage.setItem('harvesthub_token', t); else localStorage.removeItem('harvesthub_token'); }
export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;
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
export const farmsApi = {
  list: () => api('/farms'),
  get: (id) => api(`/farms/${id}`),
  create: (d) => api('/farms', { method: 'POST', body: d, auth: true })
};
export const boxesApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/boxes${q ? `?${q}` : ''}`); },
  get: (id) => api(`/boxes/${id}`),
  create: (d) => api('/boxes', { method: 'POST', body: d, auth: true })
};
export const ordersApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/orders${q ? `?${q}` : ''}`, { auth: true }); },
  create: (d) => api('/orders', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/orders/${id}/cancel`, { method: 'PATCH', auth: true }),
  advance: (id) => api(`/orders/${id}/advance`, { method: 'PATCH', auth: true })
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const DEMO = [
  { label: 'Customer — Demo Customer', email: 'customer@harvesthub.example' },
  { label: 'Farmer — Demo Farmer', email: 'farmer@harvesthub.example' },
  { label: 'Admin — Ada', email: 'admin@harvesthub.example' }
];
export const DEMO_PASSWORD = 'HarvestHub123!';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => { try { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const STATUS_LABELS = { ordered: 'Ordered', packed: 'Packed', delivering: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
export const STATUS_ORDER = ['ordered', 'packed', 'delivering', 'delivered'];
