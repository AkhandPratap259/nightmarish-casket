const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('waymark_token'); }
export function setToken(t) { if (t) localStorage.setItem('waymark_token', t); else localStorage.removeItem('waymark_token'); }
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
export const hikesApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/hikes${q ? `?${q}` : ''}`); },
  get: (id) => api(`/hikes/${id}`),
  create: (d) => api('/hikes', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/hikes/${id}/cancel`, { method: 'PATCH', auth: true })
};
export const bookingsApi = {
  list: () => api('/bookings', { auth: true }),
  create: (d) => api('/bookings', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/bookings/${id}/cancel`, { method: 'PATCH', auth: true }),
  advance: (id) => api(`/bookings/${id}/advance`, { method: 'PATCH', auth: true })
};
export const reviewsApi = {
  create: (d) => api('/reviews', { method: 'POST', body: d, auth: true }),
  forHike: (id) => api(`/reviews/hike/${id}`)
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const DEMO = [
  { label: 'Member — Demo Member', email: 'member@waymark.example' },
  { label: 'Guide — Kabir the Guide', email: 'host@waymark.example' },
  { label: 'Admin — Ada Admin', email: 'admin@waymark.example' }
];
export const DEMO_PASSWORD = 'demo1234';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const fmtTime = (d) => { try { return new Date(d).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };
export const STATUS_LABELS = { booked: 'Booked', briefed: 'Briefed', 'on-trail': 'On trail', completed: 'Completed', cancelled: 'Cancelled' };
export const STATUS_ORDER = ['booked', 'briefed', 'on-trail', 'completed'];
export const NEXT_LABEL = { booked: 'Brief the group', briefed: 'Head on trail', 'on-trail': 'Mark completed' };
export const TERRAINS = ['Ridge', 'Forest', 'Waterfall', 'Alpine', 'Coastal', 'Valley', 'Desert', 'Canyon'];
export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced', 'All levels'];
