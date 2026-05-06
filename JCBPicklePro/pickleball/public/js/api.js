// ── API Helper ──
const API = {
  async request(method, path, body = null) {
    const opts = { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include' };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch('/api' + path, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },
  get: (path) => API.request('GET', path),
  post: (path, body) => API.request('POST', path, body),
  put: (path, body) => API.request('PUT', path, body),
  delete: (path) => API.request('DELETE', path),

  // Auth
  auth: {
    login: (email, password) => API.post('/auth/login', { email, password }),
    register: (data) => API.post('/auth/register', data),
    logout: () => API.post('/auth/logout'),
    me: () => API.get('/auth/me'),
  },
  // Courts
  courts: {
    list: () => API.get('/courts'),
    all: () => API.get('/courts/all'),
    get: (id) => API.get(`/courts/${id}`),
    availability: (id, date) => API.get(`/courts/${id}/availability?date=${date}`),
    create: (data) => API.post('/courts', data),
    update: (id, data) => API.put(`/courts/${id}`, data),
    delete: (id) => API.delete(`/courts/${id}`),
  },
  // Bookings
  bookings: {
    my: () => API.get('/bookings/my'),
    all: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return API.get('/bookings/all' + (q ? '?' + q : ''));
    },
    stats: () => API.get('/bookings/stats'),
    create: (data) => API.post('/bookings', data),
    cancel: (id) => API.put(`/bookings/${id}/cancel`),
    updateStatus: (id, status) => API.put(`/bookings/${id}/status`, { status }),
    updatePayment: (id, paymentStatus, paymentMethod) => API.put(`/bookings/${id}/payment`, { paymentStatus, paymentMethod }),
  },
  // Settings
  settings: {
    get: () => API.get('/settings'),
    update: (data) => API.put('/settings', data),
  },
  // Users
  users: {
    list: () => API.get('/users'),
    updateProfile: (data) => API.put('/users/profile', data),
    updatePassword: (data) => API.put('/users/password', data),
    delete: (id) => API.delete(`/users/${id}`),
  }
};

// ── Utils ──
function esc(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.textContent = String(str);
  return d.innerHTML;
}

// ── State ──
const State = {
  user: null,
  settings: {},
  currentPage: 'home',
};
