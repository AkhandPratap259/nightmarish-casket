const API = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('gigdeck_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('gigdeck_token', token);
  else localStorage.removeItem('gigdeck_token');
}

export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const res = await fetch(`${API}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function cleanParams(params = {}) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v;
  }
  return out;
}

export const authApi = {
  login: (email, password) => api('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name, email, password, extra = {}) =>
    api('/auth/register', { method: 'POST', body: { name, email, password, ...extra } }),
  me: () => api('/auth/me', { auth: true }),
  updateMe: (data) => api('/auth/me', { method: 'PATCH', body: data, auth: true }),
  musicians: () => api('/auth/musicians')
};

export const gigsApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(cleanParams(params)).toString();
    return api(`/gigs${q ? `?${q}` : ''}`);
  },
  get: (id) => api(`/gigs/${id}`),
  create: (data) => api('/gigs', { method: 'POST', body: data, auth: true }),
  cancel: (id) => api(`/gigs/${id}/cancel`, { method: 'POST', auth: true }),
  reopen: (id) => api(`/gigs/${id}/reopen`, { method: 'POST', auth: true }),
  myVenues: () => api('/gigs/mine/venues', { auth: true }),
  createVenue: (data) => api('/gigs/mine/venues', { method: 'POST', body: data, auth: true })
};

export const applicationsApi = {
  apply: (gigId, data) => api(`/applications/gigs/${gigId}/apply`, { method: 'POST', body: data, auth: true }),
  forGig: (gigId) => api(`/applications/gigs/${gigId}`, { auth: true }),
  mine: () => api('/applications/mine', { auth: true }),
  accept: (id) => api(`/applications/${id}/accept`, { method: 'POST', auth: true }),
  reject: (id) => api(`/applications/${id}/reject`, { method: 'POST', auth: true }),
  cancel: (id) => api(`/applications/${id}/cancel`, { method: 'POST', auth: true }),
  updateSetlist: (id, setlist) => api(`/applications/${id}/setlist`, { method: 'PATCH', body: { setlist }, auth: true })
};

export const matchesApi = {
  forGig: (gigId) => api(`/matches/gigs/${gigId}`, { auth: true }),
  mineForGig: (gigId) => api(`/matches/gigs/${gigId}/me`, { auth: true })
};

export const dashboardApi = {
  tonight: () => api('/dashboard/tonight'),
  density: () => api('/dashboard/density'),
  followed: () => api('/dashboard/followed', { auth: true }),
  admin: () => api('/dashboard/admin', { auth: true })
};

export const followsApi = {
  mine: () => api('/follows/mine', { auth: true }),
  follow: (targetType, targetId) => api('/follows', { method: 'POST', body: { targetType, targetId }, auth: true }),
  unfollow: (id) => api(`/follows/${id}`, { method: 'DELETE', auth: true })
};

export function formatTime(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatRupees(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}
