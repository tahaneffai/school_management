import api from "./axios";

export const getAbsences = (params = {}) =>
  api.get("/absences/", { params }).then((r) => r.data);

export const bulkMarkAttendance = (data) =>
  api.post("/absences/bulk/", data).then((r) => r.data);

export const updateAbsence = (id, data) =>
  api.patch(`/absences/${id}/`, data).then((r) => r.data);

export const getMonthlyStats = (classId, month) =>
  api
    .get("/absences/stats/monthly/", { params: { class: classId, month } })
    .then((r) => r.data);

export const getStudentHistory = (studentId, year) =>
  api
    .get(`/absences/stats/student/${studentId}/`, { params: { year } })
    .then((r) => r.data);
