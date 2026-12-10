const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('rideloop_token'); }
export function setToken(t) { if (t) localStorage.setItem('rideloop_token', t); else localStorage.removeItem('rideloop_token'); }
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
export const ridesApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/rides${q ? `?${q}` : ''}`); },
  get: (id) => api(`/rides/${id}`),
  create: (d) => api('/rides', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/rides/${id}/cancel`, { method: 'PATCH', auth: true })
};
export const bookingsApi = {
  list: () => api('/bookings', { auth: true }),
  create: (d) => api('/bookings', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/bookings/${id}/cancel`, { method: 'PATCH', auth: true }),
  advance: (id) => api(`/bookings/${id}/advance`, { method: 'PATCH', auth: true })
};
export const reviewsApi = {
  create: (d) => api('/reviews', { method: 'POST', body: d, auth: true }),
  forRide: (rideId) => api(`/reviews/ride/${rideId}`)
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const DEMO = [
  { label: 'Rider — Demo Rider', email: 'rider@rideloop.example' },
  { label: 'Driver — Demo Driver', email: 'driver@rideloop.example' },
  { label: 'Admin — Ada', email: 'admin@rideloop.example' }
];
export const DEMO_PASSWORD = 'RideLoop123!';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const fmtTime = (t) => { try { const [h, m] = String(t).split(':'); const d = new Date(); d.setHours(Number(h), Number(m), 0, 0); return d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' }); } catch { return t; } };
export const STATUS_LABELS = { booked: 'Booked', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };
export const STATUS_ORDER = ['booked', 'confirmed', 'completed'];
export const NEXT_STATUS = { booked: 'Confirm ride', confirmed: 'Complete ride' };
export function routeName(ride) { return ride ? `${ride.origin} → ${ride.destination}` : 'Unknown route'; }
