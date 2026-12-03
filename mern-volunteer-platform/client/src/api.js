const API = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('kindred_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('kindred_token', token);
  else localStorage.removeItem('kindred_token');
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
  updateMe: (data) => api('/auth/me', { method: 'PATCH', body: data, auth: true })
};

export const opportunitiesApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(cleanParams(params)).toString();
    return api(`/opportunities${q ? `?${q}` : ''}`);
  },
  get: (id) => api(`/opportunities/${id}`),
  create: (data) => api('/opportunities', { method: 'POST', body: data, auth: true }),
  update: (id, data) => api(`/opportunities/${id}`, { method: 'PATCH', body: data, auth: true }),
  remove: (id) => api(`/opportunities/${id}`, { method: 'DELETE', auth: true })
};

export const shiftsApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(cleanParams(params)).toString();
    return api(`/shifts${q ? `?${q}` : ''}`);
  },
  get: (id) => api(`/shifts/${id}`),
  create: (data) => api('/shifts', { method: 'POST', body: data, auth: true }),
  signup: (id) => api(`/shifts/${id}/signup`, { method: 'POST', auth: true }),
  cancelSignup: (id) => api(`/shifts/${id}/cancel-signup`, { method: 'POST', auth: true }),
  complete: (id, data) => api(`/shifts/${id}/complete`, { method: 'POST', body: data, auth: true }),
  cancel: (id) => api(`/shifts/${id}/cancel`, { method: 'POST', auth: true })
};

export const signupsApi = {
  mine: () => api('/signups/mine', { auth: true })
};

export const matchesApi = {
  mine: () => api('/matches/me', { auth: true }),
  forShift: (id) => api(`/matches/shift/${id}`, { auth: true })
};

export const impactApi = {
  community: () => api('/impact/community'),
  me: () => api('/impact/me', { auth: true })
};

export const reviewsApi = {
  create: (data) => api('/reviews', { method: 'POST', body: data, auth: true }),
  forUser: (id) => api(`/reviews/user/${id}`)
};

export const dashboardApi = {
  community: () => api('/dashboard/community'),
  me: () => api('/dashboard/me', { auth: true }),
  organiser: () => api('/dashboard/organiser', { auth: true })
};

export const CAUSES = ['Environment', 'Education', 'Health', 'Food', 'Animals', 'Community'];

export const SKILLS = [
  'Teaching', 'First aid', 'Cooking', 'Gardening', 'Driving', 'Organising',
  'Fundraising', 'Photography', 'Animal care', 'Mentoring', 'Cleaning',
  'Tech help', 'Translation', 'Event setup', 'Counselling', 'Sports coaching'
];

export const CAUSE_COLOURS = {
  Environment: '#4a7c3a',
  Education: '#c98a2e',
  Health: '#b4552d',
  Food: '#7a6a2f',
  Animals: '#5d6e4a',
  Community: '#8a5a3b'
};
