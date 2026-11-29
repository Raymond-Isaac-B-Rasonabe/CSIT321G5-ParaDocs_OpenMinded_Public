const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api';

async function req(path, method = 'GET', body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(text.slice(0, 200) || `Error ${res.status}`);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export const api = {
  list: (resource) => req(`/${resource}`),
  get: (resource, id) => req(`/${resource}/${id}`),
  create: (resource, body) => req(`/${resource}`, 'POST', body),
  update: (resource, id, body) => req(`/${resource}/${id}`, 'PUT', body),
  remove: (resource, id) => req(`/${resource}/${id}`, 'DELETE'),
};