const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('starcamp_token'); }
export function setToken(t) { if (t) localStorage.setItem('starcamp_token', t); else localStorage.removeItem('starcamp_token'); }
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
export const sitesApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/sites${q ? `?${q}` : ''}`); },
  get: (id) => api(`/sites/${id}`),
  availability: (id, from, nights) => api(`/sites/${id}/availability?from=${from}&nights=${nights}`),
  create: (d) => api('/sites', { method: 'POST', body: d, auth: true })
};
export const bookingsApi = {
  list: () => api('/bookings', { auth: true }),
  create: (d) => api('/bookings', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/bookings/${id}/cancel`, { method: 'PATCH', auth: true }),
  advance: (id) => api(`/bookings/${id}/advance`, { method: 'PATCH', auth: true })
};
export const reviewsApi = {
  create: (d) => api('/reviews', { method: 'POST', body: d, auth: true }),
  forSite: (siteId) => api(`/reviews/site/${siteId}`)
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const DEMO = [
  { label: 'Camper — Demo Camper', email: 'camper@starcamp.example' },
  { label: 'Host — Demo Host', email: 'host@starcamp.example' },
  { label: 'Admin — Ada', email: 'admin@starcamp.example' }
];
export const DEMO_PASSWORD = 'StarCamp123!';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const fmtDateTime = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const STATUS_LABELS = { booked: 'Booked', 'checked-in': 'Checked in', completed: 'Completed', cancelled: 'Cancelled' };
export const STATUS_ORDER = ['booked', 'checked-in', 'completed'];
export const NEXT_STATUS = { booked: 'Check in', 'checked-in': 'Complete stay' };
