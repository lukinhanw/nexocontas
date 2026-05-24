function resolveApiBase() {
  const envBase = (import.meta.env.VITE_API_URL || '').trim();
  if (envBase) return envBase.replace(/\/+$/, '');

  const protocol = (import.meta.env.VITE_API_PROTOCOL || window.location.protocol.replace(':', '')).trim();
  const host = (import.meta.env.VITE_API_HOST || window.location.hostname).trim();
  const port = String(import.meta.env.VITE_API_PORT || '3001').trim();

  return `${protocol}://${host}${port ? `:${port}` : ''}/api`;
}

const BASE = resolveApiBase();

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (res.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    return;
  }
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await res.text();
    throw new Error(
      `Resposta invalida da API (esperado JSON). Inicio da resposta: ${text.slice(0, 80)}`
    );
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erro desconhecido.');
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path) => request(path, { method: 'DELETE' }),
};
