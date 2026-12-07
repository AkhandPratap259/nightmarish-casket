const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('rallypoint_token'); }
export function setToken(t) { if (t) localStorage.setItem('rallypoint_token', t); else localStorage.removeItem('rallypoint_token'); }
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
export const courtsApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/courts${q ? `?${q}` : ''}`); },
  get: (id) => api(`/courts/${id}`),
  slots: (id, date) => api(`/courts/${id}/slots?date=${date}`),
  create: (d) => api('/courts', { method: 'POST', body: d, auth: true })
};
export const bookingsApi = {
  list: (scope) => api(`/bookings${scope ? `?scope=${scope}` : ''}`, { auth: true }),
  create: (d) => api('/bookings', { method: 'POST', body: d, auth: true }),
  cancel: (id) => api(`/bookings/${id}/cancel`, { method: 'PATCH', auth: true }),
  complete: (id) => api(`/bookings/${id}/complete`, { method: 'PATCH', auth: true })
};
export const gamesApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/games${q ? `?${q}` : ''}`); },
  get: (id) => api(`/games/${id}`),
  create: (d) => api('/games', { method: 'POST', body: d, auth: true }),
  join: (id) => api(`/games/${id}/join`, { method: 'POST', auth: true }),
  leave: (id) => api(`/games/${id}/leave`, { method: 'POST', auth: true }),
  split: (id) => api(`/games/${id}/split`, { auth: true })
};
export const teamsApi = {
  get: (id) => api(`/teams/${id}`, { auth: true }),
  create: (d) => api('/teams', { method: 'POST', body: d, auth: true }),
  setLineup: (id, lineup) => api(`/teams/${id}/lineup`, { method: 'PATCH', body: { lineup }, auth: true }),
  autobalance: (id) => api(`/teams/${id}/autobalance`, { method: 'POST', auth: true })
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const SPORTS = [
  { id: 'football5', label: '5-a-side football', short: 'Football' },
  { id: 'basketball', label: 'Basketball', short: 'Basketball' },
  { id: 'badminton', label: 'Badminton', short: 'Badminton' },
  { id: 'tennis', label: 'Tennis', short: 'Tennis' },
  { id: 'cricket', label: 'Cricket nets', short: 'Cricket' }
];
export const sportLabel = (id) => (SPORTS.find((s) => s.id === id) || {}).label || id;
export const HOURS = Array.from({ length: 15 }, (_, i) => 7 + i);
export const fmtHour = (h) => `${String(h).padStart(2, '0')}:00`;
export const fmtDate = (d) => { try { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return d; } };
export const DEMO = [
  { label: 'Player — Demo Player', email: 'player@rallypoint.example' },
  { label: 'Organiser — Ollie', email: 'organiser@rallypoint.example' },
  { label: 'Admin — Ada', email: 'admin@rallypoint.example' }
];
export const DEMO_PASSWORD = 'RallyPoint123!';
