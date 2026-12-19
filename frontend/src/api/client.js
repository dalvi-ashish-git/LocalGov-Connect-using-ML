const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export function getToken() {
  return localStorage.getItem('localgov_token');
}

export function getCurrentUser() {
  const raw = localStorage.getItem('localgov_user');
  return raw ? JSON.parse(raw) : null;
}

export function setAuthSession(token, user) {
  localStorage.setItem('localgov_token', token);
  localStorage.setItem('localgov_user', JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem('localgov_token');
  localStorage.removeItem('localgov_user');
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Only set JSON content-type when body is not FormData
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}
