const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('nightline_token'); }
export function setToken(t) { if (t) localStorage.setItem('nightline_token', t); else localStorage.removeItem('nightline_token'); }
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
export const departuresApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/departures${q ? `?${q}` : ''}`); },
  get: (id) => api(`/departures/${id}`),
  create: (d) => api('/departures', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/departures/${id}/cancel`, { method: 'PATCH', auth: true })
};
export const bookingsApi = {
  list: () => api('/bookings', { auth: true }),
  create: (d) => api('/bookings', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/bookings/${id}/cancel`, { method: 'PATCH', auth: true }),
  advance: (id) => api(`/bookings/${id}/advance`, { method: 'PATCH', auth: true })
};
export const reviewsApi = {
  create: (d) => api('/reviews', { method: 'POST', body: d, auth: true }),
  forDeparture: (id) => api(`/reviews/departure/${id}`)
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const DEMO = [
  { label: 'Member — Demo Member', email: 'member@nightline.example' },
  { label: 'Conductor — Ravi Menon', email: 'conductor@nightline.example' },
  { label: 'Admin — Ada Admin', email: 'admin@nightline.example' }
];
export const DEMO_PASSWORD = 'demo1234';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const fmtTime = (d) => { try { return new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }); } catch { return ''; } };
export const fmtDuration = (m) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
export const STATUS_LABELS = { booked: 'Booked', 'checked-in': 'Checked in', boarded: 'Boarded', arrived: 'Arrived', cancelled: 'Cancelled' };
export const STATUS_ORDER = ['booked', 'checked-in', 'boarded', 'arrived'];
export const NEXT_LABEL = { booked: 'Check in', 'checked-in': 'Board passenger', boarded: 'Mark arrived' };
export const COACH_TYPES = ['Sleeper', 'AC 3-Tier', 'AC 2-Tier', 'First'];
export const BERTH_TYPES = ['Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper'];
export const WINDOWS = [
  { value: 'morning', label: 'Morning (05:00–12:00)' },
  { value: 'afternoon', label: 'Afternoon (12:00–17:00)' },
  { value: 'evening', label: 'Evening (17:00–21:00)' },
  { value: 'late-night', label: 'Late night (21:00–01:00)' }
];
