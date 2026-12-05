const API = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('pressproof_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('pressproof_token', token);
  else localStorage.removeItem('pressproof_token');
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
    err.existingId = data.existingId;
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
  me: () => api('/auth/me', { auth: true })
};

export const storiesApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(cleanParams(params)).toString();
    return api(`/stories${q ? `?${q}` : ''}`);
  },
  get: (id) => api(`/stories/${id}`),
  create: (data) => api('/stories', { method: 'POST', body: data, auth: true }),
  setStatus: (id, status) => api(`/stories/${id}/status`, { method: 'PATCH', body: { status }, auth: true }),
  assign: (id, userId) => api(`/stories/${id}/assign`, { method: 'PATCH', body: { userId }, auth: true }),
  addEvidence: (id, data) => api(`/stories/${id}/evidence`, { method: 'POST', body: data, auth: true }),
  flag: (id) => api(`/stories/${id}/flag`, { method: 'POST', auth: true }),
  addCorrection: (id, text) => api(`/stories/${id}/corrections`, { method: 'POST', body: { text }, auth: true })
};

export const claimsApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(cleanParams(params)).toString();
    return api(`/claims${q ? `?${q}` : ''}`);
  },
  create: (data) => api('/claims', { method: 'POST', body: data, auth: true }),
  addEvidence: (id, data) => api(`/claims/${id}/evidence`, { method: 'POST', body: data, auth: true }),
  setVerdict: (id, verdict, summary) =>
    api(`/claims/${id}/verdict`, { method: 'PATCH', body: { verdict, summary }, auth: true })
};

export const deskApi = {
  queue: () => api('/desk/queue', { auth: true }),
  analytics: () => api('/desk/analytics'),
  topics: () => api('/desk/topics', { auth: true }),
  followTopic: (topic) => api(`/desk/topics/${encodeURIComponent(topic)}/follow`, { method: 'POST', auth: true })
};

export const TOPICS = ['Civic', 'Health', 'Education', 'Transport', 'Environment', 'Markets', 'Culture', 'Sport'];
export const SOURCE_TYPES = ['primary-document', 'official-statement', 'expert', 'eyewitness', 'secondary-report', 'social-post'];
export const VERDICTS = ['true', 'mostly-true', 'mixed', 'misleading', 'false', 'unverified'];
export const VERDICT_LABELS = {
  true: 'True',
  'mostly-true': 'Mostly true',
  mixed: 'Mixed',
  misleading: 'Misleading',
  false: 'False',
  unverified: 'Unverified'
};
export const PIPELINE = ['received', 'triaging', 'verifying', 'verified', 'published'];
export const NEXT_STATUS = {
  received: ['triaging', 'debunked'],
  triaging: ['verifying', 'debunked'],
  verifying: ['verified', 'debunked'],
  verified: ['published', 'debunked'],
  published: [],
  debunked: []
};
