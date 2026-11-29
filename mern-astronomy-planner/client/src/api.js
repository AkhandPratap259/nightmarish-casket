import { API_URL } from './config.js';

function token() { return localStorage.getItem('astrolog_token'); }
export function setToken(t) { if (t) localStorage.setItem('astrolog_token', t); else localStorage.removeItem('astrolog_token'); }
export function isLoggedIn() { return !!token(); }

async function req(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && token()) headers.Authorization = `Bearer ${token()}`;
  const res = await fetch(`${API_URL}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  register: (payload) => req('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => req('/auth/login', { method: 'POST', body: payload }),
  me: () => req('/auth/me', { auth: true }),
  objects: (params = {}) => { const q = new URLSearchParams(params).toString(); return req(`/objects${q ? '?' + q : ''}`); },
  object: (id) => req(`/objects/${id}`),
  createObject: (payload) => req('/objects', { method: 'POST', body: payload, auth: true }),
  visibility: (date, lat) => req(`/sky/visibility?date=${date}&lat=${lat}`),
  moon: (date) => req(`/sky/moon?date=${date}`),
  dashboard: () => req('/dashboard/stats', { auth: true }),
  sessions: () => req('/sessions', { auth: true }),
  createSession: (payload) => req('/sessions', { method: 'POST', body: payload, auth: true }),
  updateSession: (id, payload) => req(`/sessions/${id}`, { method: 'PUT', body: payload, auth: true }),
  deleteSession: (id) => req(`/sessions/${id}`, { method: 'DELETE', auth: true }),
  addTarget: (id, payload) => req(`/sessions/${id}/targets`, { method: 'POST', body: payload, auth: true }),
  removeTarget: (id, objectId) => req(`/sessions/${id}/targets/${objectId}`, { method: 'DELETE', auth: true }),
  logs: () => req('/logs', { auth: true }),
  createLog: (payload) => req('/logs', { method: 'POST', body: payload, auth: true }),
  deleteLog: (id) => req(`/logs/${id}`, { method: 'DELETE', auth: true }),
  equipment: () => req('/equipment', { auth: true }),
  createEquipment: (payload) => req('/equipment', { method: 'POST', body: payload, auth: true }),
  deleteEquipment: (id) => req(`/equipment/${id}`, { method: 'DELETE', auth: true })
};
