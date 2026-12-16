const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('tidepool_token'); }
export function setToken(t) { if (t) localStorage.setItem('tidepool_token', t); else localStorage.removeItem('tidepool_token'); }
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
export const walksApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/walks${q ? `?${q}` : ''}`); },
  get: (id) => api(`/walks/${id}`),
  create: (d) => api('/walks', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/walks/${id}/cancel`, { method: 'PATCH', auth: true })
};
export const bookingsApi = {
  list: () => api('/bookings', { auth: true }),
  create: (d) => api('/bookings', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/bookings/${id}/cancel`, { method: 'PATCH', auth: true }),
  advance: (id) => api(`/bookings/${id}/advance`, { method: 'PATCH', auth: true })
};
export const reviewsApi = {
  create: (d) => api('/reviews', { method: 'POST', body: d, auth: true }),
  forWalk: (id) => api(`/reviews/walk/${id}`)
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const DEMO = [
  { label: 'Member — Demo Member', email: 'member@tidepool.example' },
  { label: 'Guide — Meera Nair', email: 'guide@tidepool.example' },
  { label: 'Admin — Ada Admin', email: 'admin@tidepool.example' }
];
export const DEMO_PASSWORD = 'demo1234';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const fmtTime = (d) => { try { return new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }); } catch { return ''; } };
export const fmtDuration = (m) => (m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`);
export const STATUS_LABELS = { booked: 'Booked', 'checked-in': 'Checked in', wading: 'Wading', completed: 'Completed', cancelled: 'Cancelled' };
export const STATUS_ORDER = ['booked', 'checked-in', 'wading', 'completed'];
export const NEXT_LABEL = { booked: 'Check in', 'checked-in': 'Start wading', wading: 'Mark completed' };
export const HABITATS = ['rockpool', 'mangrove', 'estuary', 'reef-flat'];
export const DIFFICULTIES = ['gentle', 'moderate', 'strong'];
export const habitatLabel = (h) => ({ rockpool: 'Rockpool', mangrove: 'Mangrove', estuary: 'Estuary', 'reef-flat': 'Reef flat' }[h] || h);
