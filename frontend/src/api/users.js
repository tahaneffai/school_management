import api from "./axios";

export async function getUsers(params = {}) {
  const { data } = await api.get("auth/users/", { params });
  return Array.isArray(data) ? data : data.results ?? [];
}

export async function createUser(payload) {
  const { data } = await api.post("auth/users/", payload);
  return data;
}

export async function updateUser(id, payload) {
  const { data } = await api.put(`auth/users/${id}/`, payload);
  return data;
}

export async function deactivateUser(id) {
  const { data } = await api.delete(`auth/users/${id}/`);
  return data;
}

export async function activateUser(id) {
  const { data } = await api.post(`auth/users/${id}/activate/`);
  return data;
}

export async function resetPassword(id, payload) {
  const { data } = await api.post(`auth/users/${id}/reset-password/`, payload);
  return data;
}
