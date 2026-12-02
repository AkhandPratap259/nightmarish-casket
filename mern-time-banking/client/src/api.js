const API = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('hourhive_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('hourhive_token', token);
  else localStorage.removeItem('hourhive_token');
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

export const authApi = {
  login: (email, password) => api('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name, email, password, extra = {}) =>
    api('/auth/register', { method: 'POST', body: { name, email, password, ...extra } }),
  me: () => api('/auth/me', { auth: true })
};

export const offersApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api(`/offers${q ? `?${q}` : ''}`);
  },
  get: (id) => api(`/offers/${id}`),
  create: (data) => api('/offers', { method: 'POST', body: data, auth: true }),
  update: (id, data) => api(`/offers/${id}`, { method: 'PATCH', body: data, auth: true }),
  remove: (id) => api(`/offers/${id}`, { method: 'DELETE', auth: true })
};

export const requestsApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api(`/requests${q ? `?${q}` : ''}`);
  },
  get: (id) => api(`/requests/${id}`),
  create: (data) => api('/requests', { method: 'POST', body: data, auth: true }),
  update: (id, data) => api(`/requests/${id}`, { method: 'PATCH', body: data, auth: true }),
  remove: (id) => api(`/requests/${id}`, { method: 'DELETE', auth: true })
};

export const exchangesApi = {
  mine: () => api('/exchanges/mine', { auth: true }),
  get: (id) => api(`/exchanges/${id}`, { auth: true }),
  create: (data) => api('/exchanges', { method: 'POST', body: data, auth: true }),
  confirm: (id) => api(`/exchanges/${id}/confirm`, { method: 'POST', auth: true }),
  complete: (id) => api(`/exchanges/${id}/complete`, { method: 'POST', auth: true }),
  cancel: (id) => api(`/exchanges/${id}/cancel`, { method: 'POST', auth: true })
};

export const matchesApi = {
  forRequest: (id) => api(`/matches/request/${id}`, { auth: true }),
  forOffer: (id) => api(`/matches/offer/${id}`, { auth: true })
};

export const ledgerApi = {
  me: () => api('/ledger/me', { auth: true })
};

export const reviewsApi = {
  create: (data) => api('/reviews', { method: 'POST', body: data, auth: true }),
  forUser: (id) => api(`/reviews/user/${id}`)
};

export const dashboardApi = {
  community: () => api('/dashboard/community'),
  me: () => api('/dashboard/me', { auth: true }),
  admin: () => api('/dashboard/admin', { auth: true })
};

export const CATEGORIES = [
  'Gardening', 'Tutoring', 'Cooking', 'Repairs', 'Coding', 'Music',
  'Language', 'Crafts', 'Fitness', 'Writing', 'Childcare', 'Errands'
];
