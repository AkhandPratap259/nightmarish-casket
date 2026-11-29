const API = '/api';

function headers(token, json = true) {
  const h = {};
  if (json) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function req(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: headers(token),
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  health: () => req('/health'),
  register: (body) => req('/auth/register', { method: 'POST', body }),
  login: (body) => req('/auth/login', { method: 'POST', body }),
  me: (token) => req('/auth/me', { token }),
  listPets: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)).toString();
    return req(`/pets${q ? `?${q}` : ''}`);
  },
  pet: (id) => req(`/pets/${id}`),
  submitQuiz: (token, body) => req('/match/quiz', { token, method: 'POST', body }),
  getQuiz: (token) => req('/match/quiz', { token }),
  scoredPets: (token) => req('/match/scored', { token }),
  createApplication: (token, body) => req('/applications', { token, method: 'POST', body }),
  listApplications: (token) => req('/applications', { token }),
  getApplication: (token, id) => req(`/applications/${id}`, { token }),
  transition: (token, id, body) => req(`/applications/${id}/transition`, { token, method: 'POST', body }),
  createFoster: (token, body) => req('/foster', { token, method: 'POST', body }),
  listFoster: (token) => req('/foster', { token }),
  fosterDecision: (token, id, decision) => req(`/foster/${id}/decision`, { token, method: 'POST', body: { decision } }),
  fosterComplete: (token, id) => req(`/foster/${id}/complete`, { token, method: 'POST' }),
  listFavourites: (token) => req('/favourites', { token }),
  addFavourite: (token, petId) => req(`/favourites/${petId}`, { token, method: 'POST' }),
  removeFavourite: (token, petId) => req(`/favourites/${petId}`, { token, method: 'DELETE' }),
  listShelters: () => req('/shelters'),
  shelter: (id) => req(`/shelters/${id}`),
  analytics: (token, id) => req(`/shelters/${id}/analytics`, { token })
};

export function formatAge(months) {
  if (months < 12) return `${months} mo`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m ? `${y}y ${m}m` : `${y}y`;
}
