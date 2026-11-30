const API = '/api';

function token() {
  return localStorage.getItem('shiori_token');
}

async function req(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && token()) headers.Authorization = `Bearer ${token()}`;
  const res = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  health: () => req('/health', { auth: false }),
  login: (email, password) => req('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  register: (name, email, password) => req('/auth/register', { method: 'POST', body: { name, email, password }, auth: false }),
  me: () => req('/auth/me'),
  books: (params = {}) => {
    // URLSearchParams stringifies undefined as "undefined" — drop empty
    // values first, or the server would search for the word "undefined".
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    );
    const q = new URLSearchParams(clean).toString();
    return req(`/books${q ? `?${q}` : ''}`, { auth: false });
  },
  genres: () => req('/books/genres', { auth: false }),
  book: (id) => req(`/books/${id}`),
  addBook: (body) => req('/books', { method: 'POST', body }),
  deleteBook: (id) => req(`/books/${id}`, { method: 'DELETE' }),
  borrow: (bookId) => req('/loans', { method: 'POST', body: { bookId } }),
  returnLoan: (id) => req(`/loans/${id}/return`, { method: 'POST' }),
  myLoans: () => req('/loans/mine'),
  allLoans: (status) => req(`/loans${status ? `?status=${status}` : ''}`),
  reserve: (bookId) => req('/reservations', { method: 'POST', body: { bookId } }),
  pickup: (id) => req(`/reservations/${id}/pickup`, { method: 'POST' }),
  cancelReservation: (id) => req(`/reservations/${id}`, { method: 'DELETE' }),
  myReservations: () => req('/reservations/mine'),
  mySeals: () => req('/seals/mine'),
  memberDashboard: () => req('/dashboard/member'),
  adminDashboard: () => req('/dashboard/admin')
};

export function saveSession({ token: t, user }) {
  localStorage.setItem('shiori_token', t);
  localStorage.setItem('shiori_user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('shiori_token');
  localStorage.removeItem('shiori_user');
}

export function savedUser() {
  try { return JSON.parse(localStorage.getItem('shiori_user') || 'null'); }
  catch { return null; }
}
