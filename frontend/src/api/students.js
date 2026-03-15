import api from "./axios";

export const getStudents = (params = {}) =>
  api.get("students/", { params }).then((r) => r.data);

export const getStudent = (id) =>
  api.get(`students/${id}/`).then((r) => r.data);

export const createStudent = (data) => {
  const fd = buildFormData(data);
  return api.post("students/", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  }).then((r) => r.data);
};

export const updateStudent = (id, data) => {
  const fd = buildFormData(data);
  return api.put(`students/${id}/`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  }).then((r) => r.data);
};

export const deleteStudent = (id) =>
  api.delete(`students/${id}/`).then((r) => r.data);

export const getLevels = () =>
  api.get("levels/").then((r) => r.data);

export const getClasses = (levelId) => {
  const params = levelId ? { level: levelId } : {};
  return api.get("classes/", { params }).then((r) => r.data);
};

function buildFormData(data) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(data)) {
    if (key === "parent" && typeof value === "object" && value !== null) {
      for (const [pk, pv] of Object.entries(value)) {
        fd.append(`parent.${pk}`, pv ?? "");
      }
    } else if (key === "photo") {
      if (value instanceof File) fd.append("photo", value);
    } else if (value !== null && value !== undefined) {
      fd.append(key, value);
    }
  }
  return fd;
}
