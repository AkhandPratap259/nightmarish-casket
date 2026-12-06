const API = import.meta.env.VITE_API_URL || '';
function getToken() { return localStorage.getItem('toolshed_token'); }
export function setToken(t) { if (t) localStorage.setItem('toolshed_token', t); else localStorage.removeItem('toolshed_token'); }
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
export const toolsApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/tools${q ? `?${q}` : ''}`); },
  get: (id) => api(`/tools/${id}`),
  create: (d) => api('/tools', { method: 'POST', body: d, auth: true }),
  update: (id, d) => api(`/tools/${id}`, { method: 'PATCH', body: d, auth: true })
};
export const loansApi = {
  list: (scope) => api(`/loans${scope ? `?scope=${scope}` : ''}`, { auth: true }),
  create: (d) => api('/loans', { method: 'POST', body: d, auth: true }),
  approve: (id) => api(`/loans/${id}/approve`, { method: 'PATCH', auth: true }),
  returnLoan: (id, condition) => api(`/loans/${id}/return`, { method: 'PATCH', body: { condition }, auth: true }),
  cancel: (id) => api(`/loans/${id}/cancel`, { method: 'PATCH', auth: true })
};
export const repairsApi = {
  list: (p = {}) => { const q = new URLSearchParams(cleanParams(p)).toString(); return api(`/repairs${q ? `?${q}` : ''}`, { auth: true }); },
  create: (d) => api('/repairs', { method: 'POST', body: d, auth: true }),
  claim: (id) => api(`/repairs/${id}/claim`, { method: 'PATCH', auth: true }),
  complete: (id, outcome, notes) => api(`/repairs/${id}/complete`, { method: 'PATCH', body: { outcome, notes }, auth: true })
};
export const dashboardApi = { analytics: () => api('/dashboard/analytics', { auth: true }) };
export const CATEGORIES = ['Power Tools', 'Garden', 'Kitchen', 'DIY', 'Electronics', 'Sewing', 'Cleaning', 'Outdoor'];
export const DEMO = [
  { label: 'Member — Demo Member', email: 'member@toolshed.example' },
  { label: 'Lender — Leo', email: 'lender@toolshed.example' },
  { label: 'Repairer — Rosa', email: 'repairer@toolshed.example' },
  { label: 'Admin — Ada', email: 'admin@toolshed.example' }
];
export const DEMO_PASSWORD = 'ToolShed123!';
