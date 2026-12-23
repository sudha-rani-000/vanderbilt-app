async function req(path, { method = 'GET', body, blob } = {}) {
  const res = await fetch(`/api${path}`, {
    method, credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (blob && res.ok) return res.blob();
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON error body */ }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status; err.details = data?.details || [];
    throw err;
  }
  return data;
}
export const api = {
  login: (email, password) => req('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => req('/auth/logout', { method: 'POST' }),
  me: () => req('/auth/me'),
  list: (params) => req(`/assessments?${new URLSearchParams(params)}`),
  get: (id) => req(`/assessments/${id}`),
  create: (body) => req('/assessments', { method: 'POST', body }),
  review: (id, doctorNotes) => req(`/assessments/${id}/review`, { method: 'PATCH', body: { doctorNotes } }),
  remove: (id) => req(`/assessments/${id}`, { method: 'DELETE' }),
  pdf: (id) => req(`/assessments/${id}/pdf`, { blob: true }),
  users: () => req('/users'),
  createUser: (b) => req('/users', { method: 'POST', body: b }),
  setActive: (id, active) => req(`/users/${id}/active`, { method: 'PATCH', body: { active } }),
};
