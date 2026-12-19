const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('blockprint_token'); }
export function setToken(t) { if (t) localStorage.setItem('blockprint_token', t); else localStorage.removeItem('blockprint_token'); }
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
export const sessionsApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/sessions${q ? `?${q}` : ''}`); },
  get: (id) => api(`/sessions/${id}`),
  create: (d) => api('/sessions', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/sessions/${id}/cancel`, { method: 'PATCH', auth: true })
};
export const bookingsApi = {
  list: () => api('/bookings', { auth: true }),
  create: (d) => api('/bookings', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/bookings/${id}/cancel`, { method: 'PATCH', auth: true }),
  advance: (id) => api(`/bookings/${id}/advance`, { method: 'PATCH', auth: true })
};
export const reviewsApi = {
  create: (d) => api('/reviews', { method: 'POST', body: d, auth: true }),
  forSession: (id) => api(`/reviews/session/${id}`)
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const DEMO = [
  { label: 'Member — Demo Member', email: 'member@blockprint.example' },
  { label: 'Printmaker — Meera Nair', email: 'printmaker@blockprint.example' },
  { label: 'Admin — Ada Admin', email: 'admin@blockprint.example' }
];
export const DEMO_PASSWORD = 'demo1234';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const fmtTime = (d) => { try { return new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }); } catch { return ''; } };
export const fmtDuration = (m) => (m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`);
export const STATUS_LABELS = { booked: 'Booked', proofed: 'Proofed', 'on-press': 'On press', completed: 'Completed', cancelled: 'Cancelled' };
export const STATUS_ORDER = ['booked', 'proofed', 'on-press', 'completed'];
export const NEXT_LABEL = { booked: 'Get proofed', proofed: 'Put on press', 'on-press': 'Mark completed' };
export const TECHNIQUES = ['risograph', 'letterpress', 'screenprint', 'etching'];
export const DIFFICULTIES = ['foundation', 'practice', 'masterclass'];
export const techniqueLabel = (h) => ({ risograph: 'Risograph', letterpress: 'Letterpress', screenprint: 'Screenprint', etching: 'Etching' }[h] || h);
