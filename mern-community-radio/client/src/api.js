const API = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('airwave_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('airwave_token', token);
  else localStorage.removeItem('airwave_token');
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
  register: (name, email, password, role) => api('/auth/register', { method: 'POST', body: { name, email, password, role } }),
  me: () => api('/auth/me', { auth: true })
};

export const stationsApi = {
  list: () => api('/stations'),
  get: (id) => api(`/stations/${id}`),
  create: (data) => api('/stations', { method: 'POST', body: data, auth: true }),
  update: (id, data) => api(`/stations/${id}`, { method: 'PATCH', body: data, auth: true }),
  remove: (id) => api(`/stations/${id}`, { method: 'DELETE', auth: true })
};

export const showsApi = {
  schedule: (stationId) => api(`/shows/station/${stationId}`),
  get: (id) => api(`/shows/${id}`),
  create: (data) => api('/shows', { method: 'POST', body: data, auth: true }),
  update: (id, data) => api(`/shows/${id}`, { method: 'PATCH', body: data, auth: true }),
  remove: (id) => api(`/shows/${id}`, { method: 'DELETE', auth: true })
};

export const requestsApi = {
  queue: (stationId) => api(`/requests/station/${stationId}`),
  create: (data) => api('/requests', { method: 'POST', body: data, auth: true }),
  vote: (id) => api(`/requests/${id}/vote`, { method: 'POST', auth: true }),
  setStatus: (id, status) => api(`/requests/${id}`, { method: 'PATCH', body: { status }, auth: true })
};

export const episodesApi = {
  list: (stationId) => api(`/episodes/station/${stationId}`),
  create: (data) => api('/episodes', { method: 'POST', body: data, auth: true })
};

export const onAirApi = {
  all: () => api('/onair/all'),
  station: (id) => api(`/onair/station/${id}`)
};

export const dashboardApi = {
  station: (id) => api(`/dashboard/station/${id}`, { auth: true })
};
